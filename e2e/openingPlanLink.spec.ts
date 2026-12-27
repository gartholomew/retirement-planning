import type { Browser, Page } from "@playwright/test";
import {
  expect,
  expectAccessible,
  openExampleHousehold,
  openPanelWithPlanLink,
  openSavedHousehold,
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

async function submitPassphrase(page: Page, typedPassphrase: string) {
  await page.getByLabel("Passphrase").fill(typedPassphrase);
  await page.getByRole("button", { name: "Open", exact: true }).click();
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
