import type { Browser, Page } from "@playwright/test";
import {
  chooseFromScenarioTabMenu,
  expect,
  expectAccessible,
  isPhone,
  openExampleHousehold,
  openPanelWithPlanLink,
  openSavedHousehold,
  scenarioNameField,
  setUpHousehold,
  test,
} from "@e2e/fixtures";

const passphrase = "a fictional passphrase";

test.describe("a plan link opened with no plan in the browser", () => {
  test("opens the plan with its passphrase", async ({ page, browser }) => {
    await page.goto(await sharedPlanLink(browser));
    await expect(
      page.getByRole("heading", { name: "Open a shared plan" }),
    ).toBeVisible();
    await expectAccessible(page);

    await submitPassphrase(page, passphrase);
    await expect(page.getByRole("tab", { name: "Scenario 1" })).toBeVisible();
    // The plan counts as shared, by the link it came from.
    await expect(
      page.getByRole("button", { name: "Shared today" }),
    ).toBeVisible();
    expect(new URL(page.url()).hash).toBe("");
    await expectAccessible(page);
  });

  test("opens with the right passphrase after a wrong one", async ({
    page,
    browser,
  }) => {
    await page.goto(await sharedPlanLink(browser));
    await submitPassphrase(page, "another passphrase");
    await expect(
      page.getByText(
        "That passphrase doesn't open this link, or the link is incomplete.",
      ),
    ).toBeVisible();
    await expect(page.getByLabel("Passphrase")).toHaveAttribute(
      "aria-invalid",
      "true",
    );
    await expectAccessible(page);

    await submitPassphrase(page, passphrase);
    await expect(page.getByRole("tab", { name: "Scenario 1" })).toBeVisible();
  });

  test("asks for its passphrase again after a reload", async ({
    page,
    browser,
  }) => {
    await page.goto(await sharedPlanLink(browser));
    await expect(page.getByLabel("Passphrase")).toBeVisible();
    await page.reload();
    await submitPassphrase(page, passphrase);
    await expect(page.getByRole("tab", { name: "Scenario 1" })).toBeVisible();
  });

  test('is left unopened by "Not now", even while it\'s being opened', async ({
    page,
    browser,
  }) => {
    await page.goto(await sharedPlanLink(browser));
    // Holds back the last step of opening the link, which usually ends too soon to press "Not now" first.
    await page.evaluate(`{
      const text = Response.prototype.text;
      Response.prototype.text = async function () {
        const contents = await text.call(this);
        await new Promise((resolve) => {
          globalThis.finishOpening = resolve;
        });
        return contents;
      };
    }`);
    await submitPassphrase(page, passphrase);
    await page.waitForFunction(() => "finishOpening" in globalThis);
    await page.getByRole("button", { name: "Not now" }).click();
    const setUpButton = page.getByRole("button", {
      name: "Set up the household",
    });
    await expect(setUpButton).toBeVisible();
    expect(new URL(page.url()).hash).toBe("");

    await page.evaluate("finishOpening()");
    // An opened plan would be saved by now.
    await page.reload();
    await expect(setUpButton).toBeEnabled();
  });

  test('pasted into a tab during setup, leaves what\'s been entered for "Not now"', async ({
    page,
    browser,
  }) => {
    const planLink = await sharedPlanLink(browser);
    await page.goto("/");
    await page.getByRole("button", { name: "Set up the household" }).click();
    const nickname = page
      .getByRole("group", { name: "First person" })
      .getByLabel("First name or nickname");
    await nickname.fill("Robin");
    await pasteIntoAddressBar(page, planLink);
    await expect(
      page.getByRole("heading", { name: "Open a shared plan" }),
    ).toBeVisible();
    await page.getByRole("button", { name: "Not now" }).click();
    await expect(
      page
        .getByRole("group", { name: "Robin" })
        .getByLabel("First name or nickname"),
    ).toHaveValue("Robin");
  });

  test("pasted into a tab showing the example household, opens in its place", async ({
    page,
    browser,
  }) => {
    const planLink = await sharedPlanLink(browser);
    await openExampleHousehold(page);
    await expect(page.getByRole("tab", { name: "Retire at 65" })).toBeVisible();
    await pasteIntoAddressBar(page, planLink);
    await submitPassphrase(page, passphrase);
    await expect(page.getByRole("tab", { name: "Scenario 1" })).toBeVisible();
  });

  test('pasted into a tab showing the edited example household, leaves the edits in place after "Not now"', async ({
    page,
    browser,
  }) => {
    const planLink = await sharedPlanLink(browser);
    await openExampleHousehold(page);
    await chooseFromScenarioTabMenu(page, "Retire at 65", "Duplicate");
    await pasteIntoAddressBar(page, planLink);
    await page.getByRole("button", { name: "Not now" }).click();
    await expect(
      page.getByRole("tab", { name: "Retire at 65 (copy)" }),
    ).toBeVisible();
  });

  test("is refused when it's damaged", async ({ page, browser }) => {
    const planLink = await sharedPlanLink(browser);
    // Cut short before its contents. A link cut inside its contents gets the wrong passphrase's message instead.
    await page.goto(planLink.slice(0, planLink.lastIndexOf(".")));
    await expect(
      page.getByText(
        "This link is incomplete or damaged. Copy it again in full, or ask for a new one.",
      ),
    ).toBeVisible();
    expect(new URL(page.url()).hash).toBe("");
    await expectAccessible(page);
    await page.getByRole("button", { name: "Close" }).click();
    await expect(
      page.getByRole("button", { name: "Set up the household" }),
    ).toBeVisible();
  });

  test("is cleared from the address bar again when it's damaged and pasted again", async ({
    page,
    browser,
  }) => {
    const planLink = await sharedPlanLink(browser);
    const damagedLink = planLink.slice(0, planLink.lastIndexOf("."));
    await page.goto(damagedLink);
    await expect(page.getByText("incomplete or damaged")).toBeVisible();
    await pasteIntoAddressBar(page, damagedLink);
    await expect(page).toHaveURL("/");
    await expect(page.getByText("incomplete or damaged")).toBeVisible();
  });
});

