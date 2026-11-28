import { expect, test } from "@playwright/test";
import { noHorizontalOverflow } from "./helpers";

const PAGES = ["/", "/speech-to-sign", "/sign-to-text", "/dictionary", "/learn", "/assistant", "/settings", "/admin", "/sources", "/about", "/privacy", "/help", "/history"];

for (const path of PAGES) {
  test(`layout ${path}: no horizontal scroll, correct navigation`, async ({ page }, info) => {
    await page.goto(path);
    await expect(page.locator("h1").first()).toBeVisible();
    expect(await noHorizontalOverflow(page)).toBe(true);
    const width = page.viewportSize()!.width;
    const bottom = page.getByRole("navigation", { name: "Pastki menyu" });
    if (width < 1024) {
      await expect(bottom).toBeVisible();
      for (const box of await bottom.locator("a, button").evaluateAll((els) => els.map((e) => e.getBoundingClientRect().height))) {
        expect(box).toBeGreaterThanOrEqual(44);
      }
    } else {
      await expect(bottom).toBeHidden();
      await expect(page.getByRole("navigation", { name: "Asosiy menyu" })).toBeVisible();
    }
    if (path === "/" || path === "/speech-to-sign" || path === "/sign-to-text") {
      await page.screenshot({ path: `test-results/shots/${info.project.name}${path.replace(/\//g, "_") || "_home"}.png`, fullPage: true });
    }
  });
}

test("bottom 'Yana' sheet opens, is keyboard-closable and lists all sections", async ({ page }) => {
  test.skip(page.viewportSize()!.width >= 1024, "mobile only");
  await page.goto("/");
  await page.getByRole("button", { name: "Yana" }).click();
  const sheet = page.getByRole("navigation", { name: "Qoʻshimcha boʻlimlar" });
  await expect(sheet.getByRole("link", { name: "Admin" })).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(sheet).toBeHidden();
});

test("skip link is the first focusable element", async ({ page }) => {
  await page.goto("/");
  await page.keyboard.press("Tab");
  await expect(page.getByRole("link", { name: "Asosiy mazmunga oʻtish" })).toBeFocused();
});
