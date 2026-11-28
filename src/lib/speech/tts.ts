"use client";

export function isTtsSupported(): boolean {
  return typeof window !== "undefined" && "speechSynthesis" in window;
}

export function getVoices(): SpeechSynthesisVoice[] {
  return isTtsSupported() ? window.speechSynthesis.getVoices() : [];
}

/** Picks the configured voice, else an Uzbek voice, else null (browser default). */
export function pickVoice(voices: SpeechSynthesisVoice[], preferredURI: string) {
  return (
    voices.find((v) => v.voiceURI === preferredURI) ??
    voices.find((v) => v.lang.toLowerCase().startsWith("uz")) ??
    null
  );
}

export function hasUzbekVoice(voices: SpeechSynthesisVoice[]): boolean {
  return voices.some((v) => v.lang.toLowerCase().startsWith("uz"));
}

export function speak(text: string, opts: { rate: number; voiceURI: string }): boolean {
  if (!isTtsSupported() || !text.trim()) return false;
  const synth = window.speechSynthesis;
  synth.cancel();
  const u = new SpeechSynthesisUtterance(text);
  const voice = pickVoice(synth.getVoices(), opts.voiceURI);
  if (voice) {
    u.voice = voice;
    u.lang = voice.lang;
  } else {
    u.lang = "uz-UZ";
  }
  u.rate = opts.rate;
  synth.speak(u);
  return true;
}

export function stopSpeaking() {
  if (isTtsSupported()) window.speechSynthesis.cancel();
}
