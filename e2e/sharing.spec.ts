import type { Locator, Page } from "@playwright/test";
import {
  closeLevers,
  expect,
  expectAccessible,
  isPhone,
  openExampleHousehold,
  openSavedHousehold,
  openLevers,
  scenarioNameField,
  setUpHousehold,
  sliderField,
  test,
} from "@e2e/fixtures";

// Chrome lets the tab in use write to the clipboard, but Playwright's Chromium asks. Firefox has no such permission.
test.beforeEach(async ({ context, browserName }) => {
  if (browserName === "chromium")
    await context.grantPermissions(["clipboard-write"]);
});

test.describe('the "Share the plan" panel', () => {
  test("asks for the passphrase the first time only", async ({ page }) => {
    await openSavedHousehold(page);
    const panel = await openSharePanel(page);
    await expectAccessible(page);
    await panel.getByLabel("Passphrase").fill("a fictional passphrase");
    await panel.getByRole("button", { name: "Set passphrase" }).click();

    // The page's own address, then the link version, the iterations, the salt, the IV and the contents.
    const planLinkPattern =
      /^http:\/\/localhost:8080\/#1\.600000(\.[\w-]+){3}$/;
    await expect(panel.getByLabel("Plan link")).toHaveValue(planLinkPattern);
    await expectAccessible(page);

    await page.reload();
    await openSharePanel(page);
    await expect(panel.getByLabel("Plan link")).toHaveValue(planLinkPattern);
    await expect(panel.getByLabel("Passphrase")).toBeHidden();
  });

  test("keeps the passphrase out of local storage", async ({ page }) => {
    await openSavedHousehold(page);
    await openPanelWithPlanLink(page, "a fictional passphrase");
    expect(
      await page.evaluate(() => JSON.stringify(localStorage)),
    ).not.toContain("a fictional passphrase");
  });

  test("refuses a passphrase under 12 characters", async ({ page }) => {
    await openSavedHousehold(page);
    const panel = await openSharePanel(page);
    const passphrase = panel.getByLabel("Passphrase");
    const setPassphraseButton = panel.getByRole("button", {
      name: "Set passphrase",
    });
    // A blank field turns red only once "Set passphrase" is pressed.
    await expect(
      panel.getByText("At least 12 characters (0 so far)"),
    ).toBeVisible();
    await expect(passphrase).toHaveAttribute("aria-invalid", "false");

    // The emoji is one character, though its length in JavaScript is 2.
    await passphrase.fill("10 letters😀");
    await expect(
      panel.getByText("At least 12 characters (11 so far)"),
    ).toBeVisible();
    await expect(passphrase).toHaveAttribute("aria-invalid", "true");
    await expectAccessible(page);

    await passphrase.fill("");
    await expect(passphrase).toHaveAttribute("aria-invalid", "false");
    await setPassphraseButton.click();
    await expect(passphrase).toHaveAttribute("aria-invalid", "true");

    await passphrase.fill("12 letters..");
    await expect(
      panel.getByText("At least 12 characters (12 so far)"),
    ).toBeVisible();
    await expect(passphrase).toHaveAttribute("aria-invalid", "false");
    await setPassphraseButton.click();
    await expect(panel.getByLabel("Plan link")).toBeVisible();
  });

  test("copies the passphrase for a password manager", async ({ page }) => {
    await openSavedHousehold(page);
    const panel = await openSharePanel(page);
    const passphrase = panel.getByLabel("Passphrase");
    const copyButton = panel.getByRole("button", { name: "Copy" });
    await expect(copyButton).toBeDisabled();
    await passphrase.fill("a fictional passphrase");
    await copyButton.click();
    await expect(panel.getByRole("button", { name: "Copied" })).toBeVisible();

    await passphrase.fill("");
    await passphrase.press("ControlOrMeta+V");
    await expect(passphrase).toHaveValue("a fictional passphrase");
  });

  test('closes only with "Close" or "Cancel"', async ({ page }) => {
    await openSavedHousehold(page);
    const panel = await openSharePanel(page);
    await page.keyboard.press("Escape");
    // The window's top left corner is outside the side panel and the bottom sheet.
    await page.mouse.click(1, 1);
    await expect(panel).toBeVisible();

    await panel.getByRole("button", { name: "Cancel" }).click();
    await expect(panel).toBeHidden();
    await openSharePanel(page);
    await panel.getByRole("button", { name: "Close" }).click();
    await expect(panel).toBeHidden();
  });

  test("isn't offered for the example household", async ({ page }) => {
    await openExampleHousehold(page);
    await expect(page.getByRole("tab", { name: "Retire at 65" })).toBeVisible();
    await expect(
      page.getByRole("button", { name: "Not shared yet" }),
    ).toHaveCount(0);
  });

  test('has no "Send…" where the browser has no Web Share', async ({
    page,
  }) => {
    await page.addInitScript("delete Navigator.prototype.share");
    await openSavedHousehold(page);
    const panel = await openPanelWithPlanLink(page);
    await expect(panel.getByRole("button", { name: "Send…" })).toHaveCount(0);
  });
});

