/** Server-side speech-to-text configuration (never imported by client code). */
export const MAX_AUDIO_BYTES = 25 * 1024 * 1024;

export interface SttConfig {
  url: string;
  key: string;
  model: string;
  language: string;
}

/**
 * OpenAI-compatible transcription API (POST {STT_API_URL}/audio/transcriptions).
 * Set STT_API_URL, STT_API_KEY and STT_MODEL to a provider that supports Uzbek.
 */
export function readSttConfig(env: Record<string, string | undefined> = process.env): SttConfig | null {
  const url = env.STT_API_URL?.trim();
  const key = env.STT_API_KEY?.trim();
  const model = env.STT_MODEL?.trim();
  if (!url || !key || !model) return null;
  return { url: url.replace(/\/$/, ""), key, model, language: env.STT_LANGUAGE?.trim() || "uz" };
}

export function isAllowedAudioType(type: string): boolean {
  return /^audio\/(webm|ogg|mpeg|mp3|mp4|m4a|x-m4a|wav|x-wav|wave|flac|aac)(;.*)?$/i.test(type) || /^video\/webm/i.test(type);
}
