// Temporary: shows failing e2e tests as PR annotations. Reverted once the owner has seen them.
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
