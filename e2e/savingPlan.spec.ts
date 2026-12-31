import type { Page } from "@playwright/test";
import {
  closeLevers,
  expect,
  expectAccessible,
  openExampleHousehold,
  openLevers,
  openPanelWithPlanLink,
  openSavedHousehold,
  setUpHousehold,
  sharePanel,
  sliderField,
  test,
} from "@e2e/fixtures";

test.describe("a browser with full storage", () => {
  test("keeps a change on screen, and warns until a later change is saved", async ({
    page,
  }) => {
    await openSavedHousehold(page);
    const leftAtEnd = page.getByText(/^Left at end/);
    const leftAtEndBefore = await leftAtEnd.innerText();
    await page.evaluate(fullStorageScript);

    await openLevers(page);
    const spending = sliderField(page, "Retirement spending");
    await spending.getByRole("textbox").fill("150000");
    await spending.getByRole("textbox").blur();
    await expect(spending.getByRole("textbox")).toHaveValue("$150,000");
    await expect(spending.getByRole("slider")).toHaveValue("150000");
    await expect(leftAtEnd).not.toHaveText(leftAtEndBefore);
    await closeLevers(page);
    await expect(saveWarningAskingForShare(page)).toBeVisible();
    // The share reminder's banner, which the save warning replaces.
    await expect(
      page.getByText("The plan is only in this browser"),
    ).toBeHidden();
    await expectAccessible(page);

    await page.evaluate("freeUpStorage()");
    await expect(saveWarningAskingForShare(page)).toBeVisible();
    await openLevers(page);
    await spending.getByRole("button", { name: "Decrease" }).click();
    await closeLevers(page);
    await expect(saveWarningAskingForShare(page)).toBeHidden();

    await page.reload();
    await openLevers(page);
    await expect(spending.getByRole("textbox")).toHaveValue("$149,000");
  });

  test("asks for a share only while the plan link doesn't have the latest plan", async ({
    page,
  }) => {
    await page.addInitScript(fullStorageScript);
    await setUpHousehold(page);
    await expect(saveWarningAskingForShare(page)).toBeVisible();
    await expectAccessible(page);

    const shareButton = page.getByRole("button", {
      name: "Share",
      exact: true,
    });
    await shareButton.click();
    const panel = sharePanel(page);
    await expect(panel).toBeVisible();
    await panel.getByRole("button", { name: "Close" }).click();

    await openPanelWithPlanLink(page);
    await panel.getByRole("button", { name: "Copy link" }).click();
    await panel.getByRole("button", { name: "Close" }).click();
    await expect(
      page.getByText("This browser can't save the plan.", { exact: true }),
    ).toBeVisible();
    await expect(shareButton).toBeHidden();
    await expectAccessible(page);

    await page.getByRole("button", { name: "New scenario" }).click();
    await expect(saveWarningAskingForShare(page)).toBeVisible();
    await expect(shareButton).toBeVisible();
  });

  test("doesn't try to save a refused value", async ({ page }) => {
    await openSavedHousehold(page);
    await page.evaluate(fullStorageScript);
    await openLevers(page);
    const spending = sliderField(page, "Retirement spending");
    await spending.getByRole("textbox").fill("200000");
    await expect(spending.getByText("From $30,000 to $150,000")).toBeVisible();
    await expect(saveWarningAskingForShare(page)).toBeHidden();
  });
});

test.describe("a browser that blocks storage", () => {
  test.beforeEach(async ({ page }) => {
    await page.addInitScript(`
      const refuseAccess = () => { throw new DOMException("", "SecurityError"); };
      Object.defineProperty(window, "localStorage", { get: refuseAccess });
      navigator.storage.persisted = async () => refuseAccess();
    `);
  });

  test("is warned about on the start screen", async ({ page }) => {
    await page.goto("/");
    await expect(blockedStorageWarning(page)).toBeVisible();
    await expectAccessible(page);
  });

  test("still opens the example household", async ({ page }) => {
    await openExampleHousehold(page);
    await openLevers(page);
    const spending = sliderField(page, "Retirement spending");
    await spending.getByRole("button", { name: "Increase" }).click();
    // The example's $60,000, one step up.
    await expect(spending.getByRole("textbox")).toHaveValue("$61,000");
    await closeLevers(page);
    await expect(page.getByText("Edits aren't saved.")).toBeVisible();
    await expect(saveWarningAskingForShare(page)).toBeHidden();
  });

  test("opens the workspace after setup, with the save warning", async ({
    page,
  }) => {
    await setUpHousehold(page);
    await expect(page.getByRole("tab", { name: "Scenario 1" })).toBeVisible();
    await expect(saveWarningAskingForShare(page)).toBeVisible();
    await expectAccessible(page);
  });
});

test("a browser that doesn't block storage shows no warning on the start screen", async ({
  page,
}) => {
  await page.goto("/");
  await expect(
    page.getByRole("button", { name: "Set up the household" }),
  ).toBeVisible();
  await expect(blockedStorageWarning(page)).toBeHidden();
});

// Refuses each save, as full storage does, until the page calls `freeUpStorage`.
const fullStorageScript = `{
  const setItem = Storage.prototype.setItem;
  Storage.prototype.setItem = () => {
    throw new DOMException("", "QuotaExceededError");
  };
  globalThis.freeUpStorage = () => {
    Storage.prototype.setItem = setItem;
  };
}`;

const saveWarningAskingForShare = (page: Page) =>
  page.getByText(
    "This browser can't save the plan. Share it before closing this page to keep the latest version.",
  );

const blockedStorageWarning = (page: Page) =>
  page.getByText(
    "This browser is blocking storage, so it can't open or save a plan.",
  );
