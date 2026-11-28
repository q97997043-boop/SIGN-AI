"use client";
/** Minimal typing for the (still prefixed in Chrome/Safari) Web Speech API. */
export interface SpeechRecognitionLike {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  maxAlternatives: number;
  start(): void;
  stop(): void;
  abort(): void;
  onresult: ((e: { resultIndex: number; results: ArrayLike<ArrayLike<{ transcript: string }> & { isFinal: boolean }> }) => void) | null;
  onerror: ((e: { error: string }) => void) | null;
  onend: (() => void) | null;
  onstart: (() => void) | null;
}

type Ctor = new () => SpeechRecognitionLike;

export function getRecognitionCtor(): Ctor | null {
  if (typeof window === "undefined") return null;
  const w = window as unknown as { SpeechRecognition?: Ctor; webkitSpeechRecognition?: Ctor };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null;
}

export function isRecognitionSupported(): boolean {
  return getRecognitionCtor() !== null;
}

/** Maps Web Speech API error codes to Uzbek user-facing messages. */
export function recognitionErrorMessage(code: string): string {
  switch (code) {
    case "not-allowed":
    case "service-not-allowed":
      return "Mikrofonga ruxsat berilmadi. Brauzer manzil satridagi qulf belgisi orqali ruxsat bering.";
    case "no-speech":
      return "Ovoz eshitilmadi. Mikrofonga yaqinroq gapirib, qayta urinib koʻring.";
    case "audio-capture":
      return "Mikrofon topilmadi yoki boshqa dastur band qilgan.";
    case "network":
      return "Nutqni aniqlash xizmatiga ulanib boʻlmadi (internet kerak boʻlishi mumkin).";
    case "language-not-supported":
      return "Bu brauzer tanlangan tilda nutqni aniqlamaydi. Sozlamalarda boshqa til tanlang yoki matnni qoʻlda kiriting.";
    case "aborted":
      return "Tinglash toʻxtatildi.";
    default:
      return `Nutqni aniqlashda xatolik: ${code}`;
  }
}
