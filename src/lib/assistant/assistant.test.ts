import { describe, expect, it } from "vitest";
import { composeMessage, localReply, simplifyText, splitSentences } from "./localRules";
import { MAX_INPUT_CHARS, validateRequest } from "./types";

describe("local (non-AI) rules", () => {
  it("splits sentences", () => {
    expect(splitSentences("Bir. Ikki! Uch?")).toEqual(["Bir.", "Ikki!", "Uch?"]);
  });
  it("replaces bureaucratic words and splits long sentences", () => {
    const out = simplifyText(
      "Ushbu hujjat mazkur tashkilot tomonidan amalga oshirish uchun tayyorlangan va barcha xodimlar tanishib chiqishi zarur, lekin muddati hali belgilanmagan.",
    );
    expect(out.length).toBeGreaterThan(1);
    expect(out.join(" ")).toMatch(/^Bu hujjat bu tashkilot tomonidan qilish/);
    expect(out.join(" ")).toContain("kerak");
  });
  it("composes a polite message", () => {
    const m = composeMessage("ertaga kelaman");
    expect(m).toContain("Ertaga kelaman.");
    expect(m.startsWith("Assalomu alaykum!")).toBe(true);
  });
  it("is honest about chat mode without AI", () => {
    expect(localReply("chat", "nima gap")).toMatch(/AI xizmati hozir ulanmagan/);
  });
});

describe("validateRequest", () => {
  it("accepts a well-formed request", () => {
    expect(validateRequest({ mode: "simplify", messages: [{ role: "user", content: "salom" }] })).toMatchObject({ mode: "simplify" });
  });
  it.each([
    [null],
    [{ mode: "x", messages: [{ role: "user", content: "a" }] }],
    [{ mode: "chat", messages: [] }],
    [{ mode: "chat", messages: [{ role: "system", content: "a" }] }],
    [{ mode: "chat", messages: [{ role: "user", content: "a".repeat(MAX_INPUT_CHARS + 1) }] }],
    [{ mode: "chat", messages: [{ role: "user", content: "a" }, { role: "assistant", content: "b" }] }],
  ])("rejects %j", (body) => {
    expect(typeof validateRequest(body)).toBe("string");
  });
});