test.describe("a plan link opened with a plan in the browser", () => {
  test.use({ timezoneId: "America/Regina" });

  test("is compared with this browser's plan", async ({ page }) => {
    await page.clock.install({ time: new Date("2026-12-01T12:00:00-06:00") });
    await setUpHousehold(page);
    const planLink = await planLinkOfThisBrowser(page);
    await page.clock.fastForward("24:00:00");
    await addScenario(page);
    await page.clock.fastForward("24:00:00");

    // This browser set the link's passphrase, so the dialog doesn't ask for it.
    await pasteIntoAddressBar(page, planLink);
    const dialog = planChoiceDialog(page);
    await expect(dialog.getByRole("row")).toHaveText([
      "The link's planThis browser's plan",
      "WhenLink made 2 days ago (Dec 1, 2026)Last changed yesterday (Dec 2, 2026)",
      "WhoAlex and SamAlex and Sam",
      "Scenarios12",
      "BalancesUpdated Dec 2026Updated Dec 2026",
      "Older than this browser's latest change1 change not shared yet",
    ]);
    expect(new URL(page.url()).hash).toBe("");
    await expectAccessible(page);
    if (isPhone(page))
      expect(await dialog.boundingBox()).toEqual({
        x: 0,
        y: 0,
        ...page.viewportSize(),
      });
  });

  test('changes nothing with "Keep this browser\'s plan"', async ({ page }) => {
    await openSavedHousehold(page);
    const planLink = await planLinkOfThisBrowser(page);
    await addScenario(page);
    await pasteIntoAddressBar(page, planLink);
    const dialog = planChoiceDialog(page);
    await dialog
      .getByRole("button", { name: "Keep this browser's plan" })
      .click();
    await expect(dialog).toBeHidden();
    await expect(page.getByRole("tab")).toHaveText([
      "Scenario 1",
      "Scenario 2",
    ]);
  });

  test("asks for a passphrase that was set in another browser", async ({
    page,
    browser,
  }) => {
    const planLink = await sharedPlanLink(browser);
    await openSavedHousehold(page);
    await pasteIntoAddressBar(page, planLink);
    const dialog = planChoiceDialog(page);
    await expect(dialog.getByLabel("Passphrase")).toBeVisible();
    await expectAccessible(page);
    await submitPassphrase(page, "another passphrase");
    await expect(
      dialog.getByText(
        "That passphrase doesn't open this link, or the link is incomplete.",
      ),
    ).toBeVisible();
    await submitPassphrase(page, passphrase);
    await expect(dialog.getByText("Never shared")).toBeVisible();
  });

  test("replaces this browser's plan, then opens again without its passphrase", async ({
    page,
    browser,
  }) => {
    const planLink = await sharedPlanLink(browser);
    await openSavedHousehold(page);
    await addScenario(page);
    await pasteIntoAddressBar(page, planLink);
    await submitPassphrase(page, passphrase);
    const dialog = planChoiceDialog(page);
    await dialog
      .getByRole("button", { name: "Replace with the link's plan" })
      .click();
    await expect(dialog).toBeHidden();
    await expect(page.getByRole("tab")).toHaveText(["Scenario 1"]);

    await pasteIntoAddressBar(page, planLink);
    await expect(
      dialog.getByText("Everything here is already in a link"),
    ).toBeVisible();
    await expect(dialog.getByText("Older than")).toHaveCount(0);
  });

  test("says the last change is unknown when this browser has no time for it", async ({
    page,
    browser,
  }) => {
    const planLink = await sharedPlanLink(browser);
    await openSavedHousehold(page);
    // Upgrading a plan that was never shared, from a version that didn't keep the latest change's time, leaves it null.
    await page.evaluate(`{
      const storedPlan = JSON.parse(localStorage.getItem("plan"));
      localStorage.setItem("plan", JSON.stringify({ ...storedPlan, latestChangeAt: null }));
    }`);
    // Otherwise only the part after the "#" would change, and the page wouldn't load the changed plan.
    await page.goto("about:blank");
    await page.goto(planLink);
    await submitPassphrase(page, passphrase);
    await expect(
      planChoiceDialog(page).getByText("Last change unknown"),
    ).toBeVisible();
  });

  test("is refused when it's cut short", async ({ page }) => {
    await openSavedHousehold(page);
    const planLink = await planLinkOfThisBrowser(page);
    await pasteIntoAddressBar(page, planLink.slice(0, -8));
    const dialog = page.getByRole("dialog", {
      name: "This link can't be opened",
    });
    await expect(
      dialog.getByText(
        "This link is incomplete or damaged. Copy it again in full, or ask for a new one.",
      ),
    ).toBeVisible();
    expect(new URL(page.url()).hash).toBe("");
    await expectAccessible(page);
    await dialog.getByRole("button", { name: "Close" }).click();
    await expect(dialog).toBeHidden();
  });

  test('from a newer version of the planner, stays in the address bar for "Reload"', async ({
    page,
    browser,
  }) => {
    const newerLink = newerPlanLinkOf(await sharedPlanLink(browser));
    await openSavedHousehold(page);
    await pasteIntoAddressBar(page, newerLink);
    const refusal = page.getByText("made with a newer version of the planner");
    await expect(refusal).toBeVisible();
    await expectAccessible(page);
    const reloaded = page.waitForEvent("load");
    await page.getByRole("button", { name: "Reload" }).click();
    await reloaded;
    await expect(refusal).toBeVisible();
    expect(page.url()).toBe(newerLink);
  });
});