test.describe("the QR code", () => {
  test("takes the focus from the button it replaces", async ({ page }) => {
    await openSavedHousehold(page);
    const panel = await openPanelWithPlanLink(page);
    await panel.getByRole("button", { name: "Show QR code" }).click();
    await expect(
      panel.getByRole("img", { name: "QR code of the plan link" }),
    ).toBeFocused();
  });

  test("fits in a window wider than it's high", async ({ page }) => {
    await page.setViewportSize({ width: 800, height: 400 });
    await openSavedHousehold(page);
    const panel = await openPanelWithPlanLink(page);
    await panel.getByRole("button", { name: "Show QR code" }).click();
    // Scrolling stops at a whole pixel, which can cut a sliver off the light border.
    await expect(
      panel.getByRole("img", { name: "QR code of the plan link" }),
    ).toBeInViewport({ ratio: 0.99 });
  });
});

test.describe("a plan link too long for a QR code", () => {
  test('says so in place of the "Show QR code" button', async ({ page }) => {
    await openSavedHousehold(page);
    await openPanelWithPlanLink(page);
    // A scenario adds about 60 characters to the link, and a QR code holds about 2,900.
    await saveMoreScenarios(page, 60);
    const panel = await openSharePanel(page);
    await expect(
      panel.getByText(
        /^This link is too long for a QR code\. It has \d,\d{3} characters, and a QR code holds about 2,900\. Copy the link and send it by chat instead\. To make it shorter, delete saved scenarios the household no longer needs\.$/,
      ),
    ).toBeVisible();
    await expect(
      panel.getByRole("button", { name: "Show QR code" }),
    ).toHaveCount(0);
    await expectAccessible(page);
  });
});

