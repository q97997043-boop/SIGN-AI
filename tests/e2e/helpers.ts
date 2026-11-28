import { readFileSync } from "node:fs";
import { join } from "node:path";
import type { Page } from "@playwright/test";

const fx = (f: string) => readFileSync(join(__dirname, "..", "fixtures", f));

/** TEST-ONLY verified dictionary. Glosses are placeholders, not real UzSL. */
export const FIXTURE_DICTIONARY = {
  entries: [
    ["salom", "Salom", ["assalomu alaykum"], "/test-clips/a.mp4"],
    ["ism", "Ism", ["ismingiz"], "/test-clips/b.mp4"],
    ["nima", "Nima", [], "/test-clips/c.mp4"],
    ["buzuq", "Buzuq", [], "/test-clips/missing.mp4"],
  ].map(([id, phrase, aliases, url]) => ({
    id,
    phrase,
    aliases,
    gloss: `TEST_${String(id).toUpperCase()}`,
    meaning: "test",
    category: "asosiy",
    kind: "word",
    video: { url },
    sourceId: "signai-worklist",
    license: { name: "Test fixture", allowsRedistribution: true, allowsTraining: false },
    attribution: "E2E test fixture",
    status: "verified",
    verifiedBy: "Test",
    verifiedAt: "2026-01-01",
    dateAdded: "2026-01-01",
    variants: [],
  })),
};

export const FIXTURE_PHRASES = {
  templates: [
    { id: "t-ism", patterns: ["ismingiz nima"], glossSequence: ["nima", "ism"], status: "verified", verifiedBy: "Test", verifiedAt: "2026-01-01" },
  ],
};

export async function useFixtureData(page: Page) {
  await page.route("**/data/dictionary.json", (r) => r.fulfill({ json: FIXTURE_DICTIONARY }));
  await page.route("**/data/phrases.json", (r) => r.fulfill({ json: FIXTURE_PHRASES }));
  await page.route("**/test-clips/missing.mp4", (r) => r.fulfill({ status: 404, body: "" }));
  for (const c of ["a", "b", "c"]) {
    await page.route(`**/test-clips/${c}.mp4`, (r) =>
      r.fulfill({ status: 200, contentType: "video/mp4", body: fx(`test-clip-${c}.mp4`) }),
    );
  }
}

/**
 * True when nothing sticks out past the viewport. Checks element boxes, not just
 * scrollWidth, because `overflow-x: hidden` would otherwise hide clipped content.
 */
export async function noHorizontalOverflow(page: Page) {
  return page.evaluate(() => {
    const w = window.innerWidth;
    if (document.documentElement.scrollWidth > w + 1) return false;
    return ![...document.querySelectorAll("body *")].some((el) => {
      const r = el.getBoundingClientRect();
      return r.width > 0 && r.right > w + 1 && getComputedStyle(el).position !== "fixed" &&
        !el.closest(".sr-only, .sr-only-focusable, [aria-hidden='true'], video, canvas");
    });
  });
}