test.describe("a plan link from a newer version of the planner", () => {
  const refusal =
    "This link was made with a newer version of the planner. Reload this page to get the new version.";

  test('stays in the address bar for "Reload"', async ({ page, browser }) => {
    const planLink = await sharedPlanLink(browser);
    const newerLink = newerPlanLinkOf(planLink);
    await page.goto(newerLink);
    await expect(page.getByText(refusal)).toBeVisible();
    await expectAccessible(page);
    const reloaded = page.waitForEvent("load");
    await page.getByRole("button", { name: "Reload" }).click();
    await reloaded;
    await expect(page.getByText(refusal)).toBeVisible();
    expect(page.url()).toBe(newerLink);
  });

  test("stays in the address bar when only its decrypted contents show it's newer", async ({
    page,
    browser,
  }) => {
    const newerLink = await makePlanLink(browser, (sharingPage) =>
      // Makes the link's contents say they're from a newer schema version, and leaves the stored plan alone.
      sharingPage.evaluate(`{
        const stringify = JSON.stringify;
        JSON.stringify = (value, ...args) =>
          stringify(value?.sharedAt ? { ...value, schemaVersion: 1000 } : value, ...args);
      }`),
    );
    await page.goto(newerLink);
    await submitPassphrase(page, passphrase);
    await expect(page.getByText(refusal)).toBeVisible();
    expect(page.url()).toBe(newerLink);
  });
});

