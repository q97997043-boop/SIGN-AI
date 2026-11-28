"use client";
import type { HandLandmarker, HolisticLandmarker } from "@mediapipe/tasks-vision";
import type { HandFrame, Handedness, Point3 } from "@/lib/inference/types";

export type TrackerMode = "hands" | "holistic";

export const DEFAULT_HAND_MODEL_URL =
  "https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task";
export const DEFAULT_HOLISTIC_MODEL_URL =
  "https://storage.googleapis.com/mediapipe-models/holistic_landmarker/holistic_landmarker/float16/latest/holistic_landmarker.task";

export interface Tracker {
  mode: TrackerMode;
  detect(video: HTMLVideoElement, timestamp: number): HandFrame;
  close(): void;
}

const strip = (l: { x: number; y: number; z: number }[]): Point3[] => l.map(({ x, y, z }) => ({ x, y, z }));

async function fileset() {
  const { FilesetResolver } = await import("@mediapipe/tasks-vision");
  return FilesetResolver.forVisionTasks(process.env.NEXT_PUBLIC_MEDIAPIPE_WASM_URL || "/mediapipe/wasm");
}

async function withDelegate<T>(create: (d: "GPU" | "CPU") => Promise<T>): Promise<T> {
  try {
    return await create("GPU");
  } catch {
    return await create("CPU");
  }
}

async function createHands(): Promise<Tracker> {
  const { HandLandmarker } = await import("@mediapipe/tasks-vision");
  const fs = await fileset();
  const lm: HandLandmarker = await withDelegate((delegate) =>
    HandLandmarker.createFromOptions(fs, {
      baseOptions: { modelAssetPath: process.env.NEXT_PUBLIC_HAND_MODEL_URL || DEFAULT_HAND_MODEL_URL, delegate },
      runningMode: "VIDEO",
      numHands: 2,
      minHandDetectionConfidence: 0.6,
      minHandPresenceConfidence: 0.6,
      minTrackingConfidence: 0.5,
    }),
  );
  return {
    mode: "hands",
    detect(video, ts) {
      const r = lm.detectForVideo(video, ts);
      return {
        timestamp: ts,
        hands: r.landmarks.map((l, i) => {
          const c = r.handedness?.[i]?.[0];
          const n = c?.categoryName;
          const handedness: Handedness = n === "Left" || n === "Right" ? n : "Unknown";
          return { landmarks: strip(l), handedness, score: c?.score ?? 0 };
        }),
      };
    },
    close: () => lm.close(),
  };
}

async function createHolistic(): Promise<Tracker> {
  const { HolisticLandmarker } = await import("@mediapipe/tasks-vision");
  const fs = await fileset();
  const lm: HolisticLandmarker = await withDelegate((delegate) =>
    HolisticLandmarker.createFromOptions(fs, {
      baseOptions: { modelAssetPath: process.env.NEXT_PUBLIC_HOLISTIC_MODEL_URL || DEFAULT_HOLISTIC_MODEL_URL, delegate },
      runningMode: "VIDEO",
    }),
  );
  return {
    mode: "holistic",
    detect(video, ts) {
      const r = lm.detectForVideo(video, ts);
      const hands: HandFrame["hands"] = [];
      if (r.leftHandLandmarks?.[0]?.length) hands.push({ landmarks: strip(r.leftHandLandmarks[0]), handedness: "Left", score: 1 });
      if (r.rightHandLandmarks?.[0]?.length) hands.push({ landmarks: strip(r.rightHandLandmarks[0]), handedness: "Right", score: 1 });
      return {
        timestamp: ts,
        hands,
        pose: r.poseLandmarks?.[0] ? strip(r.poseLandmarks[0]) : undefined,
        face: r.faceLandmarks?.[0] ? strip(r.faceLandmarks[0]) : undefined,
      };
    },
    close: () => lm.close(),
  };
}

export function createTracker(mode: TrackerMode): Promise<Tracker> {
  return mode === "holistic" ? createHolistic() : createHands();
}