test.describe("a share", () => {
  test("is counted once the plan link is copied", async ({ page, context }) => {
    await openSavedHousehold(page);
    const panel = await openPanelWithPlanLink(page);
    await panel.getByRole("button", { name: "Copy link" }).click();
    await expect(panel.getByRole("button", { name: "Copied" })).toBeVisible();
    await expectAccessible(page);

    const pasteTarget = await context.newPage();
    await pasteTarget.setContent("<textarea></textarea>");
    const textarea = pasteTarget.getByRole("textbox");
    await textarea.press("ControlOrMeta+V");
    await expect(textarea).toHaveValue(
      await panel.getByLabel("Plan link").inputValue(),
    );

    await panel.getByRole("button", { name: "Close" }).click();
    await expect(statusChip(page, "Shared today")).toBeVisible();
  });

  test("is counted once the plan link is sent", async ({ page }) => {
    const sentShareData: unknown[] = [];
    await page.exposeFunction("webShare", (shareData: unknown) => {
      sentShareData.push(shareData);
    });
    await page.addInitScript("navigator.share = webShare");
    await openSavedHousehold(page);
    const panel = await openPanelWithPlanLink(page);
    const planLink = await panel.getByLabel("Plan link").inputValue();
    await panel.getByRole("button", { name: "Send…" }).click();
    await panel.getByRole("button", { name: "Close" }).click();
    await expect(statusChip(page, "Shared today")).toBeVisible();
    expect(sentShareData).toEqual([{ url: planLink }]);
  });

  test("is counted once the QR code is shown", async ({ page }) => {
    await openSavedHousehold(page);
    const panel = await openPanelWithPlanLink(page);
    await panel.getByRole("button", { name: "Show QR code" }).click();
    await expect(
      panel.getByRole("img", { name: "QR code of the plan link" }),
    ).toBeVisible();
    await expectAccessible(page);
    await panel.getByRole("button", { name: "Close" }).click();
    await expect(statusChip(page, "Shared today")).toBeVisible();
  });

  test("records the plan its link contains, though another tab has changed the plan since", async ({
    page,
    context,
  }) => {
    await openSavedHousehold(page);
    const panel = await openPanelWithPlanLink(page);
    const planLink = panel.getByLabel("Plan link");
    const linkBeforeChange = await planLink.inputValue();
    // Holds back the changed plan's link, which is usually made too soon to copy the earlier one first.
    await page.evaluate(`{
      const encrypt = crypto.subtle.encrypt.bind(crypto.subtle);
      crypto.subtle.encrypt = (...args) =>
        new Promise((resolve) => {
          globalThis.finishPlanLink = () => resolve(encrypt(...args));
        });
    }`);
    const otherTab = await context.newPage();
    await otherTab.goto("/");
    await saveMoreScenarios(otherTab, 1);
    await page.waitForFunction("globalThis.finishPlanLink");

    await panel.getByRole("button", { name: "Copy link" }).click();
    await expect(panel.getByText("Changed since: Scenario 2")).toBeVisible();
    await expect(planLink).toHaveValue(linkBeforeChange);

    await page.evaluate("finishPlanLink()");
    await expect(planLink).not.toHaveValue(linkBeforeChange);
  });

  test("isn't counted when a copy fails or a send is cancelled", async ({
    page,
  }) => {
    await page.addInitScript(`
      navigator.clipboard.writeText = () => Promise.reject(new DOMException("", "NotAllowedError"));
      navigator.share = () => Promise.reject(new DOMException("", "AbortError"));
    `);
    await openSavedHousehold(page);
    const panel = await openPanelWithPlanLink(page);
    await panel.getByRole("button", { name: "Copy link" }).click();
    await expect(
      panel.getByRole("button", { name: "Couldn't copy" }),
    ).toBeVisible();
    await panel.getByRole("button", { name: "Send…" }).click();
    await panel.getByRole("button", { name: "Close" }).click();
    await expect(statusChip(page, "Not shared yet")).toBeVisible();
  });
});

test.describe("the browser", () => {
  const persistRequestCounterScript = (storageProtected: boolean) => `
    globalThis.persistRequests = 0;
    navigator.storage.persisted = () => Promise.resolve(${String(storageProtected)});
    navigator.storage.persist = () => {
      persistRequests++;
      return Promise.resolve(${String(storageProtected)});
    };
  `;

  test("is asked to protect the plan after setup", async ({ page }) => {
    await page.addInitScript(persistRequestCounterScript(false));
    await setUpHousehold(page);
    await expect(statusChip(page, "Not shared yet")).toBeVisible();
    expect(await page.evaluate("persistRequests")).toBe(1);
  });

  test("is asked again when the plan is shared", async ({ page }) => {
    await page.addInitScript(persistRequestCounterScript(false));
    await setUpHousehold(page);
    await sharePlan(page);
    await expect(statusChip(page, "Shared today")).toBeVisible();
    expect(await page.evaluate("persistRequests")).toBe(2);
  });

  test("isn't asked when it already protects the plan", async ({ page }) => {
    await page.addInitScript(persistRequestCounterScript(true));
    await setUpHousehold(page);
    await sharePlan(page);
    await expect(statusChip(page, "Shared today")).toBeVisible();
    expect(await page.evaluate("persistRequests")).toBe(0);
  });
});

