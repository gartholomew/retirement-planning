import AxeBuilder from "@axe-core/playwright";
import {
  test as base,
  expect,
  type BrowserContext,
  type Page,
} from "@playwright/test";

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

// Sets up a fictional household with only what setup requires, up to its workspace.
export const setUpHousehold = (page: Page) =>
  test.step("spike: setup", async () => {
    // Two tests count storage requests made by setup itself, so they still walk through it.
    const reuse =
      !!process.env.SPIKE_REUSE && !test.info().title.includes("is asked");
    if (reuse && savedSetup) {
      await page.context().setStorageState(savedSetup);
      await page.goto("/");
      return;
    }
    await walkThroughSetup(page);
    if (!reuse) return;
    await expect(page.getByRole("tab", { name: "Scenario 1" })).toBeVisible();
    savedSetup = await page.context().storageState();
  });

// What setup leaves in the browser, kept for the rest of this worker's tests.
let savedSetup: Awaited<ReturnType<BrowserContext["storageState"]>> | undefined;

async function walkThroughSetup(page: Page) {
  await page.goto("/");
  await page.getByRole("button", { name: "Set up the household" }).click();
  for (const [heading, name] of [
    ["First person", "Alex"],
    ["Second person", "Sam"],
  ] as const) {
    await page
      .getByRole("group", { name: heading })
      .getByLabel("First name or nickname")
      .fill(name);
    const person = page.getByRole("group", { name });
    await person.getByRole("spinbutton", { name: "Month" }).click();
    await page.keyboard.type("031985");
    await person.getByLabel("Annual gross pay").fill("72000");
  }
  await page.getByRole("button", { name: "Next" }).click();
  await page
    .getByLabel("Household spending per year, while working")
    .fill("56000");
  await page.getByRole("button", { name: "Next" }).click();
  await page.getByRole("button", { name: "Open the workspace" }).click();
}

// Run on each main screen: every axe rule, WCAG and best practice, but the experimental ones.
export async function expectAccessible(page: Page) {
  // Mid-transition, such as a menu fading out, half-transparent colours fail the contrast check.
  await test.step("spike: animations", () => waitForAnimations(page));
  const { violations } = await test.step("spike: axe", () =>
    new AxeBuilder({ page }).analyze());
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
  if (process.env.SPIKE_FINISH)
    await page.evaluate(() => {
      for (const animation of document.getAnimations())
        if (animation.effect?.getTiming().iterations !== Infinity)
          animation.finish();
    });
  await page.waitForFunction(() =>
    document
      .getAnimations()
      .every(
        (animation) => animation.effect?.getTiming().iterations === Infinity,
      ),
  );
}
