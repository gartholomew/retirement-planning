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

test("the server sends the favicon", async ({ page }) => {
  await page.goto("/");
  const href = await page.locator('link[rel="icon"]').getAttribute("href");
  const favicon = await page.request.get(href ?? "");
  expect(favicon.headers()["content-type"]).toBe("image/svg+xml");
  expect(new URL(favicon.url()).origin).toBe(new URL(page.url()).origin);
});

test("the server asks search engines to leave the page out", async ({
  page,
}) => {
  const index = await page.goto("/");
  expect(index?.headers()).toMatchObject({ "x-robots-tag": "noindex" });
});

test("the server compresses the app's script", async ({ page }) => {
  const scriptResponse = page.waitForResponse((response) =>
    new URL(response.url()).pathname.endsWith(".js"),
  );
  await page.goto("/");
  // Each browser picks the best encoding it accepts: zstd in current ones, gzip in older ones.
  expect((await scriptResponse).headers()["content-encoding"]).toMatch(
    /^(zstd|gzip)$/,
  );
});