test.describe("a plan link opened in a browser whose plan is refused", () => {
  test("warns that it replaces that plan", async ({ page, browser }) => {
    await page.addInitScript(
      'if (!localStorage.getItem("plan")) localStorage.setItem("plan", "{}")',
    );
    await page.goto(await sharedPlanLink(browser));
    await expect(
      page.getByText(
        "This browser's plan can't be opened. Opening the shared plan will replace it.",
      ),
    ).toBeVisible();
    await expectAccessible(page);
    await submitPassphrase(page, passphrase);
    await expect(page.getByRole("tab", { name: "Scenario 1" })).toBeVisible();
  });
});

test.describe("a plan link opened in a browser whose plan is from a newer version of the planner", () => {
  test('waits in the address bar for "Reload"', async ({ page, browser }) => {
    await page.addInitScript(
      'localStorage.setItem("plan", JSON.stringify({ schemaVersion: 1000 }))',
    );
    const planLink = await sharedPlanLink(browser);
    await page.goto(planLink);
    await expect(
      page.getByText("This browser's plan was saved by a newer version"),
    ).toBeVisible();
    expect(page.url()).toBe(planLink);
  });

  test("brings back the start screen from the example household", async ({
    page,
    browser,
  }) => {
    await page.addInitScript(
      'localStorage.setItem("plan", JSON.stringify({ schemaVersion: 1000 }))',
    );
    const planLink = await sharedPlanLink(browser);
    await openExampleHousehold(page);
    await expect(page.getByRole("tab", { name: "Retire at 65" })).toBeVisible();
    await pasteIntoAddressBar(page, planLink);
    await expect(page.getByRole("button", { name: "Reload" })).toBeVisible();
  });
});

// The same plan link, as if a newer version of the planner had made it. The first part after the "#" is the link version.
const newerPlanLinkOf = (planLink: string) =>
  planLink.replace(/#\d+\./, "#1000.");

const planChoiceDialog = (page: Page) =>
  page.getByRole("dialog", { name: "Open this plan?" });

async function submitPassphrase(page: Page, typedPassphrase: string) {
  await page.getByLabel("Passphrase").fill(typedPassphrase);
  await page.getByRole("button", { name: "Open", exact: true }).click();
}

// From the workspace and back to it, sets the passphrase and shares the plan, and gives back its link.
async function planLinkOfThisBrowser(page: Page) {
  const panel = await openPanelWithPlanLink(page, passphrase);
  const planLink = await panel.getByLabel("Plan link").inputValue();
  // Showing the QR code counts as sharing. Unlike "Copy link", it needs no permission.
  await panel.getByRole("button", { name: "Show QR code" }).click();
  await panel.getByRole("button", { name: "Close" }).click();
  return planLink;
}

async function addScenario(page: Page) {
  await page.getByRole("button", { name: "New scenario" }).click();
  await scenarioNameField(page).press("Enter");
}

// Changes only the part after the "#", which doesn't load the page again.
async function pasteIntoAddressBar(page: Page, planLink: string) {
  await page.evaluate((url) => {
    location.href = url;
  }, planLink);
}

// A plan link of the household `openSavedHousehold` opens. A worker makes it once, in a browser context of its own.
async function sharedPlanLink(browser: Browser) {
  savedPlanLink ??= await makePlanLink(browser);
  return savedPlanLink;
}

// Makes a plan link in a browser context of its own, so the test's own context has no plan. `prepare` runs on the page
// before the link is made.
async function makePlanLink(
  browser: Browser,
  prepare?: (sharingPage: Page) => Promise<unknown>,
) {
  const context = await browser.newContext();
  const sharingPage = await context.newPage();
  await openSavedHousehold(sharingPage);
  await prepare?.(sharingPage);
  const panel = await openPanelWithPlanLink(sharingPage, passphrase);
  const planLink = await panel.getByLabel("Plan link").inputValue();
  await context.close();
  return planLink;
}

// Each worker is a process of its own, so it has its own.
let savedPlanLink: string | undefined;
