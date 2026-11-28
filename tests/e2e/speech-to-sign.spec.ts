import { expect, test } from "@playwright/test";
import { useFixtureData } from "./helpers";

test.describe("speech → sign", () => {
  test("with the shipped data every sentence is clearly 'not available'", async ({ page }) => {
    await page.goto("/speech-to-sign");
    await page.getByRole("tab", { name: "Yozish" }).click();
    await page.getByLabel("2. Matn (tahrirlash mumkin)").fill("assalomu aleykum ismingiz nima? sizga qanday yordam bera olaman");
    await page.getByTestId("translate-button").click();
    await expect(page.getByText("Tarjima mavjud emas", { exact: true }).first()).toBeVisible();
    await expect(page.getByTestId("plan-sentence")).toHaveCount(2);
    await expect(page.getByText("«assalomu aleykum» → «assalomu alaykum»")).toBeVisible();
    await expect(page.getByTestId("sign-video")).toHaveCount(0);
    await expect(page.getByLabel("4. Imo-ishora ketma-ketligi: mavjud emas")).toBeVisible();
  });

  test("plays verified clips in expert gloss order, with speed, replay and failure handling", async ({ page }) => {
    await useFixtureData(page);
    await page.goto("/speech-to-sign");
    await page.getByRole("tab", { name: "Yozish" }).click();
    await page.getByLabel("2. Matn (tahrirlash mumkin)").fill("Assalomu alaykum. Ismingiz nima? Buzuq");
    await page.getByTestId("translate-button").click();

    const timeline = page.getByTestId("player-timeline");
    await expect(timeline.getByRole("button")).toHaveText(["Salom", "Nima", "Ism", "Buzuq"]);
    await expect(page.getByText("Tasdiqlangan ketma-ketlik · 2-daraja")).toBeVisible();

    await page.getByRole("button", { name: "0.5×" }).first().click();
    await expect(page.getByRole("button", { name: "0.5×" }).first()).toHaveAttribute("aria-pressed", "true");
    await page.getByRole("button", { name: "1×" }).first().click();

    await page.getByTestId("player-toggle").click();
    await expect(page.getByTestId("player-caption")).toHaveText("Salom");
    await expect(page.getByTestId("player-caption")).toHaveText("Nima", { timeout: 10_000 });
    await expect(page.getByTestId("player-status")).toHaveText("Tugadi", { timeout: 20_000 });
    await expect(page.getByText("1 ta video yuklanmadi va oʻtkazib yuborildi.")).toBeVisible();
    const rate = await page.getByTestId("sign-video").evaluate((v: HTMLVideoElement) => v.playbackRate);
    expect(rate).toBe(1);

    await page.getByRole("button", { name: "Butun gapni takrorlash" }).click();
    await expect(page.getByTestId("player-status")).toContainText("Belgi 1 / 4");
    await timeline.getByRole("button", { name: "Ism" }).click();
    await expect(page.getByTestId("player-caption")).toHaveText("Ism");
  });
});

test.describe("speech-to-text inputs", () => {
  test("falls back to typing when the browser has no speech recognition", async ({ page }) => {
    await page.addInitScript(() => {
      // @ts-expect-error test override
      delete window.webkitSpeechRecognition;
      // @ts-expect-error test override
      delete window.SpeechRecognition;
    });
    await page.goto("/speech-to-sign");
    await page.getByRole("tab", { name: "Mikrofon" }).click();
    await expect(page.getByText("Brauzer nutqni aniqlamaydi")).toBeVisible();
  });

  test("browser recognition: listening indicator, transcript, permission error (simulated engine)", async ({ page }) => {
    await page.addInitScript(() => {
      class FakeRec {
        lang = "";
        continuous = false;
        interimResults = false;
        maxAlternatives = 1;
        onresult: ((e: unknown) => void) | null = null;
        onerror: ((e: unknown) => void) | null = null;
        onend: (() => void) | null = null;
        onstart: (() => void) | null = null;
        start() {
          const deny = (window as unknown as { __deny?: boolean }).__deny;
          setTimeout(() => this.onstart?.(), 10);
          setTimeout(() => {
            if (deny) this.onerror?.({ error: "not-allowed" });
            else this.onresult?.({ resultIndex: 0, results: [Object.assign([{ transcript: "assalomu aleykum" }], { isFinal: true })] });
          }, 300);
          if (deny) setTimeout(() => this.onend?.(), 350);
        }
        stop() {
          this.onend?.();
        }
        abort() {
          this.onend?.();
        }
      }
      for (const name of ["SpeechRecognition", "webkitSpeechRecognition"]) {
        Object.defineProperty(window, name, { value: FakeRec, configurable: true, writable: true });
      }
    });
    await page.goto("/speech-to-sign");
    await page.getByTestId("mic-button").click();
    await expect(page.getByText("Mikrofon yoqilgan — tinglanmoqda")).toBeVisible();
    await expect(page.getByLabel("2. Matn (tahrirlash mumkin)")).toHaveValue("assalomu aleykum");
    await page.getByTestId("mic-button").click();
    await expect(page.getByText("Gapirish uchun bosing")).toBeVisible();

    await page.evaluate(() => ((window as unknown as { __deny: boolean }).__deny = true));
    await page.getByTestId("mic-button").click();
    await expect(page.getByText(/Mikrofonga ruxsat berilmadi/)).toBeVisible();
  });

  test("server STT: consent required, real fake-microphone recording, transcript returned", async ({ page }) => {
    await page.goto("/speech-to-sign");
    await page.getByRole("tab", { name: "Yozib olish" }).click();
    await expect(page.getByTestId("record-button")).toBeDisabled();
    await page.getByText("Ovozim yozib olinishiga").click();
    await page.getByTestId("record-button").click();
    await expect(page.getByTestId("record-status")).toContainText("Yozilmoqda");
    await page.waitForTimeout(1200);
    await page.getByTestId("record-button").click();
    await expect(page.getByLabel("2. Matn (tahrirlash mumkin)")).toHaveValue("assalomu aleykum ismingiz nima", { timeout: 15_000 });
  });

  test("server STT: microphone permission denied shows a clear message", async ({ page }) => {
    await page.addInitScript(() => {
      navigator.mediaDevices.getUserMedia = () => Promise.reject(new DOMException("denied", "NotAllowedError"));
    });
    await page.goto("/speech-to-sign");
    await page.getByRole("tab", { name: "Yozib olish" }).click();
    await page.getByText("Ovozim yozib olinishiga").click();
    await page.getByTestId("record-button").click();
    await expect(page.getByText(/Mikrofonga ruxsat berilmadi/)).toBeVisible();
  });

  test("audio file upload is transcribed by the server", async ({ page }) => {
    await page.goto("/speech-to-sign");
    await page.getByRole("tab", { name: "Audio fayl" }).click();
    await page.locator("#audio-file").setInputFiles({ name: "test.webm", mimeType: "audio/webm", buffer: Buffer.from("fake-audio-bytes") });
    await expect(page.getByLabel("2. Matn (tahrirlash mumkin)")).toHaveValue("assalomu aleykum ismingiz nima", { timeout: 15_000 });
  });
});
