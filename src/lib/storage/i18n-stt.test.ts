import { describe, expect, it } from "vitest";
import { translate, uz } from "@/i18n/messages";
import { isAllowedAudioType, readSttConfig } from "@/lib/stt/server";
import { DEFAULT_SETTINGS, parseSettings } from "./settings";

describe("i18n", () => {
  it("falls back to Uzbek for untranslated languages", () => {
    expect(translate("ru", "nav.dictionary")).toBe(uz["nav.dictionary"]);
    expect(translate("uz", "nav.learn")).toBe("Oʻrganish");
  });
});

describe("settings v2", () => {
  it("validates new fields", () => {
    expect(parseSettings({ playbackRate: 0.75, trackerMode: "holistic", uiLanguage: "fr" })).toMatchObject({
      playbackRate: 0.75,
      trackerMode: "holistic",
      uiLanguage: "uz",
    });
    expect(parseSettings({ playbackRate: 2 }).playbackRate).toBe(1);
    expect(DEFAULT_SETTINGS.offlineClips).toBe(false);
  });
});

describe("server STT config", () => {
  it("is disabled unless url, key and model are all set", () => {
    expect(readSttConfig({})).toBeNull();
    expect(readSttConfig({ STT_API_URL: "https://x/v1", STT_API_KEY: "k" })).toBeNull();
    expect(readSttConfig({ STT_API_URL: "https://x/v1/", STT_API_KEY: "k", STT_MODEL: "m" })).toEqual({ url: "https://x/v1", key: "k", model: "m", language: "uz" });
  });
  it("accepts audio types only", () => {
    expect(isAllowedAudioType("audio/webm;codecs=opus")).toBe(true);
    expect(isAllowedAudioType("audio/mp4")).toBe(true);
    expect(isAllowedAudioType("image/png")).toBe(false);
  });
});