test.describe("the status chip", () => {
  // Regina is six hours behind UTC all year.
  test.use({ timezoneId: "America/Regina" });

  test("counts calendar days since the last share, on a page left open", async ({
    page,
  }) => {
    await page.clock.install({ time: new Date("2026-12-01T23:00:00-06:00") });
    await setUpHousehold(page);
    await sharePlan(page);
    await expect(statusChip(page, "Shared today")).toBeVisible();
    // Past midnight in Regina, though only two hours on and the same date in UTC.
    await page.clock.fastForward("02:00:00");
    await expect(statusChip(page, "Shared yesterday")).toBeVisible();
    await page.clock.fastForward("48:00:00");
    await expect(statusChip(page, "Shared 3 days ago")).toBeVisible();
  });

  test("counts the changes since the last share", async ({ page }) => {
    await openSavedHousehold(page);
    await sharePlan(page);
    await saveMoreScenarios(page, 2);
    await expect(
      statusChip(page, "Shared today · 2 changes since", "2 unshared changes"),
    ).toBeVisible();
  });

  test("counts nothing once a change is undone", async ({ page }) => {
    await openSavedHousehold(page);
    await sharePlan(page);
    const spending = sliderField(page, "Retirement spending");
    await openLevers(page);
    await spending.getByRole("button", { name: "Increase" }).click();
    await closeLevers(page);
    await expect(
      statusChip(page, "Shared today · 1 change since", "1 unshared change"),
    ).toBeVisible();
    await expectAccessible(page);
    await openLevers(page);
    await spending.getByRole("button", { name: "Decrease" }).click();
    await closeLevers(page);
    await expect(statusChip(page, "Shared today")).toBeVisible();
  });

  test("is amber until the plan is first shared", async ({ page }) => {
    await openSavedHousehold(page);
    await expect(statusChip(page, "Not shared yet")).toHaveCSS(
      "background-color",
      amber,
    );
    const panel = await openSharePanel(page);
    await setPassphrase(panel);
    await copyPlanLinkAndClose(panel);
    // The chip has the focus once the panel closes, which changes its colour. A reload takes the focus away.
    await page.reload();
    await expect(statusChip(page, "Shared today")).not.toHaveCSS(
      "background-color",
      amber,
    );
  });
});

test.describe("the status box", () => {
  test.use({ timezoneId: "America/Regina" });

  test("says when the plan was last shared and first changed since, and what changed", async ({
    page,
  }) => {
    await page.clock.install({ time: new Date("2026-12-01T12:00:00-06:00") });
    await setUpHousehold(page);
    const panel = await openPanelWithPlanLink(page);
    await expect(panel.getByText("Not shared yet.")).toBeVisible();
    await panel.getByRole("button", { name: "Copy link" }).click();
    await expect(
      panel.getByText("Last shared: today (Dec 1, 2026)"),
    ).toBeVisible();
    await expect(panel.getByText("Changed since")).toHaveCount(0);
    await panel.getByRole("button", { name: "Close" }).click();

    await page.clock.fastForward("48:00:00");
    await openLevers(page);
    await sliderField(page, "Retirement spending")
      .getByRole("button", { name: "Increase" })
      .click();
    await closeLevers(page);
    await page.clock.fastForward("24:00:00");
    await statusChip(
      page,
      "Shared 3 days ago · 1 change since",
      "1 unshared change",
    ).click();
    await expect(
      panel.getByText("Last shared: 3 days ago (Dec 1, 2026)"),
    ).toBeVisible();
    await expect(
      panel.getByText("First change since last share: yesterday (Dec 3, 2026)"),
    ).toBeVisible();
    await expect(panel.getByText("Changed since: Scenario 1")).toBeVisible();
    await expectAccessible(page);
  });

  test("dates a share the day the plan link is copied, in a panel left open overnight", async ({
    page,
  }) => {
    await page.clock.install({ time: new Date("2026-12-01T12:00:00-06:00") });
    await setUpHousehold(page);
    const panel = await openPanelWithPlanLink(page);
    const planLink = panel.getByLabel("Plan link");
    const linkMadeYesterday = await planLink.inputValue();
    await page.clock.fastForward("24:00:00");
    await expect(planLink).not.toHaveValue(linkMadeYesterday);
    await panel.getByRole("button", { name: "Copy link" }).click();
    await expect(
      panel.getByText("Last shared: today (Dec 2, 2026)"),
    ).toBeVisible();
  });

  test("is amber until the plan is first shared", async ({ page }) => {
    await openSavedHousehold(page);
    const panel = await openPanelWithPlanLink(page);
    const statusBox = panel.getByRole("alert");
    await expect(statusBox).toHaveCSS("background-color", paleAmber);
    await panel.getByRole("button", { name: "Copy link" }).click();
    await expect(statusBox).not.toHaveCSS("background-color", paleAmber);
  });
});

