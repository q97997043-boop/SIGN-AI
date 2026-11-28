"use client";
import { getRecognitionCtor } from "@/lib/speech/recognition";

export type SttProviderId = "browser" | "server";

export interface SttAvailability {
  browser: boolean;
  server: boolean;
}

export async function getSttAvailability(): Promise<SttAvailability> {
  const browser = getRecognitionCtor() !== null;
  let server = false;
  try {
    const r = await fetch("/api/transcribe", { cache: "no-store" });
    server = r.ok && ((await r.json()) as { configured?: boolean }).configured === true;
  } catch {
    server = false;
  }
  return { browser, server };
}

export async function transcribeOnServer(audio: Blob, filename = "audio.webm"): Promise<string> {
  const fd = new FormData();
  fd.append("audio", audio, filename);
  const r = await fetch("/api/transcribe", { method: "POST", body: fd });
  const data = (await r.json().catch(() => ({}))) as { text?: string; error?: string };
  if (!r.ok) throw new Error(data.error || `HTTP ${r.status}`);
  return data.text ?? "";
}

export function pickRecorderMime(): string | undefined {
  if (typeof MediaRecorder === "undefined") return undefined;
  return ["audio/webm;codecs=opus", "audio/webm", "audio/mp4", "audio/ogg"].find((m) => MediaRecorder.isTypeSupported?.(m));
}
