import { expect, test } from "@playwright/test";

test.use({ serviceWorkers: "allow" });

test("manifest and icons are valid", async ({ request }) => {
  const m = await (await request.get("/manifest.webmanifest")).json();
  expect(m.display).toBe("standalone");
  expect(m.icons.some((i: { purpose?: string }) => i.purpose === "maskable")).toBe(true);
  for (const i of m.icons) expect((await request.get(i.src)).status()).toBe(200);
});

test("works offline after first visit and recovers when back online", async ({ page, context }) => {
  test.skip(page.viewportSize()!.width !== 390, "run once (iPhone viewport)");
  await page.goto("/");
  await page.evaluate(() => navigator.serviceWorker.ready);
  await page.waitForFunction(async () => (await caches.keys()).some((k) => k.startsWith("signai-data")));
  await page.goto("/dictionary");
  await expect(page.getByText("Rahmat").first()).toBeVisible();

  await context.setOffline(true);
  await page.reload();
  await expect(page.getByText("Internet aloqasi yoʻq — oflayn rejim")).toBeVisible();
  await expect(page.getByText("Rahmat").first()).toBeVisible();

  await page.goto("/");
  await expect(page.locator("h1")).toContainText("ishonchli koʻprik");

  await page.goto("/history");
  await expect(page.getByRole("heading", { name: "Internet aloqasi yoʻq" })).toBeVisible();

  const cached = await page.evaluate(async () => {
    const out: string[] = [];
    for (const k of await caches.keys()) for (const r of await (await caches.open(k)).keys()) out.push(new URL(r.url).pathname);
    return out;
  });
  expect(cached.some((p) => p.startsWith("/api/"))).toBe(false);

  await context.setOffline(false);
  await page.goto("/");
  await page.evaluate(() => window.dispatchEvent(new Event("online")));
  await expect(page.getByText("Internet aloqasi yoʻq — oflayn rejim")).toBeHidden();
});
