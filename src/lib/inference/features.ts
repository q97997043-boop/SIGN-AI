import type { HandLandmarks, Point3 } from "./types";

/** MediaPipe hand landmark indices. */
export const LM = {
  WRIST: 0,
  THUMB_CMC: 1, THUMB_MCP: 2, THUMB_IP: 3, THUMB_TIP: 4,
  INDEX_MCP: 5, INDEX_PIP: 6, INDEX_DIP: 7, INDEX_TIP: 8,
  MIDDLE_MCP: 9, MIDDLE_PIP: 10, MIDDLE_DIP: 11, MIDDLE_TIP: 12,
  RING_MCP: 13, RING_PIP: 14, RING_DIP: 15, RING_TIP: 16,
  PINKY_MCP: 17, PINKY_PIP: 18, PINKY_DIP: 19, PINKY_TIP: 20,
} as const;

export const LANDMARK_COUNT = 21;

export function dist(a: Point3, b: Point3): number {
  return Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
}

function at(lm: HandLandmarks, i: number): Point3 {
  const p = lm[i];
  if (!p) throw new Error(`Landmark ${i} mavjud emas`);
  return p;
}

export function isValidHand(lm: HandLandmarks | undefined | null): lm is HandLandmarks {
  return (
    Array.isArray(lm) &&
    lm.length === LANDMARK_COUNT &&
    lm.every((p) => p && Number.isFinite(p.x) && Number.isFinite(p.y) && Number.isFinite(p.z))
  );
}

/** Palm size: wrist → middle-finger MCP. Used to make features scale-invariant. */
export function palmSize(lm: HandLandmarks): number {
  return dist(at(lm, LM.WRIST), at(lm, LM.MIDDLE_MCP)) || 1e-6;
}

export interface FingerState {
  thumb: boolean;
  index: boolean;
  middle: boolean;
  ring: boolean;
  pinky: boolean;
}

/**
 * Rotation-tolerant finger extension test: a finger is extended when its tip
 * is clearly farther from the wrist than its PIP joint.
 */
export function fingerStates(lm: HandLandmarks): FingerState {
  const wrist = at(lm, LM.WRIST);
  const ext = (pip: number, tip: number) => dist(at(lm, tip), wrist) > dist(at(lm, pip), wrist) * 1.15;
  const palm = palmSize(lm);
  const thumbTip = at(lm, LM.THUMB_TIP);
  const pinkyMcp = at(lm, LM.PINKY_MCP);
  // Thumb: tip well away from the index knuckle AND moving away from the pinky side.
  const thumb =
    dist(thumbTip, at(lm, LM.INDEX_MCP)) / palm > 0.55 &&
    dist(thumbTip, pinkyMcp) > dist(at(lm, LM.THUMB_IP), pinkyMcp);
  return {
    thumb,
    index: ext(LM.INDEX_PIP, LM.INDEX_TIP),
    middle: ext(LM.MIDDLE_PIP, LM.MIDDLE_TIP),
    ring: ext(LM.RING_PIP, LM.RING_TIP),
    pinky: ext(LM.PINKY_PIP, LM.PINKY_TIP),
  };
}

export function extendedCount(s: FingerState): number {
  return [s.thumb, s.index, s.middle, s.ring, s.pinky].filter(Boolean).length;
}

/**
 * Normalised feature vector (63 floats): wrist-relative, divided by palm size.
 * This is the input format expected by the TF.js adapter (see ARCHITECTURE.md).
 * When `mirror` is true, x is flipped so left and right hands share one space.
 */
export function normalizeLandmarks(lm: HandLandmarks, mirror = false): number[] {
  const wrist = at(lm, LM.WRIST);
  const s = palmSize(lm);
  const out: number[] = [];
  for (const p of lm) {
    const x = (p.x - wrist.x) / s;
    out.push(mirror ? -x : x, (p.y - wrist.y) / s, (p.z - wrist.z) / s);
  }
  return out;
}

/** Upper-body pose landmarks used for sign features (nose, eyes, ears, mouth, shoulders, elbows, wrists). */
export const POSE_UPPER_BODY = Array.from({ length: 17 }, (_, i) => i);

/**
 * Holistic feature vector (177 floats): left hand 63 + right hand 63 + upper-body pose 51.
 * Hands are normalised by `normalizeLandmarks`; pose is shoulder-centred and scaled
 * by shoulder width. Missing parts are zero-filled. Train models on exactly this layout.
 */
export function holisticFeatures(frame: {
  hands: { landmarks: HandLandmarks; handedness: string }[];
  pose?: Point3[];
}): number[] {
  const zeros = (n: number) => Array<number>(n).fill(0);
  const handFor = (side: string) => {
    const h = frame.hands.find((x) => x.handedness === side);
    return h && isValidHand(h.landmarks) ? normalizeLandmarks(h.landmarks) : zeros(63);
  };
  let pose = zeros(51);
  const p = frame.pose;
  if (p && p.length >= 17 && p[11] && p[12]) {
    const cx = (p[11].x + p[12].x) / 2;
    const cy = (p[11].y + p[12].y) / 2;
    const cz = (p[11].z + p[12].z) / 2;
    const w = dist(p[11], p[12]) || 1e-6;
    pose = POSE_UPPER_BODY.flatMap((i) => {
      const q = p[i]!;
      return [(q.x - cx) / w, (q.y - cy) / w, (q.z - cz) / w];
    });
  }
  return [...handFor("Left"), ...handFor("Right"), ...pose];
}
