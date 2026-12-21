import type { Page } from "@playwright/test";
import { expect, expectAccessible, isPhone, test } from "@e2e/fixtures";

// Chrome lets the tab in use write to the clipboard, but Playwright's Chromium asks. Firefox has no such permission.
test.beforeEach(async ({ context, browserName }) => {
  if (browserName === "chromium")
    await context.grantPermissions(["clipboard-write"]);
});

test.describe('the "Share the plan" panel', () => {
  test("asks for the passphrase the first time only", async ({ page }) => {
    await setUpHousehold(page);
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
    await openPanelWithPlanLink(page, "a fictional passphrase");
    expect(
      await page.evaluate(() => JSON.stringify(localStorage)),
    ).not.toContain("a fictional passphrase");
  });

  test("refuses a passphrase under 12 characters", async ({ page }) => {
    await setUpHousehold(page);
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
    await setUpHousehold(page);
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
    await setUpHousehold(page);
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
    await page.goto("/");
    await page
      .getByRole("button", { name: "Explore the example household" })
      .click();
    await expect(page.getByRole("tab", { name: "Retire at 65" })).toBeVisible();
    await expect(
      page.getByRole("button", { name: "Not shared yet" }),
    ).toHaveCount(0);
  });

  test('has no "Send…" where the browser has no Web Share', async ({
    page,
  }) => {
    await page.addInitScript("delete Navigator.prototype.share");
    const panel = await openPanelWithPlanLink(page);
    await expect(panel.getByRole("button", { name: "Send…" })).toHaveCount(0);
  });
});

test.describe("a share", () => {
  test("is counted once the plan link is copied", async ({ page, context }) => {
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
    const panel = await openPanelWithPlanLink(page);
    const planLink = await panel.getByLabel("Plan link").inputValue();
    await panel.getByRole("button", { name: "Send…" }).click();
    await panel.getByRole("button", { name: "Close" }).click();
    await expect(statusChip(page, "Shared today")).toBeVisible();
    expect(sentShareData).toEqual([{ url: planLink }]);
  });

  test("isn't counted when a copy fails or a send is cancelled", async ({
    page,
  }) => {
    await page.addInitScript(`
      navigator.clipboard.writeText = () => Promise.reject(new DOMException("", "NotAllowedError"));
      navigator.share = () => Promise.reject(new DOMException("", "AbortError"));
    `);
    const panel = await openPanelWithPlanLink(page);
    await panel.getByRole("button", { name: "Copy link" }).click();
    await expect(
      panel.getByRole("button", { name: "Couldn't copy" }),
    ).toBeVisible();
    await panel.getByRole("button", { name: "Send…" }).click();
    await panel.getByRole("button", { name: "Close" }).click();
    await expect(statusChip(page, "Not shared yet")).toBeVisible();
  });

  test("leaves a change made while the plan link was being sent", async ({
    page,
  }) => {
    test.skip(
      isPhone(page),
      "On a phone, the levers' bottom sheet covers the status chip.",
    );
    await page.addInitScript(
      "navigator.share = () => new Promise((resolve) => { globalThis.finishSending = resolve; })",
    );
    const panel = await openPanelWithPlanLink(page);
    await panel.getByRole("button", { name: "Send…" }).click();
    await panel.getByRole("button", { name: "Close" }).click();
    const spending = page.getByRole("group", { name: "Retirement spending" });
    await spending.getByRole("button", { name: "Increase" }).click();
    // The household's $56,000, one step up.
    await expect(spending.getByRole("textbox")).toHaveValue("$57,000");
    await page.evaluate("finishSending()");
    await expect(statusChip(page, "Shared today")).toBeVisible();
    await expect(spending.getByRole("textbox")).toHaveValue("$57,000");
  });
});

test.describe("the status chip", () => {
  // Regina is six hours behind UTC all year.
  test.use({ timezoneId: "America/Regina" });

  test("counts calendar days since the last share, on a page left open", async ({
    page,
  }) => {
    await page.clock.install({ time: new Date("2026-12-01T23:00:00-06:00") });
    const panel = await openPanelWithPlanLink(page);
    await panel.getByRole("button", { name: "Copy link" }).click();
    await panel.getByRole("button", { name: "Close" }).click();
    await expect(statusChip(page, "Shared today")).toBeVisible();
    // Past midnight in Regina, though only two hours on and the same date in UTC.
    await page.clock.fastForward("02:00:00");
    await expect(statusChip(page, "Shared yesterday")).toBeVisible();
    await page.clock.fastForward("48:00:00");
    await expect(statusChip(page, "Shared 3 days ago")).toBeVisible();
  });

  test('reads "Shared today" when the clock is set back to before the last share', async ({
    page,
  }) => {
    await page.clock.setFixedTime(new Date("2026-12-03T12:00:00-06:00"));
    const panel = await openPanelWithPlanLink(page);
    await panel.getByRole("button", { name: "Copy link" }).click();
    await expect(panel.getByRole("button", { name: "Copied" })).toBeVisible();
    await page.clock.setFixedTime(new Date("2026-12-01T12:00:00-06:00"));
    await page.reload();
    await expect(statusChip(page, "Shared today")).toBeVisible();
  });
});

const statusChip = (page: Page, status: string) =>
  page.getByRole("button", { name: status });

// Sets up a household and its passphrase, and gives back the "Share the plan" panel, showing the plan link.
async function openPanelWithPlanLink(
  page: Page,
  passphrase = "a fictional passphrase",
) {
  await setUpHousehold(page);
  const panel = await openSharePanel(page);
  await panel.getByLabel("Passphrase").fill(passphrase);
  await panel.getByRole("button", { name: "Set passphrase" }).click();
  await expect(panel.getByLabel("Plan link")).toBeVisible();
  return panel;
}

// Opens the "Share the plan" panel from the status chip, and gives it back.
async function openSharePanel(page: Page) {
  await page.getByRole("button", { name: "Not shared yet" }).click();
  return page.getByRole("dialog", { name: "Share the plan" });
}

// Sets up a fictional household with only what setup requires, up to its workspace.
async function setUpHousehold(page: Page) {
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
