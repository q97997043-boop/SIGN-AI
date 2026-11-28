import { expect, test } from "@playwright/test";
import { useFixtureData } from "./helpers";

test("dictionary shows draft entries with source/licence and no fake video", async ({ page }) => {
  await page.goto("/dictionary");
  await expect(page.getByText("Hozircha tasdiqlangan imo-ishora videosi yoʻq")).toBeVisible();
  await page.getByLabel("Qidirish").fill("rahmat");
  const card = page.getByRole("article").filter({ hasText: "Rahmat" });
  await expect(card).toHaveCount(1);
  await expect(card.getByText("Tasdiqlangan video yoʻq")).toBeVisible();
  await expect(card.getByText("Litsenziya:")).toBeVisible();
  await expect(page.locator("article video")).toHaveCount(0);
});

test("dictionary shows verified video with attribution when data is verified", async ({ page }) => {
  await useFixtureData(page);
  await page.goto("/dictionary?q=salom");
  const card = page.getByRole("article").filter({ hasText: "Salom" });
  await expect(card.locator("video")).toHaveCount(1);
  await expect(card.getByText("E2E test fixture")).toBeVisible();
});

test("learn: quiz refuses to run without verified content; works with it", async ({ page }) => {
  await page.goto("/learn");
  await page.getByRole("button", { name: "Mashq: viktorina" }).click();
  await expect(page.getByText("Viktorina hozircha mavjud emas")).toBeVisible();
  await page.getByRole("button", { name: /Daktil alifbosi/ }).click();
  await expect(page.getByText("Video yoʻq").first()).toBeVisible();

  await useFixtureData(page);
  await page.reload();
  await page.getByRole("button", { name: "Mashq: viktorina" }).click();
  await expect(page.getByText(/Savol 1 \/ 4/)).toBeVisible();
});

test("assistant labels non-AI output and shows verified-dictionary block separately", async ({ page }) => {
  await page.goto("/assistant");
  await page.getByLabel("Xabaringiz").fill("Ushbu hujjat mazkur tashkilot tomonidan tayyorlangan.");
  await page.getByRole("button", { name: "Yuborish" }).click();
  await expect(page.getByText("Qoida asosida (AI emas)")).toBeVisible();
  await expect(page.getByTestId("dictionary-suggestions")).toContainText("Tasdiqlangan lugʻatdan (AI emas)");
});

test("admin without Supabase shows setup guide and read-only statistics", async ({ page }) => {
  await page.goto("/admin");
  await expect(page.getByText("Admin panel uchun Supabase sozlanmagan")).toBeVisible();
  await expect(page.getByTestId("admin-stats")).toContainText("Jami yozuvlar");
});

test("settings persist across reloads (large text, playback speed)", async ({ page }) => {
  await page.goto("/settings");
  await page.getByText("Juda katta").click();
  await page.getByRole("radio", { name: "0.75×" }).check({ force: true });
  await page.reload();
  await expect(page.locator("html")).toHaveAttribute("data-text-size", "xlarge");
  await expect(page.getByRole("radio", { name: "0.75×" })).toBeChecked();
});

test("transcribe API reports configuration without exposing secrets", async ({ request }) => {
  const r = await request.get("/api/transcribe");
  const body = await r.json();
  expect(body).toEqual({ configured: true, language: "uz", maxBytes: 26214400 });
  expect(JSON.stringify(body)).not.toContain("test-key");
});
