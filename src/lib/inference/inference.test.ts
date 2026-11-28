import { describe, expect, it } from "vitest";
import { frame, makeHand } from "@/test/syntheticHand";
import { extendedCount, fingerStates, holisticFeatures, isValidHand, normalizeLandmarks } from "./features";
import { createClassifier } from "./registry";
import { PredictionSmoother } from "./smoothing";
import { parseLabelsFile } from "./tfjsClassifier";

describe("features", () => {
  it("detects finger extension on synthetic hands", () => {
    expect(extendedCount(fingerStates(makeHand(["index", "middle", "ring", "pinky"], "out")))).toBe(5);
    expect(extendedCount(fingerStates(makeHand([], "in")))).toBe(0);
  });
  it("normalises to 63 wrist-relative, scale-invariant values", () => {
    const a = normalizeLandmarks(makeHand(["index"], "in"));
    expect(a).toHaveLength(63);
    expect(a.slice(0, 3)).toEqual([0, 0, 0]);
    const big = makeHand(["index"], "in").map((q) => ({ x: q.x * 2, y: q.y * 2, z: 0 }));
    normalizeLandmarks(big).forEach((v, i) => expect(v).toBeCloseTo(a[i]!, 6));
  });
  it("builds 177-float holistic vectors with zero-filled missing parts", () => {
    const f = frame(makeHand(["index"], "in"));
    const v = holisticFeatures(f);
    expect(v).toHaveLength(177);
    expect(v.slice(0, 63).every((x) => x === 0)).toBe(true); // no left hand
    expect(v.slice(63, 126).some((x) => x !== 0)).toBe(true); // right hand present
    expect(v.slice(126).every((x) => x === 0)).toBe(true); // no pose
  });
  it("rejects malformed landmark arrays", () => {
    expect(isValidHand([])).toBe(false);
    expect(isValidHand(Array(21).fill({ x: NaN, y: 0, z: 0 }))).toBe(false);
  });
});

describe("classifier registry", () => {
  it("returns NO classifier when no trained model is configured", () => {
    expect(createClassifier("")).toBeNull();
    expect(createClassifier(undefined)).toBeNull();
  });
  it("returns an unvalidated TF.js adapter when a model URL is set", () => {
    const c = createClassifier("/models/usl")!;
    expect(c.info.kind).toBe("tfjs");
    expect(c.info.validated).toBe(false);
  });
});

describe("PredictionSmoother", () => {
  const P = (labelId: string, confidence = 0.9) => ({ labelId, text: labelId, confidence });
  it("commits once a label is stable and does not repeat while held", () => {
    const s = new PredictionSmoother({ windowSize: 4, minAgreement: 0.75, minConfidence: 0.5 });
    expect([1, 2, 3].map(() => s.push(P("a")))).toEqual([null, null, null]);
    expect(s.push(P("a"))?.labelId).toBe("a");
    expect(s.push(P("a"))).toBeNull();
  });
  it("ignores unstable or low-confidence input", () => {
    const s = new PredictionSmoother({ windowSize: 4, minAgreement: 0.75, minConfidence: 0.8 });
    ["a", "b", "a", "b", "a", "b"].forEach((l) => expect(s.push(P(l))).toBeNull());
    const t = new PredictionSmoother({ windowSize: 3, minAgreement: 0.6, minConfidence: 0.8 });
    [1, 2, 3].forEach(() => expect(t.push(P("a", 0.5))).toBeNull());
  });
});

describe("labels.json validation", () => {
  const ok = { format: "layers", sequenceLength: 32, task: "isolated", labels: [{ labelId: "x", text: "X" }] };
  it("accepts a valid file; validated defaults to false; features default to hand-63", () => {
    const l = parseLabelsFile(ok);
    expect(l.validated).toBe(false);
    expect(l.features).toBe("hand-63");
  });
  it.each([
    [{ ...ok, format: "onnx" }],
    [{ ...ok, sequenceLength: 0 }],
    [{ ...ok, task: "translate-everything" }],
    [{ ...ok, features: "pixels" }],
    [{ ...ok, labels: [{ labelId: "x" }] }],
  ])("rejects %j", (bad) => {
    expect(() => parseLabelsFile(bad)).toThrow();
  });
});
