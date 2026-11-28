"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { pickRecorderMime } from "@/lib/stt/client";

export type RecorderError = "denied" | "notfound" | "unsupported" | "unknown";

export function recorderErrorMessage(e: RecorderError): string {
  return {
    denied: "Mikrofonga ruxsat berilmadi. Brauzer manzil satridagi belgidan ruxsat bering.",
    notfound: "Mikrofon topilmadi.",
    unsupported: "Bu brauzer audio yozishni qoʻllab-quvvatlamaydi. Audio faylni yuklang yoki matnni yozing.",
    unknown: "Mikrofonni ishga tushirib boʻlmadi.",
  }[e];
}

/** Records audio in memory only. Nothing is stored; the blob is handed to the caller. */
export function useRecorder(onDone: (blob: Blob) => void) {
  const mr = useRef<MediaRecorder | null>(null);
  const chunks = useRef<Blob[]>([]);
  const [recording, setRecording] = useState(false);
  const [seconds, setSeconds] = useState(0);
  const [error, setError] = useState<RecorderError | null>(null);
  const doneRef = useRef(onDone);
  useEffect(() => {
    doneRef.current = onDone;
  }, [onDone]);

  useEffect(() => {
    if (!recording) return;
    const id = setInterval(() => setSeconds((s) => s + 1), 1000);
    return () => clearInterval(id);
  }, [recording]);

  useEffect(() => () => {
    mr.current?.stream.getTracks().forEach((t) => t.stop());
  }, []);

  const start = useCallback(async () => {
    setError(null);
    if (typeof MediaRecorder === "undefined" || !navigator.mediaDevices?.getUserMedia) {
      setError("unsupported");
      return;
    }
    let stream: MediaStream;
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    } catch (e) {
      const n = (e as { name?: string }).name;
      setError(n === "NotAllowedError" || n === "SecurityError" ? "denied" : n === "NotFoundError" ? "notfound" : "unknown");
      return;
    }
    const mime = pickRecorderMime();
    const rec = new MediaRecorder(stream, mime ? { mimeType: mime } : undefined);
    chunks.current = [];
    rec.ondataavailable = (e) => e.data.size && chunks.current.push(e.data);
    rec.onstop = () => {
      stream.getTracks().forEach((t) => t.stop());
      setRecording(false);
      const blob = new Blob(chunks.current, { type: rec.mimeType || "audio/webm" });
      chunks.current = [];
      if (blob.size) doneRef.current(blob);
    };
    mr.current = rec;
    rec.start();
    setSeconds(0);
    setRecording(true);
  }, []);

  const stop = useCallback(() => {
    if (mr.current?.state === "recording") mr.current.stop();
  }, []);

  return { recording, seconds, error, start, stop };
}
