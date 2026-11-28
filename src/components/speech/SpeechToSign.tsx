"use client";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import { MicIcon, StopIcon, UploadIcon } from "@/components/icons";
import { SignPlayer, type PlayItem, type Segment } from "@/components/player/SignPlayer";
import { Button, Card, Notice, Spinner, cx } from "@/components/ui";
import { useDataset } from "@/lib/hooks/useDataset";
import { useHydrated, useSettings } from "@/lib/hooks/useStores";
import { getSttAvailability, transcribeOnServer, type SttAvailability } from "@/lib/stt/client";
import { saveHistory, updateSettings } from "@/lib/storage/stores";
import type { RecognitionLang } from "@/lib/storage/settings";
import { buildIndex, planTranslation, STEP_LABELS, type TranslationPlan } from "@/lib/translate/plan";
import { LargeTextDialog } from "./LargeTextDialog";
import { PipelineStages, type StageState } from "./PipelineStages";
import { PlanView } from "./PlanView";
import { useBrowserRecognition } from "./useBrowserRecognition";
import { recorderErrorMessage, useRecorder } from "./useRecorder";

type Method = "browser" | "server" | "upload" | "text";

const METHODS: { id: Method; label: string }[] = [
  { id: "browser", label: "Mikrofon" },
  { id: "server", label: "Yozib olish" },
  { id: "upload", label: "Audio fayl" },
  { id: "text", label: "Yozish" },
];

const LANGS: { value: RecognitionLang; label: string }[] = [
  { value: "uz-UZ", label: "Oʻzbekcha (uz-UZ)" },
  { value: "ru-RU", label: "Ruscha (ru-RU)" },
  { value: "en-US", label: "Inglizcha (en-US)" },
];

const fmt = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;

