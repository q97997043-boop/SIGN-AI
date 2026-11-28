export type TextSize = "normal" | "large" | "xlarge";
export type RecognitionLang = "uz-UZ" | "ru-RU" | "en-US";
export type UiLanguage = "uz" | "ru" | "en";
export type PlaybackRate = 0.5 | 0.75 | 1;
export type TrackerModeSetting = "hands" | "holistic";
export type SttProviderSetting = "browser" | "server";

export interface Settings {
  uiLanguage: UiLanguage;
  playbackRate: PlaybackRate;
  trackerMode: TrackerModeSetting;
  sttProvider: SttProviderSetting;
  /** Explicit opt-in to keep verified clips for offline playback. */
  offlineClips: boolean;
  textSize: TextSize;
  highContrast: boolean;
  reduceMotion: boolean;
  /** Mirror the camera preview (selfie view). */
  mirrorCamera: boolean;
  showLandmarks: boolean;
  /** Minimum smoothed confidence before a recognised sign is accepted (0.3–0.95). */
  confidenceThreshold: number;
  speechRate: number;
  /** Preferred speechSynthesis voice URI; "" = automatic. */
  voiceURI: string;
  autoSpeak: boolean;
  recognitionLang: RecognitionLang;
  /** Explicit opt-in: save translations to history on this device. */
  historyConsent: boolean;
  /** Explicit opt-in: also sync history to Supabase (only if configured). */
  cloudSync: boolean;
  /** User has acknowledged the privacy / prototype notice. */
  noticeAcknowledged: boolean;
}

export const DEFAULT_SETTINGS: Settings = {
  uiLanguage: "uz",
  playbackRate: 1,
  trackerMode: "hands",
  sttProvider: "browser",
  offlineClips: false,
  textSize: "normal",
  highContrast: false,
  reduceMotion: false,
  mirrorCamera: true,
  showLandmarks: true,
  confidenceThreshold: 0.6,
  speechRate: 0.95,
  voiceURI: "",
  autoSpeak: false,
  recognitionLang: "uz-UZ",
  historyConsent: false,
  cloudSync: false,
  noticeAcknowledged: false,
};

export const SETTINGS_KEY = "signai.settings.v2";

const clamp = (n: unknown, lo: number, hi: number, d: number) =>
  typeof n === "number" && Number.isFinite(n) ? Math.min(hi, Math.max(lo, n)) : d;
const bool = (v: unknown, d: boolean) => (typeof v === "boolean" ? v : d);
const oneOf = <T extends string>(v: unknown, opts: readonly T[], d: T): T =>
  typeof v === "string" && (opts as readonly string[]).includes(v) ? (v as T) : d;

/** Validates untrusted (localStorage) input field by field, falling back to defaults. */
export function parseSettings(raw: unknown): Settings {
  const r = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;
  const d = DEFAULT_SETTINGS;
  const historyConsent = bool(r.historyConsent, d.historyConsent);
  const rate = r.playbackRate;
  return {
    uiLanguage: oneOf(r.uiLanguage, ["uz", "ru", "en"] as const, d.uiLanguage),
    playbackRate: rate === 0.5 || rate === 0.75 || rate === 1 ? rate : d.playbackRate,
    trackerMode: oneOf(r.trackerMode, ["hands", "holistic"] as const, d.trackerMode),
    sttProvider: oneOf(r.sttProvider, ["browser", "server"] as const, d.sttProvider),
    offlineClips: bool(r.offlineClips, d.offlineClips),
    textSize: oneOf(r.textSize, ["normal", "large", "xlarge"] as const, d.textSize),
    highContrast: bool(r.highContrast, d.highContrast),
    reduceMotion: bool(r.reduceMotion, d.reduceMotion),
    mirrorCamera: bool(r.mirrorCamera, d.mirrorCamera),
    showLandmarks: bool(r.showLandmarks, d.showLandmarks),
    confidenceThreshold: clamp(r.confidenceThreshold, 0.3, 0.95, d.confidenceThreshold),
    speechRate: clamp(r.speechRate, 0.5, 1.5, d.speechRate),
    voiceURI: typeof r.voiceURI === "string" ? r.voiceURI.slice(0, 300) : d.voiceURI,
    autoSpeak: bool(r.autoSpeak, d.autoSpeak),
    recognitionLang: oneOf(r.recognitionLang, ["uz-UZ", "ru-RU", "en-US"] as const, d.recognitionLang),
    historyConsent,
    // Cloud sync can never be on without local history consent.
    cloudSync: historyConsent && bool(r.cloudSync, d.cloudSync),
    noticeAcknowledged: bool(r.noticeAcknowledged, d.noticeAcknowledged),
  };
}

export function readSettings(storage: Pick<Storage, "getItem"> | undefined): Settings {
  try {
    const s = storage?.getItem(SETTINGS_KEY);
    return parseSettings(s ? JSON.parse(s) : null);
  } catch {
    return { ...DEFAULT_SETTINGS };
  }
}

export function writeSettings(storage: Pick<Storage, "setItem"> | undefined, s: Settings) {
  try {
    storage?.setItem(SETTINGS_KEY, JSON.stringify(s));
  } catch {
    /* storage full or blocked — settings stay in memory */
  }
}
