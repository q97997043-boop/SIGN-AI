"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { getRecognitionCtor, recognitionErrorMessage, type SpeechRecognitionLike } from "@/lib/speech/recognition";

export function useBrowserRecognition(lang: string, onFinal: (text: string) => void) {
  const rec = useRef<SpeechRecognitionLike | null>(null);
  const [listening, setListening] = useState(false);
  const [interim, setInterim] = useState("");
  const [error, setError] = useState<string | null>(null);
  const finalRef = useRef(onFinal);
  useEffect(() => {
    finalRef.current = onFinal;
  }, [onFinal]);
  useEffect(() => () => rec.current?.abort(), []);

  const start = useCallback(() => {
    const Ctor = getRecognitionCtor();
    if (!Ctor) return;
    setError(null);
    const r = new Ctor();
    r.lang = lang;
    r.continuous = true;
    r.interimResults = true;
    r.maxAlternatives = 1;
    r.onstart = () => setListening(true);
    r.onresult = (e) => {
      let fin = "";
      let tmp = "";
      for (let i = e.resultIndex; i < e.results.length; i++) {
        const res = e.results[i]!;
        const t = res[0]?.transcript ?? "";
        if (res.isFinal) fin += t;
        else tmp += t;
      }
      if (fin) finalRef.current(fin);
      setInterim(tmp);
    };
    r.onerror = (e) => {
      if (e.error !== "aborted") setError(recognitionErrorMessage(e.error));
    };
    r.onend = () => {
      setListening(false);
      setInterim("");
    };
    rec.current = r;
    try {
      r.start();
    } catch (e) {
      setError(recognitionErrorMessage((e as Error).message || "unknown"));
    }
  }, [lang]);

  const stop = useCallback(() => rec.current?.stop(), []);
  return { listening, interim, error, start, stop };
}
