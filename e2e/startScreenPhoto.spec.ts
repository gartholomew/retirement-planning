import type { Page } from "@playwright/test";
import { expect, test } from "@e2e/fixtures";

test.describe("the start screen's photo", () => {
  test("loads from the site itself", async ({ page }) => {
    const response = photoResponse(page);
    await page.goto("/");
    expect(new URL((await response).url()).origin).toBe(
      new URL(page.url()).origin,
    );
    expect((await response).ok()).toBe(true);
  });

  test("fades in", async ({ page }) => {
    const response = photoResponse(page);
    await page.goto("/");
    await response;
    // The fade is the start screen's only animation.
    expect(await page.evaluate(() => document.getAnimations().length)).toBe(1);
  });

  test.describe("with reduced motion", () => {
    test.use({ reducedMotion: "reduce" });

    test("appears without fading in", async ({ page }) => {
      const response = photoResponse(page);
      await page.goto("/");
      await response;
      expect(await page.evaluate(() => document.getAnimations().length)).toBe(
        0,
      );
    });
  });
});

// The photo is the start screen's only image.
function photoResponse(page: Page) {
  return page.waitForResponse(
    (response) => response.request().resourceType() === "image",
  );
}
