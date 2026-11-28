import type { SignPrediction } from "./types";

export interface SmootherOptions {
  /** Number of recent frames considered. */
  windowSize: number;
  /** Fraction of the window that must agree on one label (0..1). */
  minAgreement: number;
  /** Minimum average confidence of the agreeing frames (0..1). */
  minConfidence: number;
}

export const DEFAULT_SMOOTHER: SmootherOptions = { windowSize: 12, minAgreement: 0.75, minConfidence: 0.6 };

/**
 * Turns noisy per-frame predictions into discrete "committed" words.
 * A label is committed once it is stable across the window; the same label
 * is not committed again until the hand changes shape or disappears.
 */
export class PredictionSmoother {
  private buf: (SignPrediction | null)[] = [];
  private lastCommitted: string | null = null;
  constructor(private opts: SmootherOptions = DEFAULT_SMOOTHER) {}

  setOptions(opts: Partial<SmootherOptions>) {
    this.opts = { ...this.opts, ...opts };
  }

  reset() {
    this.buf = [];
    this.lastCommitted = null;
  }

  /** Current leading candidate (for live display), or null. */
  candidate(): { prediction: SignPrediction; agreement: number } | null {
    const counts = new Map<string, { n: number; conf: number; p: SignPrediction }>();
    for (const p of this.buf) {
      if (!p) continue;
      const c = counts.get(p.labelId) ?? { n: 0, conf: 0, p };
      c.n += 1;
      c.conf += p.confidence;
      c.p = p;
      counts.set(p.labelId, c);
    }
    let best: { n: number; conf: number; p: SignPrediction } | null = null;
    for (const c of counts.values()) if (!best || c.n > best.n) best = c;
    if (!best) return null;
    return {
      prediction: { ...best.p, confidence: best.conf / best.n },
      agreement: best.n / this.opts.windowSize,
    };
  }

  /** Push one frame's prediction. Returns a prediction when a word is committed. */
  push(p: SignPrediction | null): SignPrediction | null {
    this.buf.push(p);
    if (this.buf.length > this.opts.windowSize) this.buf.shift();

    // A run of empty frames re-arms the same label.
    const tail = this.buf.slice(-Math.ceil(this.opts.windowSize / 2));
    if (tail.length >= Math.ceil(this.opts.windowSize / 2) && tail.every((x) => x === null)) {
      this.lastCommitted = null;
    }
    if (this.buf.length < this.opts.windowSize) return null;

    const c = this.candidate();
    if (!c) return null;
    if (c.agreement < this.opts.minAgreement || c.prediction.confidence < this.opts.minConfidence) return null;
    if (c.prediction.labelId === this.lastCommitted) return null;
    this.lastCommitted = c.prediction.labelId;
    return c.prediction;
  }
}
