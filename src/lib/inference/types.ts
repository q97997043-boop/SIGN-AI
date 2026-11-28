/**
 * Modular sign-classifier contract.
 *
 * Any recogniser (a trained TensorFlow.js model, an ONNX model, a remote
 * API…) implements `SignClassifier`. The UI only
 * talks to this interface, so swapping in a real trained Uzbek Sign
 * Language model requires no UI changes.
 */

/** One landmark in MediaPipe normalised image coordinates (0..1). */
export interface Point3 {
  x: number;
  y: number;
  z: number;
}

/** 21 MediaPipe hand landmarks for one detected hand. */
export type HandLandmarks = Point3[];

export type Handedness = "Left" | "Right" | "Unknown";

/** Everything the classifier gets for one video frame. */
export interface HandFrame {
  /** Timestamp in ms (performance.now()). */
  timestamp: number;
  hands: { landmarks: HandLandmarks; handedness: Handedness; score: number }[];
  /** 33 MediaPipe pose landmarks (holistic mode only). */
  pose?: Point3[];
  /** 478 face mesh landmarks (holistic mode only). */
  face?: Point3[];
}

/** The four recognition tasks are technically different and reported separately. */
export type RecognitionTask = "dactyl" | "isolated" | "continuous" | "sentence";

export const TASK_LABELS: Record<RecognitionTask, string> = {
  dactyl: "Daktil alifbosini tanish",
  isolated: "Alohida (izolyatsiyalangan) belgilarni tanish",
  continuous: "Uzluksiz imo-ishora oqimini tanish",
  sentence: "Toʻliq gap tarjimasi",
};

export interface SignPrediction {
  /** Stable id of the vocabulary entry (e.g. "demo.salom"). */
  labelId: string;
  /** Text shown and spoken to the user (Uzbek Latin). */
  text: string;
  /** 0..1 — for the demo classifier this is a heuristic, NOT a calibrated probability. */
  confidence: number;
}

export type ClassifierKind = "tfjs" | "custom";

export interface ClassifierInfo {
  id: string;
  kind: ClassifierKind;
  /** Human-readable name (Uzbek). */
  name: string;
  /**
   * True ONLY when the model was trained on a real, documented Uzbek Sign
   * Language dataset and validated with Deaf experts. The demo is false.
   */
  validated: boolean;
  vocabulary: VocabularyEntry[];
  /** How many consecutive frames the classifier wants (1 = static handshape). */
  sequenceLength: number;
  /** Which single task this model performs. */
  task: RecognitionTask;
  /** Feature layout expected by the model (see features.ts). */
  features: "hand-63" | "holistic-177";
  /** Measured accuracy on a held-out test set, if documented. */
  evaluation?: { metric: string; value: number; testSet: string };
}

export interface VocabularyEntry {
  labelId: string;
  text: string;
  /** Description of the hand shape / movement for the user. */
  description: string;
}

export interface SignClassifier {
  readonly info: ClassifierInfo;
  load(): Promise<void>;
  /**
   * Receives the most recent frames (length ≤ info.sequenceLength, newest last).
   * Returns null when nothing in the vocabulary matches.
   */
  predict(frames: HandFrame[]): Promise<SignPrediction | null> | SignPrediction | null;
  dispose(): void;
}
