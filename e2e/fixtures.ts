import AxeBuilder from "@axe-core/playwright";
import {
  test as base,
  expect,
  type BrowserContextOptions,
  type Locator,
  type Page,
} from "@playwright/test";

export { expect };

// Every e2e test fails on an uncaught exception in any tab it opens, or on a console error, except the one Firefox logs
// for a cancelled font download. Chromium and Firefox both log what the CSP blocks as a console error.
export const test = base.extend({
  context: async ({ context }, use) => {
    const problems: string[] = [];
    context.on("console", (message) => {
      if (
        message.type() === "error" &&
        !isCancelledFontDownload(message.text())
      )
        problems.push(message.text());
    });
    context.on("weberror", (webError) =>
      problems.push(webError.error().message),
    );
    await use(context);
    expect(problems).toEqual([]);
  },
});

// Below MUI's md breakpoint, 900px, where the screens change their layout for a phone.
export const isPhone = (page: Page) => (page.viewportSize()?.width ?? 0) < 900;

// Starts setup for a fictional household, Alex and Sam, and completes its first step, "Ages and pay".
export async function enterAgesAndPay(page: Page) {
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
}

// Gives back the levers: the left panel, or on a phone, the bottom sheet, which this opens.
export async function openLevers(page: Page) {
  if (!isPhone(page))
    return page.getByRole("complementary", { name: "Levers" });
  await page.getByRole("button", { name: "Levers" }).click();
  // The sheet slides up, so a lever is where it stays only once the slide has finished.
  await finishAnimations(page);
  return leversSheet(page);
}

// On a phone, closes the levers' bottom sheet, which covers the tabs and the status chip.
export async function closeLevers(page: Page) {
  if (!isPhone(page)) return;
  // The window's top left corner, above the sheet.
  await page.mouse.click(0, 0);
  await expect(leversSheet(page)).toBeHidden();
}

// A lever's or an assumption's whole field: its text box, its slider and its buttons.
export const sliderField = (container: Page | Locator, label: string) =>
  container.getByRole("group", { name: label, exact: true });

// Opens the menu from the keyboard, since a click on the tab's arrow has to wait until the tabs stop scrolling. The
// keyboard opens only the selected tab's menu, so this selects the tab first.
export async function chooseFromScenarioTabMenu(
  page: Page,
  scenarioName: string,
  menuItem: string,
) {
  const tab = page.getByRole("tab", { name: scenarioName, exact: true });
  if ((await tab.getAttribute("aria-selected")) !== "true") await tab.click();
  await tab.press("Enter");
  await page.getByRole("menuitem", { name: menuItem }).click();
}

// The field over a scenario's tab while the scenario is being named.
export const scenarioNameField = (page: Page) =>
  page.getByRole("textbox", { name: "Scenario name" });

// Opens the "Share the plan" panel from the status chip, and gives it back.
export async function openSharePanel(page: Page) {
  await page.getByRole("button", { name: "Not shared yet" }).click();
  return sharePanel(page);
}

// From the workspace, sets the passphrase, and gives back the "Share the plan" panel, showing the plan link.
export async function openPanelWithPlanLink(page: Page, passphrase?: string) {
  const panel = await openSharePanel(page);
  await setPassphrase(panel, passphrase);
  return panel;
}

export const sharePanel = (page: Page) =>
  page.getByRole("dialog", { name: "Share the plan" });

// Opens the household `setUpHousehold` sets up, without clicking through setup each time. A worker clicks through it
// once and saves what it leaves in the browser, and every test loads that.
// A loaded household keeps the dates of the worker's setup, and never asks the browser to protect the plan. So a test
// that sets the clock, or counts those requests, calls `setUpHousehold`.
async function openSavedHouseholdUntimed(page: Page) {
  if (!savedHousehold) {
    await setUpHousehold(page);
    // Setup has stored the plan once the workspace shows.
    await expect(page.getByRole("tab", { name: "Scenario 1" })).toBeVisible();
    savedHousehold = await page.context().storageState();
  }
  await page.context().setStorageState(savedHousehold);
  await page.goto("/");
}

// Opens the example household from the start screen, which this loads first.
async function openExampleHouseholdUntimed(page: Page) {
  await page.goto("/");
  await page
    .getByRole("button", { name: "Explore the example household" })
    .click();
}

// Clicks through setup for a fictional household, with only what setup requires, up to its workspace.
async function setUpHouseholdUntimed(page: Page) {
  await enterAgesAndPay(page);
  await page.getByRole("button", { name: "Skip for now" }).click();
  await page
    .getByLabel("Household spending per year, while working")
    .fill("56000");
  await page.getByRole("button", { name: "Next" }).click();
  await page.getByRole("button", { name: "Open the workspace" }).click();
}

// Sets the passphrase in the "Share the plan" panel, up to its plan link.
async function setPassphraseUntimed(
  panel: Locator,
  passphrase = "a fictional passphrase",
) {
  await panel.getByLabel("Passphrase").fill(passphrase);
  await panel.getByRole("button", { name: "Set passphrase" }).click();
  await expect(panel.getByLabel("Plan link")).toBeVisible();
}

// Run on each main screen: every axe rule, WCAG and best practice, but the experimental ones.
async function expectAccessibleUntimed(page: Page) {
  // Mid-transition, such as a menu fading out, half-transparent colours fail the contrast check.
  await finishAnimations(page);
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

// Jumps every CSS animation, such as the start screen photo's 6-second fade, to its end, except a looping one, which
// has none. Waits out CSS transitions instead: MUI's are short, and MUI keeps a closed menu or tooltip in the page,
// though invisible, until a timer as long as its transition runs out.
async function finishAnimationsUntimed(page: Page) {
  await page.waitForFunction(() => {
    const nonLoopingAnimations = document
      .getAnimations()
      .filter(
        (animation) => animation.effect?.getTiming().iterations !== Infinity,
      );
    for (const animation of nonLoopingAnimations)
      if (animation instanceof CSSAnimation) animation.finish();
    return nonLoopingAnimations.length === 0;
  });
}

// Firefox logs a console error when leaving a page cancels its font download. A test that reloads a page early does this,
// and the reloaded page downloads the font again.
// Status 2152398850 is Firefox's NS_BINDING_ABORTED, 0x804B0002. A missing font has another status. A font the CSP
// blocks has another message.
const isCancelledFontDownload = (consoleError: string) =>
  /downloadable font: download failed .* status=2152398850 /.test(consoleError);

const leversSheet = (page: Page) =>
  page.getByRole("dialog", { name: "Levers" });

// What setup left in the browser. Each worker is a process of its own, so it has its own.
let savedHousehold: BrowserContextOptions["storageState"];

// Spike: names each shared step, so the reporter can time it.
export const openSavedHousehold = (page: Page) =>
  base.step("openSavedHousehold", () => openSavedHouseholdUntimed(page));
export const openExampleHousehold = (page: Page) =>
  base.step("openExampleHousehold", () => openExampleHouseholdUntimed(page));
export const setUpHousehold = (page: Page) =>
  base.step("setUpHousehold", () => setUpHouseholdUntimed(page));
export const setPassphrase = (panel: Locator, passphrase?: string) =>
  base.step("setPassphrase", () => setPassphraseUntimed(panel, passphrase));
export const expectAccessible = (page: Page) =>
  base.step("expectAccessible", () => expectAccessibleUntimed(page));
const finishAnimations = (page: Page) =>
  base.step("finishAnimations", () => finishAnimationsUntimed(page));
