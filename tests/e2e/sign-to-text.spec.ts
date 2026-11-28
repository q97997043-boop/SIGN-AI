import { expect, test } from "@playwright/test";

test("camera starts with a fake device, shows active state, and stops", async ({ page }) => {
  await page.goto("/sign-to-text");
  await expect(page.getByTestId("no-model")).toBeVisible();
  await expect(page.getByTestId("capabilities").getByText("Mavjud emas")).toHaveCount(4);
  await page.getByTestId("camera-start").click();
  await expect(page.getByTestId("camera-stop")).toBeVisible({ timeout: 30_000 });
  await expect(page.getByText("Kamera faol")).toBeVisible();
  const live = await page.getByTestId("camera-video").evaluate((v: HTMLVideoElement) => {
    const s = v.srcObject as MediaStream | null;
    return { ready: v.readyState, live: s?.getVideoTracks()[0]?.readyState };
  });
  expect(live.live).toBe("live");
  // In environments where the MediaPipe model cannot be downloaded, a clear error must be shown.
  const trackerError = page.getByTestId("tracker-error");
  if (await trackerError.isVisible()) await expect(trackerError).toContainText("modeli yuklanmadi");
  await page.getByTestId("camera-stop").click();
  await expect(page.getByTestId("camera-start")).toBeVisible();
  const ended = await page.getByTestId("camera-video").evaluate((v: HTMLVideoElement) => v.srcObject === null);
  expect(ended).toBe(true);
});

test("camera permission denied shows a clear error", async ({ page }) => {
  await page.addInitScript(() => {
    navigator.mediaDevices.getUserMedia = () => Promise.reject(new DOMException("denied", "NotAllowedError"));
  });
  await page.goto("/sign-to-text");
  await page.getByTestId("camera-start").click();
  await expect(page.getByTestId("camera-error")).toContainText("Kameraga ruxsat berilmadi");
});

test("old /translator URL redirects", async ({ page }) => {
  await page.goto("/translator");
  await expect(page).toHaveURL(/\/sign-to-text$/);
});
