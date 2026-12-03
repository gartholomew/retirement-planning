import AxeBuilder from "@axe-core/playwright";
import { test as base, expect, type Page } from "@playwright/test";

export { expect };

// Every e2e test fails on a console error or an uncaught exception. Chromium and Firefox both log
// what the CSP blocks as a console error.
export const test = base.extend({
  page: async ({ page }, use) => {
    const problems: string[] = [];
    page.on("console", (message) => {
      if (message.type() === "error") problems.push(message.text());
    });
    page.on("pageerror", (error) => problems.push(error.message));
    await use(page);
    expect(problems).toEqual([]);
  },
});

// Below MUI's md breakpoint, 900px, where the screens change their layout for a phone.
export const isPhone = (page: Page) => (page.viewportSize()?.width ?? 0) < 900;

// Run on each main screen: every axe rule, WCAG and best practice, but the experimental ones.
// In Firefox, the page can crash once this and a locator by name, such as `getByRole(…, { name })` or `getByLabel`,
// have both run on a page with an element named by `aria-labelledby`. Firefox has crashed after a test found a region,
// a dialog or a heading by name. MUI's `Dialog` always takes its name from `aria-labelledby`. Tests find a `Dialog` by
// its heading.
export async function expectAccessible(page: Page) {
  // Mid-transition, such as a menu fading out, half-transparent colours fail the contrast check.
  await waitForAnimations(page);
  const { violations } = await new AxeBuilder({ page }).analyze();
  // Each rule broken, and for each element where it is and what to fix. axe's full report runs to
  // about 80 lines an element.
  expect(
    violations.map(({ id, nodes }) => ({
      id,
      nodes: nodes.map(({ target, failureSummary }) => ({
        target,
        failureSummary,
      })),
    })),
  ).toEqual([]);
}

// Waits until every animation but a looping one has finished. A looping animation never ends.
export async function waitForAnimations(page: Page) {
  await page.waitForFunction(() =>
    document
      .getAnimations()
      .every(
        (animation) => animation.effect?.getTiming().iterations === Infinity,
      ),
  );
}
