"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { Button, Card, Notice, Toggle } from "@/components/ui";
import { useHydrated, useSettings } from "@/lib/hooks/useStores";
import { getVoices, hasUzbekVoice, isTtsSupported, speak } from "@/lib/speech/tts";
import { deleteAllLocalData, updateSettings } from "@/lib/storage/stores";
import { isSupabaseConfigured } from "@/lib/supabase/client";
import type { PlaybackRate, RecognitionLang, TextSize, UiLanguage } from "@/lib/storage/settings";
import { LANGUAGES } from "@/i18n/messages";
import { clearClipCache } from "@/lib/pwa/clipCache";

function useVoices() {
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([]);
  useEffect(() => {
    if (!isTtsSupported()) return;
    const load = () => setVoices(getVoices());
    load();
    window.speechSynthesis.addEventListener("voiceschanged", load);
    return () => window.speechSynthesis.removeEventListener("voiceschanged", load);
  }, []);
  return voices;
}

export function SettingsForm() {
  const s = useSettings();
  const hydrated = useHydrated();
  const voices = useVoices();
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleted, setDeleted] = useState(false);
  const cloud = hydrated && isSupabaseConfigured();

  const [cacheCleared, setCacheCleared] = useState(false);
  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
      <Card as="section">
        <h2 className="mb-2 text-xl font-bold">Til va ijro</h2>
        <div className="divide-y divide-line">
          <div className="py-3">
            <label htmlFor="ui-lang" className="mb-1 block font-semibold">Interfeys tili</label>
            <select id="ui-lang" value={s.uiLanguage} onChange={(e) => updateSettings({ uiLanguage: e.target.value as UiLanguage })} className="min-h-12 w-full rounded-xl border-2 border-line bg-surface px-3">
              {LANGUAGES.map((l) => (
                <option key={l.code} value={l.code} disabled={!l.ready}>
                  {l.label}{l.ready ? "" : " — tez orada"}
                </option>
              ))}
            </select>
          </div>
          <fieldset className="py-3">
            <legend className="mb-2 font-semibold">Imo-ishora videosi tezligi</legend>
            <div className="grid grid-cols-3 gap-2">
              {([0.5, 0.75, 1] as PlaybackRate[]).map((r) => (
                <label key={r} className={`flex min-h-12 cursor-pointer items-center justify-center rounded-xl border-2 font-semibold has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-brand-600 ${s.playbackRate === r ? "border-brand-600 bg-brand-50 text-brand-800" : "border-line"}`}>
                  <input type="radio" name="rate" className="sr-only" checked={s.playbackRate === r} onChange={() => updateSettings({ playbackRate: r })} />
                  {r}×
                </label>
              ))}
            </div>
          </fieldset>
          <div className="py-3">
            <label htmlFor="rec-lang-s" className="mb-1 block font-semibold">Mikrofon: nutq tili</label>
            <select id="rec-lang-s" value={s.recognitionLang} onChange={(e) => updateSettings({ recognitionLang: e.target.value as RecognitionLang })} className="min-h-12 w-full rounded-xl border-2 border-line bg-surface px-3">
              <option value="uz-UZ">Oʻzbekcha (uz-UZ)</option>
              <option value="ru-RU">Ruscha (ru-RU)</option>
              <option value="en-US">Inglizcha (en-US)</option>
            </select>
            <p className="mt-1 text-sm text-muted">Mikrofon faqat siz tugmani bosganingizda yoqiladi.</p>
          </div>
        </div>
      </Card>

      <Card as="section">
        <h2 className="mb-2 text-xl font-bold">Koʻrinish va qulaylik</h2>
        <fieldset className="py-3">
          <legend className="mb-2 font-semibold">Matn oʻlchami</legend>
          <div className="grid grid-cols-3 gap-2">
            {(["normal", "large", "xlarge"] as TextSize[]).map((t, i) => (
              <label key={t} className={`flex min-h-12 cursor-pointer items-center justify-center rounded-xl border-2 px-1 text-center leading-tight font-semibold has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-brand-600 ${s.textSize === t ? "border-brand-600 bg-brand-50 text-brand-800" : "border-line"}`}>
                <input type="radio" name="textSize" className="sr-only" checked={s.textSize === t} onChange={() => updateSettings({ textSize: t })} />
                <span style={{ fontSize: `${1 + i * 0.1}rem` }}>{["Oddiy", "Katta", "Juda katta"][i]}</span>
              </label>
            ))}
          </div>
        </fieldset>
        <div className="divide-y divide-line">
          <Toggle id="hc" label="Yuqori kontrast" description="Matn va chegaralarni toʻqroq qiladi." checked={s.highContrast} onChange={(v) => updateSettings({ highContrast: v })} />
          <Toggle id="rm" label="Animatsiyalarni kamaytirish" checked={s.reduceMotion} onChange={(v) => updateSettings({ reduceMotion: v })} />
        </div>
      </Card>

      <Card as="section">
        <h2 className="mb-2 text-xl font-bold">Kamera va aniqlash</h2>
        <div className="divide-y divide-line">
          <Toggle id="mirror" label="Kamerani koʻzgu kabi koʻrsatish" checked={s.mirrorCamera} onChange={(v) => updateSettings({ mirrorCamera: v })} />
          <Toggle id="lm" label="Kuzatuv nuqtalarini koʻrsatish" description="Qoʻl, tana va yuz nuqtalari kamera ustida." checked={s.showLandmarks} onChange={(v) => updateSettings({ showLandmarks: v })} />
          <div className="py-3">
            <label htmlFor="tracker" className="mb-1 block font-semibold">Kuzatuv rejimi</label>
            <select id="tracker" value={s.trackerMode} onChange={(e) => updateSettings({ trackerMode: e.target.value as "hands" | "holistic" })} className="min-h-12 w-full rounded-xl border-2 border-line bg-surface px-3">
              <option value="hands">Faqat qoʻllar — tez, kuchsiz telefonlar uchun</option>
              <option value="holistic">Qoʻl + tana + yuz — toʻliqroq, ogʻirroq</option>
            </select>
          </div>
          <div className="py-3">
            <label htmlFor="thr" className="font-semibold">Ishonch chegarasi: {Math.round(s.confidenceThreshold * 100)}%</label>
            <p id="thr-desc" className="text-sm text-muted">Yuqoriroq — kamroq, lekin barqarorroq natija.</p>
            <input id="thr" aria-describedby="thr-desc" type="range" min={0.3} max={0.95} step={0.05} value={s.confidenceThreshold} onChange={(e) => updateSettings({ confidenceThreshold: Number(e.target.value) })} className="mt-2 h-10 w-full accent-brand-600" />
          </div>
        </div>
      </Card>

      <Card as="section">
        <h2 className="mb-2 text-xl font-bold">Ovoz</h2>
        {hydrated && !isTtsSupported() && <Notice tone="warning">Bu brauzerda ovoz chiqarish mavjud emas.</Notice>}
        {hydrated && isTtsSupported() && voices.length > 0 && !hasUzbekVoice(voices) && (
          <Notice tone="info">
            Qurilmangizda oʻzbekcha ovoz topilmadi. Matn boshqa til ovozida oʻqiladi va talaffuz notoʻgʻri boʻlishi mumkin.
          </Notice>
        )}
        <div className="divide-y divide-line">
          <div className="py-3">
            <label htmlFor="voice" className="mb-1 block font-semibold">Ovoz</label>
            <select id="voice" value={s.voiceURI} onChange={(e) => updateSettings({ voiceURI: e.target.value })} className="min-h-12 w-full rounded-xl border-2 border-line bg-surface px-3">
              <option value="">Avtomatik (oʻzbekcha boʻlsa)</option>
              {voices.map((v) => (
                <option key={v.voiceURI} value={v.voiceURI}>{v.name} ({v.lang})</option>
              ))}
            </select>
          </div>
          <div className="py-3">
            <label htmlFor="rate" className="font-semibold">Tezlik: {s.speechRate.toFixed(2)}×</label>
            <input id="rate" type="range" min={0.5} max={1.5} step={0.05} value={s.speechRate} onChange={(e) => updateSettings({ speechRate: Number(e.target.value) })} className="mt-2 h-10 w-full accent-brand-600" />
          </div>
          <Toggle id="autospeak" label="Aniqlangan soʻzni avtomatik oʻqish" checked={s.autoSpeak} onChange={(v) => updateSettings({ autoSpeak: v })} />
          <div className="py-3">
            <Button variant="secondary" onClick={() => speak("Salom! Bu ovoz sinovi.", { rate: s.speechRate, voiceURI: s.voiceURI })} disabled={!hydrated || !isTtsSupported()}>
              Ovozni sinash
            </Button>
          </div>
        </div>
      </Card>

      <Card as="section">
        <h2 id="maxfiylik" className="mb-2 scroll-mt-24 text-xl font-bold">Maxfiylik va maʼlumotlar</h2>
        <div className="divide-y divide-line">
          <Toggle
            id="consent"
            label="Tarjimalar tarixini saqlashga roziman"
            description="Faqat shu qurilmada (localStorage). Istalgan vaqtda oʻchirish mumkin."
            checked={s.historyConsent}
            onChange={(v) => updateSettings({ historyConsent: v })}
          />
          <Toggle
            id="offline-clips"
            label="Tasdiqlangan videolarni oflayn saqlashga ruxsat"
            description="Lugʻatda «Oflayn saqlash» tugmasi paydo boʻladi. Shaxsiy yozuvlar hech qachon keshlanmaydi."
            checked={s.offlineClips}
            onChange={(v) => updateSettings({ offlineClips: v })}
          />
          <Toggle
            id="cloud"
            label="Tarixni bulutga sinxronlash (Supabase)"
            description={cloud ? "Anonim akkaunt bilan, faqat sizga koʻrinadi." : "Server sozlanmagan — mavjud emas."}
            checked={s.cloudSync}
            disabled={!cloud || !s.historyConsent}
            onChange={(v) => updateSettings({ cloudSync: v })}
          />
        </div>
        <div className="mt-4 flex flex-wrap gap-2">
          <Link href="/history" className="inline-flex min-h-11 items-center rounded-2xl border-2 border-brand-200 px-4 font-semibold text-brand-700 hover:bg-brand-50">Tarixni koʻrish</Link>
          <Link href="/privacy" className="inline-flex min-h-11 items-center rounded-2xl px-4 font-semibold text-brand-700 hover:bg-brand-50">Maxfiylik siyosati</Link>
        </div>
        <div className="mt-4">
          <Button variant="secondary" onClick={() => clearClipCache().then(() => setCacheCleared(true))}>Oflayn videolarni oʻchirish</Button>
          {cacheCleared && <span role="status" className="ml-2 text-sm font-semibold text-ok">Tozalandi</span>}
        </div>
        <div className="mt-6 rounded-2xl border-2 border-danger/30 p-4">
          <h3 className="font-bold text-danger">Barcha mahalliy maʼlumotlarni oʻchirish</h3>
          <p className="mb-3 text-sm text-muted">Sozlamalar va tarix shu qurilmadan butunlay oʻchiriladi.</p>
          {!confirmDelete ? (
            <Button variant="danger" onClick={() => { setConfirmDelete(true); setDeleted(false); }}>Oʻchirish…</Button>
          ) : (
            <div className="flex flex-wrap gap-2">
              <Button variant="danger" onClick={() => { deleteAllLocalData(); void clearClipCache(); setConfirmDelete(false); setDeleted(true); }}>Ha, hammasini oʻchirish</Button>
              <Button variant="secondary" onClick={() => setConfirmDelete(false)}>Bekor qilish</Button>
            </div>
          )}
          {deleted && <p role="status" className="mt-2 font-semibold text-ok">Maʼlumotlar oʻchirildi.</p>}
        </div>
      </Card>
    </div>
  );
}
