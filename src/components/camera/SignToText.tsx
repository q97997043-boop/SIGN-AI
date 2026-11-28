"use client";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { CameraIcon, HandIcon, StopIcon, VolumeIcon } from "@/components/icons";
import { Badge, Button, Card, Notice, Spinner, cx } from "@/components/ui";
import { createClassifier } from "@/lib/inference/registry";
import { PredictionSmoother } from "@/lib/inference/smoothing";
import { TASK_LABELS, type ClassifierInfo, type HandFrame, type RecognitionTask, type SignClassifier, type SignPrediction } from "@/lib/inference/types";
import { createTracker, type Tracker } from "@/lib/mediapipe/trackers";
import { useSettings } from "@/lib/hooks/useStores";
import { isTtsSupported, speak, stopSpeaking } from "@/lib/speech/tts";
import { saveHistory, updateSettings } from "@/lib/storage/stores";
import { describeCameraError, type CameraError } from "./cameraErrors";
import { drawFrame } from "./drawFrame";

type Status = "idle" | "requesting" | "loading" | "running" | "error";
type Facing = "user" | "environment";

const TASKS: RecognitionTask[] = ["dactyl", "isolated", "continuous", "sentence"];

export function SignToText() {
  const settings = useSettings();
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const trackerRef = useRef<Tracker | null>(null);
  const clfRef = useRef<SignClassifier | null>(null);
  const smoother = useRef(new PredictionSmoother());
  const raf = useRef<number | null>(null);
  const frames = useRef<HandFrame[]>([]);
  const sRef = useRef(settings);
  useEffect(() => {
    sRef.current = settings;
    smoother.current.setOptions({ minConfidence: settings.confidenceThreshold });
  }, [settings]);

  const [status, setStatus] = useState<Status>("idle");
  const [camError, setCamError] = useState<CameraError | null>(null);
  const [trackError, setTrackError] = useState<string | null>(null);
  const [modelInfo, setModelInfo] = useState<ClassifierInfo | null>(null);
  const [modelError, setModelError] = useState<string | null>(null);
  const [facing, setFacing] = useState<Facing>("user");
  const [view, setView] = useState({ hands: 0, pose: false, face: false, fps: 0 });
  const [candidate, setCandidate] = useState<{ text: string; confidence: number; low: boolean } | null>(null);
  const [words, setWords] = useState<string[]>([]);
  const [announce, setAnnounce] = useState("");

  const stopCamera = useCallback(() => {
    if (raf.current) cancelAnimationFrame(raf.current);
    raf.current = null;
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
    if (videoRef.current) videoRef.current.srcObject = null;
    const c = canvasRef.current;
    c?.getContext("2d")?.clearRect(0, 0, c.width, c.height);
    frames.current = [];
    smoother.current.reset();
    setCandidate(null);
    setView({ hands: 0, pose: false, face: false, fps: 0 });
    setStatus((s) => (s === "error" ? s : "idle"));
  }, []);

  useEffect(
    () => () => {
      stopCamera();
      trackerRef.current?.close();
      clfRef.current?.dispose();
      stopSpeaking();
    },
    [stopCamera],
  );

  const loop = useCallback(() => {
    const v = videoRef.current;
    const c = canvasRef.current;
    const tr = trackerRef.current;
    if (!v || !c) return;
    let last = -1;
    let ui = 0;
    let n = 0;
    let t0 = performance.now();
    let inflight = false;
    const onPred = (p: SignPrediction | null) => {
      const thr = sRef.current.confidenceThreshold;
      setCandidate(p ? { text: p.text, confidence: p.confidence, low: p.confidence < thr } : null);
      const committed = smoother.current.push(p && p.confidence >= thr ? p : null);
      if (committed) {
        setWords((w) => [...w, committed.text]);
        setAnnounce(`Tanildi: ${committed.text}`);
        if (sRef.current.autoSpeak) speak(committed.text, { rate: sRef.current.speechRate, voiceURI: sRef.current.voiceURI });
      }
    };
    const tick = () => {
      raf.current = requestAnimationFrame(tick);
      if (!tr || v.readyState < 2 || v.currentTime === last) return;
      last = v.currentTime;
      const now = performance.now();
      let f: HandFrame;
      try {
        f = tr.detect(v, now);
      } catch {
        return;
      }
      n++;
      if (c.width !== v.videoWidth) {
        c.width = v.videoWidth;
        c.height = v.videoHeight;
      }
      const ctx = c.getContext("2d");
      if (ctx) {
        if (sRef.current.showLandmarks) drawFrame(ctx, f, c.width, c.height, true);
        else ctx.clearRect(0, 0, c.width, c.height);
      }
      const clf = clfRef.current;
      if (clf) {
        frames.current.push(f);
        if (frames.current.length > clf.info.sequenceLength) frames.current.shift();
        if (!inflight) {
          const r = clf.predict(frames.current);
          if (r instanceof Promise) {
            inflight = true;
            r.then(onPred, () => onPred(null)).finally(() => (inflight = false));
          } else onPred(r);
        }
      }
      if (now - ui > 150) {
        const el = (now - t0) / 1000;
        const fps = el > 0 ? Math.round(n / el) : 0;
        if (el > 2) {
          t0 = now;
          n = 0;
        }
        ui = now;
        setView({ hands: f.hands.length, pose: !!f.pose, face: !!f.face, fps });
      }
    };
    tick();
  }, []);

  const start = useCallback(
    async (face: Facing = facing) => {
      setCamError(null);
      setTrackError(null);
      if (!window.isSecureContext) {
        setCamError(describeCameraError(null, { secure: false }));
        return setStatus("error");
      }
      if (!navigator.mediaDevices?.getUserMedia) {
        setCamError(describeCameraError(null, { hasMediaDevices: false }));
        return setStatus("error");
      }
      setStatus("requesting");
      let stream: MediaStream;
      try {
        stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: face, width: { ideal: 960 }, height: { ideal: 720 } },
          audio: false,
        });
      } catch (e) {
        setCamError(describeCameraError(e));
        return setStatus("error");
      }
      streamRef.current = stream;
      const v = videoRef.current!;
      v.srcObject = stream;
      await v.play().catch(() => {});
      setStatus("loading");

      const mode = sRef.current.trackerMode;
      if (!trackerRef.current || trackerRef.current.mode !== mode) {
        trackerRef.current?.close();
        trackerRef.current = null;
        try {
          trackerRef.current = await createTracker(mode);
        } catch {
          setTrackError(
            mode === "holistic"
              ? "Toʻliq (qoʻl + tana + yuz) kuzatuv modeli yuklanmadi. Sozlamalarda «Faqat qoʻllar» rejimini tanlang yoki internetni tekshiring."
              : "Qoʻl kuzatuv modeli yuklanmadi. Internet aloqasini tekshiring yoki modelni oʻz serveringizga joylang (README).",
          );
        }
      }
      if (!clfRef.current) {
        const clf = createClassifier();
        if (clf) {
          try {
            await clf.load();
            clfRef.current = clf;
            setModelInfo(clf.info);
          } catch (e) {
            setModelError(`Sozlangan model yuklanmadi: ${(e as Error).message}`);
          }
        }
      }
      setStatus("running");
      loop();
    },
    [facing, loop],
  );

  const flip = () => {
    const nf: Facing = facing === "user" ? "environment" : "user";
    setFacing(nf);
    if (status === "running") {
      stopCamera();
      void start(nf);
    }
  };

  const running = status === "running";
  const busy = status === "requesting" || status === "loading";
  const mirror = settings.mirrorCamera && facing === "user";
  const sentence = words.join(" ");

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
      <div className="space-y-4">
        {!modelInfo && (
          <Notice tone="warning" title="Imo-ishora tanish modeli ulanmagan">
            Kamera va qoʻl/tana nuqtalarini kuzatish ishlaydi, lekin oʻqitilgan Oʻzbek imo-ishora tili modeli yoʻq —
            shuning uchun imo-ishoralar <strong>tanilmaydi</strong> va matn chiqarilmaydi.{" "}
            <Link href="/about#model" className="font-bold underline">Nima kerak?</Link>
          </Notice>
        )}
        {modelError && <Notice tone="error" live="assertive">{modelError}</Notice>}

        <Card flush className="overflow-hidden">
          <div className="relative aspect-[3/4] max-h-[70dvh] w-full bg-navy-deep landscape:aspect-video">
            <video
              ref={videoRef}
              playsInline
              muted
              aria-label="Kamera tasviri"
              data-testid="camera-video"
              className={cx("absolute inset-0 h-full w-full object-cover", mirror && "-scale-x-100")}
            />
            <canvas ref={canvasRef} aria-hidden="true" className={cx("pointer-events-none absolute inset-0 h-full w-full object-cover", mirror && "-scale-x-100")} />
            {!running && (
              <div className="dot-grid absolute inset-0 grid place-items-center bg-brand-50 p-6 text-center">
                <div className="max-w-md space-y-3">
                  <span className="mx-auto grid h-16 w-16 place-items-center rounded-2xl bg-brand-600 text-white">
                    <CameraIcon size={32} />
                  </span>
                  {busy ? (
                    <p className="font-semibold text-navy">
                      <Spinner label={status === "requesting" ? "Kamera ruxsati soʻralmoqda…" : "Kuzatuv modeli yuklanmoqda…"} />
                    </p>
                  ) : (
                    <>
                      <h2 className="text-xl font-bold text-navy">Kamera ruxsati kerak</h2>
                      <p className="text-navy/80">
                        Kamera faqat siz bosganingizda yoqiladi. Tasvir <strong>qurilmangizda</strong> qayta ishlanadi, yuborilmaydi va
                        yozib olinmaydi.
                      </p>
                    </>
                  )}
                </div>
              </div>
            )}
            {running && (
              <div className="absolute top-3 left-3 flex flex-wrap gap-2">
                <Badge tone="error">
                  <span aria-hidden="true" className="h-2.5 w-2.5 animate-pulse rounded-full bg-danger" /> Kamera faol
                </Badge>
                <Badge tone={view.hands ? "success" : "neutral"}>
                  <HandIcon size={14} /> {view.hands ? `${view.hands} ta qoʻl` : "Qoʻl koʻrinmayapti"}
                </Badge>
                {view.pose && <Badge tone="neutral">Tana</Badge>}
                {view.face && <Badge tone="neutral">Yuz</Badge>}
                <Badge tone="neutral">{view.fps} kadr/s</Badge>
              </div>
            )}
          </div>
          <div className="flex flex-col gap-3 border-t border-line p-4 sm:flex-row sm:items-center">
            {!running ? (
              <Button size="lg" onClick={() => void start()} disabled={busy} className="sm:flex-none" data-testid="camera-start">
                <CameraIcon /> {status === "error" ? "Qayta urinish" : "Kamerani yoqish"}
              </Button>
            ) : (
              <Button size="lg" variant="danger" onClick={stopCamera} data-testid="camera-stop">
                <StopIcon /> Kamerani oʻchirish
              </Button>
            )}
            <Button variant="secondary" onClick={flip} disabled={busy}>
              {facing === "user" ? "Orqa kamera" : "Old kamera"}
            </Button>
            <label className="flex items-center gap-2 text-sm font-semibold">
              Kuzatuv:
              <select
                value={settings.trackerMode}
                disabled={running || busy}
                onChange={(e) => updateSettings({ trackerMode: e.target.value as "hands" | "holistic" })}
                className="min-h-11 rounded-xl border-2 border-line bg-surface px-2"
              >
                <option value="hands">Faqat qoʻllar (tezroq)</option>
                <option value="holistic">Qoʻl + tana + yuz</option>
              </select>
            </label>
          </div>
        </Card>
        {camError && (
          <Notice tone="error" title="Kamerani ishga tushirib boʻlmadi" live="assertive">
            <span data-testid="camera-error">{camError.message}</span>
          </Notice>
        )}
        {trackError && <Notice tone="error" live="assertive"><span data-testid="tracker-error">{trackError}</span></Notice>}
      </div>

      <div className="space-y-4">
        <Card>
          <h2 className="mb-2 text-lg font-bold">Tanish natijasi</h2>
          {!modelInfo ? (
            <p className="rounded-xl bg-canvas p-4 font-semibold text-muted" data-testid="no-model">
              Model yoʻq — imo-ishora tanilmaydi.
            </p>
          ) : candidate ? (
            candidate.low ? (
              <p className="rounded-xl bg-warn-bg p-4 font-semibold text-warn-ink">
                Tanib boʻlmadi (ishonch {Math.round(candidate.confidence * 100)}% — chegara {Math.round(settings.confidenceThreshold * 100)}%)
              </p>
            ) : (
              <div>
                <p className="text-4xl font-extrabold text-brand-700">{candidate.text}</p>
                <p className="mt-1 text-sm text-muted">Ishonch: {Math.round(candidate.confidence * 100)}%</p>
                <div className="mt-2 h-2.5 overflow-hidden rounded-full bg-brand-100" aria-hidden="true">
                  <div className="h-full bg-brand-600" style={{ width: `${Math.round(candidate.confidence * 100)}%` }} />
                </div>
              </div>
            )
          ) : (
            <p className="text-muted">Imo-ishora koʻrsating…</p>
          )}
          <p className="sr-only" aria-live="polite">{announce}</p>
        </Card>

        {modelInfo && (
          <Card className="space-y-3">
            <h2 className="text-lg font-bold">Matn</h2>
            <p className="min-h-16 rounded-xl bg-canvas p-3 text-2xl font-semibold">{sentence || <span className="text-base font-normal text-muted">Tanilgan soʻzlar shu yerda.</span>}</p>
            <div className="grid grid-cols-2 gap-2">
              <Button className="col-span-2" size="lg" disabled={!sentence || !isTtsSupported()} onClick={() => speak(sentence, { rate: settings.speechRate, voiceURI: settings.voiceURI })}>
                <VolumeIcon /> Ovoz chiqarish
              </Button>
              <Button variant="secondary" disabled={!words.length} onClick={() => setWords((w) => w.slice(0, -1))}>Oxirgisini oʻchirish</Button>
              <Button variant="secondary" disabled={!words.length} onClick={() => setWords([])}>Tozalash</Button>
              <Button
                variant="ghost"
                className="col-span-2"
                disabled={!sentence || !settings.historyConsent}
                onClick={() => saveHistory({ kind: "sign-to-text", input: "(kamera)", output: sentence, engine: modelInfo.id })}
              >
                Tarixga saqlash
              </Button>
            </div>
          </Card>
        )}

        <Card>
          <h2 className="mb-1 text-lg font-bold">Imkoniyatlar holati</h2>
          <p className="mb-3 text-sm text-muted">Bular texnik jihatdan alohida vazifalar va alohida modellar talab qiladi.</p>
          <ul className="space-y-2" data-testid="capabilities">
            <li className="flex items-center justify-between gap-2 rounded-xl bg-canvas px-3 py-2">
              <span>Qoʻl / tana / yuz nuqtalarini kuzatish</span>
              <Badge tone="success">Ishlaydi</Badge>
            </li>
            {TASKS.map((t) => {
              const ok = modelInfo?.task === t;
              return (
                <li key={t} className="flex items-center justify-between gap-2 rounded-xl bg-canvas px-3 py-2">
                  <span>{TASK_LABELS[t]}</span>
                  <Badge tone={ok ? (modelInfo?.validated ? "success" : "warning") : "neutral"}>
                    {ok ? (modelInfo?.validated ? "Model ulangan" : "Model ulangan, tasdiqlanmagan") : "Mavjud emas"}
                  </Badge>
                </li>
              );
            })}
          </ul>
          {modelInfo?.evaluation && (
            <p className="mt-3 text-sm text-muted">
              Baholash: {modelInfo.evaluation.metric} = {Math.round(modelInfo.evaluation.value * 100)}% ({modelInfo.evaluation.testSet})
            </p>
          )}
        </Card>
      </div>
    </div>
  );
}