export function SpeechToSign() {
  const hydrated = useHydrated();
  const settings = useSettings();
  const { data, error: dataError } = useDataset();
  const index = useMemo(() => (data ? buildIndex(data) : null), [data]);

  const [avail, setAvail] = useState<SttAvailability | null>(null);
  const [method, setMethod] = useState<Method>("browser");
  const [text, setText] = useState("");
  const [plan, setPlan] = useState<TranslationPlan | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [consent, setConsent] = useState(false);
  const [big, setBig] = useState(false);
  const [saved, setSaved] = useState<string | null>(null);

  useEffect(() => {
    let alive = true;
    getSttAvailability().then((a) => {
      if (!alive) return;
      setAvail(a);
      if (!a.browser) setMethod(a.server ? "server" : "text");
    });
    return () => {
      alive = false;
    };
  }, []);

  const appendText = useCallback((t: string) => {
    setText((prev) => `${prev} ${t}`.trim());
    setPlan(null);
  }, []);
  const rec = useBrowserRecognition(settings.recognitionLang, appendText);

  const sendAudio = useCallback(
    async (blob: Blob, name?: string) => {
      setErr(null);
      setBusy("Audio matnga aylantirilmoqda…");
      try {
        const t = await transcribeOnServer(blob, name);
        if (t) appendText(t);
        else setErr("Audio ichida nutq topilmadi.");
      } catch (e) {
        setErr((e as Error).message);
      } finally {
        setBusy(null);
      }
    },
    [appendText],
  );
  const recorder = useRecorder((b) => void sendAudio(b));

  const translate = () => {
    if (!index || !text.trim()) return;
    const p = planTranslation(text, index);
    setPlan(p);
    setText(p.cleaned);
    setSaved(null);
  };

  const items: PlayItem[] = [];
  const segments: Segment[] = [];
  plan?.sentences.forEach((s) =>
    s.steps.forEach((st) => {
      if (!st.clips.length) return;
      const seg = segments.push({ title: st.text, kindLabel: STEP_LABELS[st.kind] }) - 1;
      st.clips.forEach((c, k) =>
        items.push({
          key: `${seg}-${k}-${c.entryId}`,
          src: c.videoUrl,
          poster: c.posterUrl,
          label: st.kind === "fingerspell" ? c.label.toUpperCase() : c.label,
          gloss: c.gloss,
          segment: seg,
          attribution: c.attribution,
        }),
      );
    }),
  );

  const capturing = rec.listening || recorder.recording || !!busy;
  const stages: StageState[] = [
    capturing ? "active" : text ? "done" : "pending",
    text ? "done" : "pending",
    plan ? "done" : text ? "active" : "pending",
    plan ? (plan.hasAnySign ? "done" : "blocked") : "pending",
    plan ? (plan.hasAnySign ? "active" : "blocked") : "pending",
  ];

  const methodAvailable = (m: Method) =>
    m === "text" ? true : m === "browser" ? !!avail?.browser : !!avail?.server;

  return (
    <div className="space-y-6">
      <Card>
        <PipelineStages states={stages} />
      </Card>

      {dataError && <Notice tone="error" live="assertive" title="Lugʻatni yuklab boʻlmadi">{dataError}</Notice>}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Card className="space-y-4">
          <h2 className="text-lg font-bold">1. Nutq yoki matn</h2>
          <div role="tablist" aria-label="Kiritish usuli" className="grid grid-cols-4 gap-1 rounded-2xl bg-canvas p-1">
            {METHODS.map((m) => (
              <button
                key={m.id}
                role="tab"
                type="button"
                aria-selected={method === m.id}
                onClick={() => setMethod(m.id)}
                className={cx(
                  "min-h-11 rounded-xl px-1 text-sm font-bold",
                  method === m.id ? "bg-surface text-brand-700 shadow-sm" : "text-muted",
                )}
              >
                {m.label}
              </button>
            ))}
          </div>

          {!hydrated || !avail ? (
            <Spinner label="Imkoniyatlar tekshirilmoqda…" />
          ) : !methodAvailable(method) ? (
            <Notice tone="warning" title={method === "browser" ? "Brauzer nutqni aniqlamaydi" : "Server nutqni aniqlash sozlanmagan"}>
              {method === "browser"
                ? "Bu brauzerda Web Speech API yoʻq (masalan, Firefox). Chrome/Edge’dan foydalaning yoki matnni yozing."
                : "Administrator STT_API_URL, STT_API_KEY va STT_MODEL ni sozlagach, audio yozib olish va fayl yuklash ishlaydi. Hozircha «Yozish» usulidan foydalaning."}
            </Notice>
          ) : method === "browser" ? (
            <div className="space-y-4">
              <p className="text-sm text-muted">
                Brauzer nutqni aniqlash xizmatidan foydalanadi. Chrome’da audio Google serverlariga yuborilishi mumkin.
              </p>
              <div className="flex flex-col items-center gap-3">
                <button
                  type="button"
                  onClick={rec.listening ? rec.stop : rec.start}
                  aria-pressed={rec.listening}
                  data-testid="mic-button"
                  className={cx(
                    "grid h-28 w-28 place-items-center rounded-full text-white transition-colors",
                    rec.listening ? "listening bg-danger" : "bg-brand-600 hover:bg-brand-700",
                  )}
                >
                  {rec.listening ? <StopIcon size={44} /> : <MicIcon size={44} />}
                  <span className="sr-only">{rec.listening ? "Tinglashni toʻxtatish" : "Gapirishni boshlash"}</span>
                </button>
                <p role="status" className="flex items-center gap-2 font-bold">
                  {rec.listening && <span aria-hidden="true" className="h-3 w-3 animate-pulse rounded-full bg-danger" />}
                  {rec.listening ? "Mikrofon yoqilgan — tinglanmoqda" : "Gapirish uchun bosing"}
                </p>
              </div>
              <div>
                <label htmlFor="rec-lang" className="mb-1 block text-sm font-semibold">Nutq tili</label>
                <select
                  id="rec-lang"
                  value={settings.recognitionLang}
                  disabled={rec.listening}
                  onChange={(e) => updateSettings({ recognitionLang: e.target.value as RecognitionLang })}
                  className="min-h-12 w-full rounded-xl border-2 border-line bg-surface px-3"
                >
                  {LANGS.map((l) => (
                    <option key={l.value} value={l.value}>{l.label}</option>
                  ))}
                </select>
              </div>
              {rec.error && <Notice tone="error" live="assertive">{rec.error}</Notice>}
            </div>
          ) : method === "server" ? (
            <div className="space-y-4">
              <label className="flex items-start gap-3 rounded-xl bg-canvas p-3">
                <input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} className="mt-1 h-5 w-5 accent-brand-600" />
                <span className="text-sm">
                  Ovozim yozib olinishiga va <strong>faqat matnga aylantirish uchun</strong> serverga yuborilishiga roziman.
                  Audio saqlanmaydi.
                </span>
              </label>
              <div className="flex flex-col items-center gap-3">
                <button
                  type="button"
                  disabled={!consent || !!busy}
                  onClick={recorder.recording ? recorder.stop : () => void recorder.start()}
                  data-testid="record-button"
                  className={cx(
                    "grid h-28 w-28 place-items-center rounded-full text-white disabled:bg-brand-300",
                    recorder.recording ? "listening bg-danger" : "bg-brand-600",
                  )}
                >
                  {recorder.recording ? <StopIcon size={44} /> : <MicIcon size={44} />}
                  <span className="sr-only">{recorder.recording ? "Yozishni toʻxtatish" : "Yozishni boshlash"}</span>
                </button>
                <p role="status" className="flex items-center gap-2 font-bold" data-testid="record-status">
                  {recorder.recording && <span aria-hidden="true" className="h-3 w-3 animate-pulse rounded-full bg-danger" />}
                  {recorder.recording ? `Yozilmoqda ${fmt(recorder.seconds)} — toʻxtatish uchun bosing` : consent ? "Yozish uchun bosing" : "Avval rozilik bering"}
                </p>
              </div>
              {recorder.error && <Notice tone="error" live="assertive">{recorderErrorMessage(recorder.error)}</Notice>}
            </div>
          ) : method === "upload" ? (
            <div className="space-y-3">
              <label htmlFor="audio-file" className="flex min-h-24 cursor-pointer flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-brand-300 bg-brand-50 p-4 text-center font-semibold text-brand-800">
                <UploadIcon /> Audio faylni tanlang (maks. 25 MB)
              </label>
              <input
                id="audio-file"
                type="file"
                accept="audio/*"
                className="sr-only"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) void sendAudio(f, f.name);
                  e.target.value = "";
                }}
              />
              <p className="text-sm text-muted">Fayl faqat matnga aylantirish uchun yuboriladi va saqlanmaydi.</p>
            </div>
          ) : (
            <p className="text-muted">Matnni oʻng tomondagi maydonga yozing.</p>
          )}
          {busy && <Spinner label={busy} />}
          {err && <Notice tone="error" live="assertive">{err}</Notice>}
        </Card>

        <Card className="space-y-3">
          <label htmlFor="stt-text" className="block text-lg font-bold">2. Matn (tahrirlash mumkin)</label>
          <textarea
            id="stt-text"
            value={text}
            onChange={(e) => {
              setText(e.target.value);
              setPlan(null);
            }}
            rows={5}
            placeholder="Masalan: Assalomu alaykum. Ismingiz nima?"
            className="w-full rounded-xl border-2 border-line bg-surface p-3 text-xl"
          />
          {rec.interim && <p className="text-muted italic" aria-live="polite">… {rec.interim}</p>}
          <Button size="lg" className="w-full" onClick={translate} disabled={!text.trim() || !index} data-testid="translate-button">
            Imo-ishoraga tarjima qilish
          </Button>
          <div className="flex flex-wrap gap-2">
            <Button variant="secondary" onClick={() => setBig(true)} disabled={!text.trim()}>Katta koʻrsatish</Button>
            <Button variant="secondary" onClick={() => { setText(""); setPlan(null); }} disabled={!text}>Tozalash</Button>
          </div>
        </Card>
      </div>

      {plan && (
        <div className="space-y-6" aria-live="polite">
          {plan.hasAnySign ? (
            <SignPlayer items={items} segments={segments} caption={plan.cleaned} />
          ) : (
            <Notice tone="warning" title="Tarjima mavjud emas" live="polite">
              Bu matn uchun ekspertlar tasdiqlagan imo-ishora videosi hozircha yoʻq. SIGN AI belgini taxmin qilmaydi,
              boshqa imo-ishora tilidan olmaydi va oʻxshash harakat bilan almashtirmaydi. Suhbatdoshga matnni{" "}
              <button type="button" className="font-bold underline" onClick={() => setBig(true)}>katta qilib koʻrsating</button>.
            </Notice>
          )}
          <PlanView plan={plan} />
          <div className="flex flex-wrap items-center gap-3">
            <Button
              variant="ghost"
              disabled={!settings.historyConsent}
              onClick={() => {
                const r = saveHistory({
                  kind: "speech-to-sign",
                  input: plan.cleaned,
                  output: plan.hasAnySign ? plan.clips.map((c) => c.gloss ?? c.label).join(" · ") : "Tarjima mavjud emas",
                  engine: "phrase-planner-v2",
                });
                setSaved(r ? "Tarixga saqlandi." : "Saqlab boʻlmadi.");
              }}
            >
              Tarixga saqlash
            </Button>
            {!settings.historyConsent && (
              <span className="text-sm text-muted">
                Tarix oʻchiq — <Link className="font-semibold text-brand-700 underline" href="/settings#maxfiylik">yoqish</Link>
              </span>
            )}
            {saved && <span role="status" className="text-sm font-semibold text-ok">{saved}</span>}
          </div>
        </div>
      )}

      {big && <LargeTextDialog text={text} onClose={() => setBig(false)} />}
    </div>
  );
}
