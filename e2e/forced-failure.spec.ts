// Temporary: shows what failing journeys look like in CI. Reverted in the next commit.
import { expect, test } from "./fixtures";

test("forced failure: an assertion", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { name: "Our plan" })).toBeVisible({
    timeout: 2_000,
  });
});

test("forced failure: a console error", async ({ page }) => {
  await page.goto("/");
  await page.evaluate(() => {
    console.error("Forced console error");
  });
});
