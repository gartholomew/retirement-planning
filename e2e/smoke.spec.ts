import { expect, expectAccessible, test } from "@e2e/fixtures";

test("the page loads clean", async ({ page }) => {
  await page.goto("/");
  // Something rendered, so the app's script ran under the CSP.
  await expect(page.locator("#root")).not.toBeEmpty();
  await expectAccessible(page);
});

test("the server sends the CSP and caching headers", async ({ page }) => {
  const assetResponse = page.waitForResponse((response) =>
    new URL(response.url()).pathname.startsWith("/assets/"),
  );
  const index = await page.goto("/");
  expect(index?.headers()).toMatchObject({
    "content-security-policy":
      "default-src 'self'; style-src 'self' 'unsafe-inline'; frame-ancestors 'none'",
    "cache-control": "no-cache",
  });
  expect((await assetResponse).headers()).toMatchObject({
    "cache-control": "public, max-age=31536000, immutable",
  });
});
