export type PlayerStatus = "idle" | "loading" | "playing" | "paused" | "ended";

export interface PlayerState {
  index: number;
  status: PlayerStatus;
  /** Indices of clips that failed to load. */
  failed: number[];
  /** Bumped to force the current clip to restart. */
  nonce: number;
  /** Whether playback should continue automatically after a load. */
  autoplay: boolean;
}

export type PlayerAction =
  | { type: "PLAY" }
  | { type: "PAUSE" }
  | { type: "READY" }
  | { type: "WAITING" }
  | { type: "PLAYING" }
  | { type: "ENDED" }
  | { type: "NEXT" }
  | { type: "PREV" }
  | { type: "SEEK"; index: number }
  | { type: "REPLAY_CURRENT" }
  | { type: "REPLAY_ALL" }
  | { type: "ERROR"; index: number }
  | { type: "RESET" };

export const initialPlayerState: PlayerState = { index: 0, status: "idle", failed: [], nonce: 0, autoplay: false };

/** Pure playback state machine for a sequence of `count` clips. */
export function playerReducer(s: PlayerState, a: PlayerAction, count: number): PlayerState {
  if (count <= 0) return initialPlayerState;
  const clamp = (i: number) => Math.max(0, Math.min(count - 1, i));
  const nextPlayable = (from: number, failed: number[]) => {
    for (let i = from; i < count; i++) if (!failed.includes(i)) return i;
    return -1;
  };
  switch (a.type) {
    case "RESET":
      return initialPlayerState;
    case "PLAY":
      if (s.status === "ended" || s.status === "idle") {
        const first = s.status === "ended" ? nextPlayable(0, s.failed) : nextPlayable(s.index, s.failed);
        if (first < 0) return { ...s, status: "ended" };
        return { ...s, index: first, status: "loading", autoplay: true, nonce: s.nonce + 1 };
      }
      return { ...s, status: "playing", autoplay: true };
    case "PAUSE":
      return s.status === "ended" ? s : { ...s, status: "paused", autoplay: false };
    case "WAITING":
      return s.autoplay ? { ...s, status: "loading" } : s;
    case "READY":
      return s.status === "loading" ? { ...s, status: s.autoplay ? "playing" : "paused" } : s;
    case "PLAYING":
      return { ...s, status: "playing", autoplay: true };
    case "ENDED": {
      const n = nextPlayable(s.index + 1, s.failed);
      return n < 0 ? { ...s, status: "ended", autoplay: false } : { ...s, index: n, status: "loading", autoplay: true };
    }
    case "NEXT": {
      const n = nextPlayable(s.index + 1, s.failed);
      return n < 0 ? s : { ...s, index: n, status: "loading", autoplay: true, nonce: s.nonce + 1 };
    }
    case "PREV":
      return { ...s, index: clamp(s.index - 1), status: "loading", autoplay: true, nonce: s.nonce + 1 };
    case "SEEK":
      return { ...s, index: clamp(a.index), status: "loading", autoplay: true, nonce: s.nonce + 1 };
    case "REPLAY_CURRENT":
      return { ...s, status: "loading", autoplay: true, nonce: s.nonce + 1 };
    case "REPLAY_ALL": {
      const first = nextPlayable(0, s.failed);
      return first < 0 ? s : { ...s, index: first, status: "loading", autoplay: true, nonce: s.nonce + 1 };
    }
    case "ERROR": {
      const failed = s.failed.includes(a.index) ? s.failed : [...s.failed, a.index];
      if (a.index !== s.index) return { ...s, failed };
      const n = nextPlayable(s.index + 1, failed);
      return n < 0 ? { ...s, failed, status: "ended", autoplay: false } : { ...s, failed, index: n, status: "loading", nonce: s.nonce + 1 };
    }
  }
}