test.describe("the sharing banner", () => {
  test.use({ timezoneId: "America/Regina" });

  test("shows until the plan is first shared", async ({ page }) => {
    await openSavedHousehold(page);
    const banner = page.getByText(
      "The plan is only in this browser. Share it to make a backup.",
    );
    await expect(banner).toBeVisible();
    await expectAccessible(page);
    const panel = await openSharePanel(page);
    await setPassphrase(panel);
    await copyPlanLinkAndClose(panel);
    await expect(statusChip(page, "Shared today")).toBeVisible();
    await expect(banner).toBeHidden();
  });

  test('opens the "Share the plan" panel', async ({ page }) => {
    await openSavedHousehold(page);
    await page.getByRole("button", { name: "Share", exact: true }).click();
    await expect(sharePanel(page)).toBeVisible();
  });

  test("says when the first unshared change was made, once that's more than 7 days ago", async ({
    page,
  }) => {
    await page.clock.install({ time: new Date("2026-12-01T12:00:00-06:00") });
    await setUpHousehold(page);
    await sharePlan(page);
    // A day later than the share, so the banner's date is the change's.
    await page.clock.fastForward("24:00:00");
    await openLevers(page);
    await sliderField(page, "Retirement spending")
      .getByRole("button", { name: "Increase" })
      .click();
    await closeLevers(page);
    // In milliseconds, since each part of the clock's "hh:mm:ss" stops at 59.
    await page.clock.fastForward(8 * 86_400_000);
    await expect(
      page.getByText("Changes since Dec 2 aren't backed up yet."),
    ).toBeVisible();
    await expectAccessible(page);
  });
});

test.describe("removing the plan", () => {
  test.use({ timezoneId: "America/Regina" });

  test("goes back to the start screen", async ({ page }) => {
    await openSavedHousehold(page);
    await openSharePanel(page);
    const dialog = await openRemoveDialog(page);
    await dialog.getByRole("button", { name: "Remove" }).click();
    await expect(
      page.getByRole("button", { name: "Set up the household" }),
    ).toBeEnabled();
    await expectAccessible(page);
  });

  test("needs no warning once the plan is shared", async ({ page }) => {
    await openSavedHousehold(page);
    const panel = await openPanelWithPlanLink(page);
    await panel.getByRole("button", { name: "Copy link" }).click();
    await expect(panel.getByRole("button", { name: "Copied" })).toBeVisible();
    const dialog = await openRemoveDialog(page);
    await expect(
      dialog.getByText(
        "This deletes the household and its 1 saved scenario from this browser. Other devices and links already sent will keep their copies.",
      ),
    ).toBeVisible();
    await expect(dialog.getByRole("alert")).toHaveCount(0);
    await expect(
      dialog.getByRole("button", { name: "Share first" }),
    ).toHaveCount(0);
    await expectAccessible(page);
    await dialog.getByRole("button", { name: "Remove" }).click();
    await expect(
      page.getByRole("button", { name: "Set up the household" }),
    ).toBeEnabled();
  });

  test("warns that a plan never shared will be lost", async ({ page }) => {
    await openSavedHousehold(page);
    await openSharePanel(page);
    const dialog = await openRemoveDialog(page);
    await expect(
      dialog.getByText("The plan has never been shared, so it'll be lost."),
    ).toBeVisible();
    await expectAccessible(page);
  });

  test("mentions no links already sent for a plan never shared", async ({
    page,
  }) => {
    await openSavedHousehold(page);
    await openSharePanel(page);
    const dialog = await openRemoveDialog(page);
    await expect(dialog.getByText("This deletes the household")).toBeVisible();
    await expect(dialog.getByText("links already sent")).toHaveCount(0);
  });

  test('leads from "Share first" to the next step of sharing', async ({
    page,
  }) => {
    await openSavedHousehold(page);
    const panel = await openSharePanel(page);
    const dialog = await openRemoveDialog(page);
    const shareFirstButton = dialog.getByRole("button", {
      name: "Share first",
    });
    await shareFirstButton.click();
    await expect(dialog).toBeHidden();
    await expect(panel.getByLabel("Passphrase")).toBeFocused();

    await setPassphrase(panel);
    await openRemoveDialog(page);
    await shareFirstButton.click();
    await expect(dialog).toBeHidden();
    await expect(
      panel.getByRole("button", { name: "Copy link" }),
    ).toBeFocused();
  });

  test("warns of the changes since the last share", async ({ page }) => {
    await page.clock.install({ time: new Date("2026-12-01T12:00:00-06:00") });
    await setUpHousehold(page);
    await sharePlan(page);
    // A day later than the share, so the warning's date is the change's.
    await page.clock.fastForward("24:00:00");
    await page.getByRole("button", { name: "New scenario" }).click();
    await scenarioNameField(page).press("Enter");
    await statusChip(
      page,
      "Shared yesterday · 1 change since",
      "1 unshared change",
    ).click();
    const dialog = await openRemoveDialog(page);
    await expect(
      dialog.getByText(
        "Changes since Dec 2 aren't in any link, so they'll be lost.",
      ),
    ).toBeVisible();
    await expect(
      dialog.getByRole("button", { name: "Share first" }),
    ).toBeVisible();
    await expectAccessible(page);
  });

  test("says how many saved scenarios go", async ({ page }) => {
    await openSavedHousehold(page);
    await saveMoreScenarios(page, 2);
    await openSharePanel(page);
    const dialog = await openRemoveDialog(page);
    await expect(dialog.getByText("its 3 saved scenarios")).toBeVisible();
  });

  test('is called off by "Cancel"', async ({ page }) => {
    await openSavedHousehold(page);
    const panel = await openSharePanel(page);
    const dialog = await openRemoveDialog(page);
    await dialog.getByRole("button", { name: "Cancel" }).click();
    await expect(dialog).toBeHidden();
    await panel.getByRole("button", { name: "Close" }).click();
    await expect(page.getByRole("tab", { name: "Scenario 1" })).toBeVisible();
  });
});

