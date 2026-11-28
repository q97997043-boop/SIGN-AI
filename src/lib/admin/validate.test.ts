import { describe, expect, it } from "vitest";
import { draftEntry, template, verifiedEntry } from "@/test/fixtures";
import { canEdit, canPublish, computeStats, parseLines, slugify, validateEntry, validateTemplate } from "./validate";

describe("admin validation", () => {
  it("only admins can publish; editors can edit", () => {
    expect(canPublish("admin")).toBe(true);
    expect(canPublish("editor")).toBe(false);
    expect(canEdit("editor")).toBe(true);
    expect(canEdit("contributor")).toBe(false);
  });
  it("slugifies Uzbek text and parses lists", () => {
    expect(slugify("Oʻzbekiston Respublikasi!")).toBe("ozbekiston-respublikasi");
    expect(parseLines("a, b\n c\n\n")).toEqual(["a", "b", "c"]);
  });
  it("accepts a complete verified entry for admins, rejects for editors", () => {
    expect(validateEntry(verifiedEntry("salom", "Salom"), "admin")).toEqual([]);
    expect(validateEntry(verifiedEntry("salom", "Salom"), "editor").join()).toMatch(/Faqat administrator/);
  });
  it("lists every missing requirement for publishing", () => {
    const errs = validateEntry(verifiedEntry("salom", "Salom", { video: undefined, verifiedBy: "" }), "admin");
    expect(errs).toEqual(expect.arrayContaining(["Video yoʻq", "Tasdiqlagan ekspert koʻrsatilmagan"]));
  });
  it("rejects bad ids and signer names without consent", () => {
    const errs = validateEntry(draftEntry("Bad ID", "x", { signer: { name: "Ali", consent: false } }), "editor");
    expect(errs.length).toBe(2);
  });
  it("validates phrase templates against the dictionary", () => {
    const entries = new Map([verifiedEntry("a", "A"), draftEntry("b", "B")].map((e) => [e.id, e]));
    expect(validateTemplate(template("t", ["x"], ["a"]), entries, "admin")).toEqual([]);
    expect(validateTemplate(template("t", ["x"], ["a", "b"]), entries, "admin").join()).toMatch(/tasdiqlangan boʻlishi kerak/);
    expect(validateTemplate(template("t", [], ["zz"], { status: "draft" }), entries, "editor")).toHaveLength(2);
  });
  it("computes dataset statistics", () => {
    const s = computeStats([verifiedEntry("a", "A"), draftEntry("b", "B")], [template("t", ["x"], ["a"])]);
    expect(s).toMatchObject({ total: 2, verifiedWithVideo: 1, templatesVerified: 1, byStatus: { verified: 1, draft: 1 } });
  });
});
