import type { Page } from "@playwright/test";
import { expect, expectAccessible, test } from "@e2e/fixtures";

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
});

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