// The theme's warning colour, #ffa726.
const amber = "rgb(255, 167, 38)";

// The tint of it that MUI gives a warning's box.
const paleAmber = "rgb(255, 247, 237)";

// Once there are unshared changes, a phone's chip leaves out the last share, so the scenario tabs have room.
const statusChip = (page: Page, status: string, statusOnPhone = status) =>
  page.getByRole("button", {
    name: isPhone(page) ? statusOnPhone : status,
    exact: true,
  });

// From the workspace, sets the passphrase, and gives back the "Share the plan" panel, showing the plan link.
async function openPanelWithPlanLink(page: Page, passphrase?: string) {
  const panel = await openSharePanel(page);
  await setPassphrase(panel, passphrase);
  return panel;
}

// Sets the passphrase in the "Share the plan" panel, up to its plan link.
async function setPassphrase(
  panel: Locator,
  passphrase = "a fictional passphrase",
) {
  await panel.getByLabel("Passphrase").fill(passphrase);
  await panel.getByRole("button", { name: "Set passphrase" }).click();
  await expect(panel.getByLabel("Plan link")).toBeVisible();
}

// From the workspace and back to it, sets the passphrase and shares the plan by copying the plan link.
async function sharePlan(page: Page) {
  await copyPlanLinkAndClose(await openPanelWithPlanLink(page));
}

async function copyPlanLinkAndClose(panel: Locator) {
  await panel.getByRole("button", { name: "Copy link" }).click();
  await panel.getByRole("button", { name: "Close" }).click();
}

// Adds copies of the household's scenario to the stored plan, each with an id like the planner's own, and reloads.
async function saveMoreScenarios(page: Page, count: number) {
  await page.evaluate(`{
    const storedPlan = JSON.parse(localStorage.getItem("plan"));
    const [scenario] = storedPlan.plan.scenarios;
    for (let i = 0; i < ${String(count)}; i++)
      storedPlan.plan.scenarios.push({ ...scenario, id: crypto.randomUUID(), name: "Scenario " + (i + 2) });
    localStorage.setItem("plan", JSON.stringify(storedPlan));
  }`);
  await page.reload();
}

// Opens the "Share the plan" panel from the status chip, and gives it back.
async function openSharePanel(page: Page) {
  await page.getByRole("button", { name: "Not shared yet" }).click();
  return sharePanel(page);
}

// From the "Share the plan" panel, opens the "Remove the plan from this browser?" dialog, and gives it back.
async function openRemoveDialog(page: Page) {
  await sharePanel(page)
    .getByRole("button", { name: "Remove the plan from this browser" })
    .click();
  return page.getByRole("dialog", {
    name: "Remove the plan from this browser?",
  });
}

const sharePanel = (page: Page) =>
  page.getByRole("dialog", { name: "Share the plan" });
