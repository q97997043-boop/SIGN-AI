import { describe, expect, it } from "vitest";
import { draftEntry, verifiedEntry } from "@/test/fixtures";
import { buildQuiz, MIN_QUIZ_ENTRIES } from "./quiz";

const four = ["a", "b", "c", "d"].map((x) => verifiedEntry(x, x.toUpperCase()));

describe("buildQuiz", () => {
  it("refuses to build a quiz without enough verified content", () => {
    expect(buildQuiz([...four.slice(0, MIN_QUIZ_ENTRIES - 1), draftEntry("z", "Z")], 5, 1)).toBeNull();
    expect(buildQuiz([], 5, 1)).toBeNull();
  });
  it("builds questions with 4 distinct options including the answer", () => {
    const q = buildQuiz([...four, draftEntry("z", "Z")], 3, 42)!;
    expect(q).toHaveLength(3);
    for (const x of q) {
      expect(new Set(x.options).size).toBe(4);
      expect(x.options).toContain(x.answer);
      expect(x.options).not.toContain("Z");
    }
  });
  it("is deterministic for a seed", () => {
    expect(buildQuiz(four, 4, 7)).toEqual(buildQuiz(four, 4, 7));
  });
});
