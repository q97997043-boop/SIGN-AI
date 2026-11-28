"use client";
import { useCallback, useEffect, useReducer, useRef } from "react";
import { AlertIcon, ExpandIcon, NextIcon, PauseIcon, PlayIcon, PrevIcon, ReplayIcon } from "@/components/icons";
import { Badge, cx, Spinner } from "@/components/ui";
import { useSettings } from "@/lib/hooks/useStores";
import { updateSettings } from "@/lib/storage/stores";
import type { PlaybackRate } from "@/lib/storage/settings";
import { initialPlayerState, playerReducer, type PlayerAction, type PlayerState } from "./playerState";

export interface PlayItem {
  key: string;
  src: string;
  poster?: string;
  /** Uzbek caption. */
  label: string;
  gloss: string | null;
  /** Index of the timeline segment this clip belongs to. */
  segment: number;
  attribution: string;
}

export interface Segment {
  title: string;
  kindLabel: string;
}

const RATES: PlaybackRate[] = [0.5, 0.75, 1];

/** video.play() returns undefined in some older browsers. */
function safePlay(v: HTMLVideoElement, onFail: () => void) {
  try {
    const p = v.play() as Promise<void> | undefined;
    p?.catch?.(onFail);
  } catch {
    onFail();
  }
}

export function SignPlayer({ items, segments, caption }: { items: PlayItem[]; segments: Segment[]; caption?: string }) {
  const settings = useSettings();
  const rate = settings.playbackRate;
  const [s, dispatch] = useReducer((st: PlayerState, a: PlayerAction) => playerReducer(st, a, items.length), initialPlayerState);
  const videoRef = useRef<HTMLVideoElement>(null);
  const boxRef = useRef<HTMLDivElement>(null);
  const current = items[s.index];
  const next = items.slice(s.index + 1).find((_, i) => !s.failed.includes(s.index + 1 + i));
  const itemsKey = items.map((i) => i.key).join("|");

  useEffect(() => {
    dispatch({ type: "RESET" });
  }, [itemsKey]);

  // Load / restart the current clip.
  useEffect(() => {
    const v = videoRef.current;
    if (!v || !current) return;
    if (v.getAttribute("src") !== current.src) v.src = current.src;
    v.currentTime = 0;
    v.playbackRate = rate;
    if (s.autoplay) safePlay(v, () => dispatch({ type: "PAUSE" }));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [s.index, s.nonce, current?.src]);

  useEffect(() => {
    if (videoRef.current) videoRef.current.playbackRate = rate;
  }, [rate]);

  const toggle = useCallback(() => {
    const v = videoRef.current;
    if (!v) return;
    if (s.status === "playing" || s.status === "loading") {
      v.pause();
      dispatch({ type: "PAUSE" });
    } else if (s.status === "ended" || s.status === "idle") {
      dispatch({ type: "PLAY" });
    } else {
      dispatch({ type: "PLAY" });
      safePlay(v, () => dispatch({ type: "PAUSE" }));
    }
  }, [s.status]);

  const fullscreen = () => {
    const box = boxRef.current as (HTMLDivElement & { webkitRequestFullscreen?: () => void }) | null;
    const v = videoRef.current as (HTMLVideoElement & { webkitEnterFullscreen?: () => void }) | null;
    if (document.fullscreenElement) return void document.exitFullscreen();
    if (box?.requestFullscreen) box.requestFullscreen().catch(() => v?.webkitEnterFullscreen?.());
    else if (box?.webkitRequestFullscreen) box.webkitRequestFullscreen();
    else v?.webkitEnterFullscreen?.();
  };

  if (!items.length) return null;
  const playing = s.status === "playing" || s.status === "loading";
  const btn = "grid h-12 w-12 place-items-center rounded-xl bg-white/10 text-white hover:bg-white/20 disabled:opacity-40";

  return (
    <section aria-label="Imo-ishora video pleyeri" className="overflow-hidden rounded-[var(--radius-card)] border border-line bg-surface">
      <div ref={boxRef} className="relative bg-navy-deep">
        <video
          ref={videoRef}
          data-testid="sign-video"
          playsInline
          muted
          preload="auto"
          poster={current?.poster}
          aria-label={current ? `Imo-ishora: ${current.label}` : "Imo-ishora videosi"}
          onWaiting={() => dispatch({ type: "WAITING" })}
          onCanPlay={() => dispatch({ type: "READY" })}
          onPlaying={() => dispatch({ type: "PLAYING" })}
          onEnded={() => dispatch({ type: "ENDED" })}
          onError={() => dispatch({ type: "ERROR", index: s.index })}
          className="mx-auto aspect-video max-h-[60dvh] w-full bg-navy-deep object-contain"
        />
        {next && <video aria-hidden="true" tabIndex={-1} src={next.src} preload="auto" muted className="hidden" />}
        {s.status === "loading" && (
          <div className="absolute inset-0 grid place-items-center bg-navy-deep/40 text-white">
            <Spinner label="Video yuklanmoqda…" />
          </div>
        )}
        {current && (
          <div className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 to-transparent px-4 pt-8 pb-3 text-center text-white">
            <p className="text-2xl font-extrabold" data-testid="player-caption">{current.label}</p>
            {current.gloss && <p className="text-sm font-semibold tracking-wider text-brand-200">{current.gloss}</p>}
          </div>
        )}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 bg-navy px-3 py-3">
        <div className="flex items-center gap-2">
          <button type="button" className={btn} onClick={() => dispatch({ type: "PREV" })} disabled={s.index === 0}>
            <PrevIcon /> <span className="sr-only">Oldingi belgi</span>
          </button>
          <button
            type="button"
            onClick={toggle}
            className="grid h-14 w-14 place-items-center rounded-full bg-white text-navy"
            aria-label={playing ? "Pauza" : s.status === "ended" ? "Qaytadan ijro etish" : "Ijro etish"}
            data-testid="player-toggle"
          >
            {playing ? <PauseIcon size={26} /> : <PlayIcon size={26} />}
          </button>
          <button type="button" className={btn} onClick={() => dispatch({ type: "NEXT" })} disabled={!next}>
            <NextIcon /> <span className="sr-only">Keyingi belgi</span>
          </button>
          <button type="button" className={btn} onClick={() => dispatch({ type: "REPLAY_CURRENT" })}>
            <ReplayIcon /> <span className="sr-only">Joriy belgini takrorlash</span>
          </button>
        </div>
        <div className="flex items-center gap-2">
          <div role="group" aria-label="Ijro tezligi" className="flex rounded-xl bg-white/10 p-1">
            {RATES.map((r) => (
              <button
                key={r}
                type="button"
                aria-pressed={rate === r}
                onClick={() => updateSettings({ playbackRate: r })}
                className={cx("min-h-10 rounded-lg px-2.5 text-sm font-bold", rate === r ? "bg-white text-navy" : "text-white")}
              >
                {r}×
              </button>
            ))}
          </div>
          <button type="button" className={btn} onClick={fullscreen}>
            <ExpandIcon /> <span className="sr-only">Toʻliq ekran</span>
          </button>
        </div>
      </div>

      <div className="space-y-3 p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p role="status" className="font-semibold" data-testid="player-status">
            {s.status === "ended"
              ? "Tugadi"
              : `Belgi ${s.index + 1} / ${items.length}${s.status === "paused" ? " · pauza" : ""}`}
          </p>
          <button
            type="button"
            onClick={() => dispatch({ type: "REPLAY_ALL" })}
            className="inline-flex min-h-11 items-center gap-2 rounded-xl border-2 border-brand-200 px-3 font-semibold text-brand-700 hover:bg-brand-50"
          >
            <ReplayIcon size={18} /> Butun gapni takrorlash
          </button>
        </div>
        {caption && <p className="rounded-xl bg-canvas p-3 text-lg">{caption}</p>}
        <ol aria-label="Tarjima vaqt chizigʻi" className="flex flex-wrap gap-2" data-testid="player-timeline">
          {items.map((it, i) => {
            const failed = s.failed.includes(i);
            const seg = segments[it.segment];
            return (
              <li key={it.key}>
                <button
                  type="button"
                  onClick={() => dispatch({ type: "SEEK", index: i })}
                  aria-current={i === s.index ? "step" : undefined}
                  disabled={failed}
                  title={seg ? `${seg.kindLabel}: ${seg.title}` : undefined}
                  className={cx(
                    "min-h-11 rounded-xl border-2 px-3 text-left text-sm font-bold",
                    i === s.index ? "border-brand-600 bg-brand-600 text-white" : "border-line bg-surface",
                    failed && "border-danger/40 bg-danger-bg text-danger line-through",
                  )}
                >
                  {failed && <AlertIcon size={14} className="mr-1 inline" />}
                  {it.label}
                  {failed && <span className="sr-only"> — video yuklanmadi</span>}
                </button>
              </li>
            );
          })}
        </ol>
        {s.failed.length > 0 && (
          <p role="alert" className="text-sm font-semibold text-danger">
            {s.failed.length} ta video yuklanmadi va oʻtkazib yuborildi.
          </p>
        )}
        {current?.attribution && (
          <p className="text-xs text-muted">
            Manba: {current.attribution} <Badge tone="success">Tasdiqlangan</Badge>
          </p>
        )}
      </div>
    </section>
  );
}
