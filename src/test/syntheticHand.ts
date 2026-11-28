import type { HandFrame, HandLandmarks, Point3 } from "@/lib/inference/types";

/** Builds plausible 21-point hands for tests (image coords, palm facing camera, fingers up). */
type Finger = "index" | "middle" | "ring" | "pinky";
type Thumb = "out" | "in" | "up";

const MCP: Record<Finger, [number, number]> = {
  index: [0.45, 0.6],
  middle: [0.5, 0.58],
  ring: [0.55, 0.6],
  pinky: [0.6, 0.63],
};

const p = (x: number, y: number): Point3 => ({ x, y, z: 0 });

export function makeHand(extended: Finger[], thumb: Thumb): HandLandmarks {
  const lm: Point3[] = [p(0.5, 0.8)];
  const thumbs: Record<Thumb, [number, number][]> = {
    out: [[0.46, 0.77], [0.42, 0.74], [0.37, 0.7], [0.32, 0.66]],
    in: [[0.46, 0.77], [0.43, 0.74], [0.45, 0.68], [0.5, 0.66]],
    up: [[0.46, 0.77], [0.42, 0.72], [0.38, 0.62], [0.34, 0.5]],
  };
  for (const [x, y] of thumbs[thumb]) lm.push(p(x, y));
  for (const f of ["index", "middle", "ring", "pinky"] as Finger[]) {
    const [x, y] = MCP[f];
    lm.push(p(x, y));
    if (extended.includes(f)) lm.push(p(x, y - 0.06), p(x, y - 0.1), p(x, y - 0.14));
    else lm.push(p(x, y - 0.04), p(x, y - 0.01), p(x, y + 0.02));
  }
  return lm;
}

export function frame(lm: HandLandmarks | null, score = 0.95, t = 0): HandFrame {
  return { timestamp: t, hands: lm ? [{ landmarks: lm, handedness: "Right", score }] : [] };
}
