import { holisticFeatures, isValidHand, normalizeLandmarks } from "./features";
import type { ClassifierInfo, HandFrame, RecognitionTask, SignClassifier, SignPrediction } from "./types";

/**
 * Adapter for a REAL trained TensorFlow.js model (not bundled — none exists yet).
 *
 * Expected folder at `baseUrl`:
 *   model.json (+ weight shards)  — tf.loadLayersModel or tf.loadGraphModel format
 *   labels.json                   — see LabelsFile below
 *
 * Input tensor: [1, sequenceLength, 63] (or [1, 63] when sequenceLength = 1),
 * built from `normalizeLandmarks` of the first detected hand.
 * Output: [1, labels.length] class scores (softmax applied if `applySoftmax`).
 */
export interface LabelsFile {
  format: "layers" | "graph";
  sequenceLength: number;
  mirrorLeftHand?: boolean;
  applySoftmax?: boolean;
  /** Must be true only for models trained on a documented USL dataset and validated by Deaf experts. */
  validated: boolean;
  task: RecognitionTask;
  features?: "hand-63" | "holistic-177";
  datasetName?: string;
  evaluation?: { metric: string; value: number; testSet: string };
  labels: { labelId: string; text: string; description?: string }[];
}

type TF = typeof import("@tensorflow/tfjs");
type Model = { predict: (x: unknown) => unknown; dispose: () => void };

export function parseLabelsFile(raw: unknown): LabelsFile {
  const r = raw as Partial<LabelsFile> | null;
  if (!r || (r.format !== "layers" && r.format !== "graph")) throw new Error("labels.json: format 'layers' yoki 'graph' boʻlishi kerak");
  if (!Number.isInteger(r.sequenceLength) || (r.sequenceLength ?? 0) < 1) throw new Error("labels.json: sequenceLength ≥ 1 butun son boʻlishi kerak");
  if (!Array.isArray(r.labels) || r.labels.length === 0) throw new Error("labels.json: labels boʻsh");
  for (const l of r.labels) if (!l?.labelId || !l?.text) throw new Error("labels.json: har bir label uchun labelId va text kerak");
  if (!["dactyl", "isolated", "continuous", "sentence"].includes(r.task as string)) throw new Error("labels.json: task — dactyl | isolated | continuous | sentence");
  const features = r.features ?? "hand-63";
  if (features !== "hand-63" && features !== "holistic-177") throw new Error("labels.json: features — hand-63 | holistic-177");
  return { ...r, features, validated: r.validated === true } as LabelsFile;
}

export class TfjsSignClassifier implements SignClassifier {
  private tf: TF | null = null;
  private model: Model | null = null;
  private labels: LabelsFile | null = null;
  info: ClassifierInfo;

  constructor(private baseUrl: string) {
    this.info = {
      id: `tfjs:${baseUrl}`,
      kind: "tfjs",
      name: "TensorFlow.js modeli",
      validated: false,
      vocabulary: [],
      sequenceLength: 1,
      task: "isolated",
      features: "hand-63",
    };
  }

  async load(): Promise<void> {
    const base = this.baseUrl.replace(/\/$/, "");
    const res = await fetch(`${base}/labels.json`);
    if (!res.ok) throw new Error(`labels.json yuklanmadi (HTTP ${res.status})`);
    this.labels = parseLabelsFile(await res.json());
    this.tf = await import("@tensorflow/tfjs");
    await this.tf.ready();
    this.model = (this.labels.format === "layers"
      ? await this.tf.loadLayersModel(`${base}/model.json`)
      : await this.tf.loadGraphModel(`${base}/model.json`)) as unknown as Model;
    this.info = {
      ...this.info,
      name: this.labels.datasetName ? `TF.js modeli (${this.labels.datasetName})` : this.info.name,
      validated: this.labels.validated,
      sequenceLength: this.labels.sequenceLength,
      task: this.labels.task,
      features: this.labels.features ?? "hand-63",
      evaluation: this.labels.evaluation,
      vocabulary: this.labels.labels.map((l) => ({ labelId: l.labelId, text: l.text, description: l.description ?? "" })),
    };
  }

  predict(frames: HandFrame[]): SignPrediction | null {
    const { tf, model, labels } = this;
    if (!tf || !model || !labels) return null;
    const T = labels.sequenceLength;
    const seq = frames.slice(-T);
    if (seq.length < T) return null;
    const rows: number[][] = [];
    for (const f of seq) {
      if (labels.features === "holistic-177") {
        if (!f.hands.length) return null;
        rows.push(holisticFeatures(f));
        continue;
      }
      const h = f.hands[0];
      if (!h || !isValidHand(h.landmarks)) return null;
      rows.push(normalizeLandmarks(h.landmarks, Boolean(labels.mirrorLeftHand) && h.handedness === "Left"));
    }
    const scores = tf.tidy(() => {
      const input = T === 1 ? tf.tensor2d(rows) : tf.tensor3d([rows]);
      let out = model.predict(input) as import("@tensorflow/tfjs").Tensor;
      if (labels.applySoftmax) out = tf.softmax(out);
      return out.dataSync().slice();
    });
    let best = 0;
    for (let i = 1; i < scores.length; i++) if ((scores[i] ?? 0) > (scores[best] ?? 0)) best = i;
    const l = labels.labels[best];
    if (!l) return null;
    return { labelId: l.labelId, text: l.text, confidence: scores[best] ?? 0 };
  }

  dispose(): void {
    this.model?.dispose();
    this.model = null;
  }
}
