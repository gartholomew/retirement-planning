import type { Page } from "@playwright/test";
import {
  closeLevers,
  expect,
  expectAccessible,
  isPhone,
  openSavedHousehold,
  openLevers,
  test,
} from "@e2e/fixtures";

// The household starts with one scenario, "Scenario 1". The household spends $56,000 a year while working.
test.beforeEach(async ({ page }) => {
  await openSavedHousehold(page);
});

test.describe("the scenario tabs", () => {
  test("show each scenario's own levers, after a reload too", async ({
    page,
  }) => {
    const spending = retirementSpending(page).getByRole("textbox");
    await openLevers(page);
    await spending.fill("60000");
    await closeLevers(page);
    await chooseFromTabMenu(page, "Scenario 1", "Duplicate");
    await openLevers(page);
    await expect(spending).toHaveValue("$60,000");
    await spending.fill("72000");
    await closeLevers(page);
    await scenarioTab(page, "Scenario 1").click();
    await openLevers(page);
    await expect(spending).toHaveValue("$60,000");

    await page.reload();
    await openLevers(page);
    await expect(spending).toHaveValue("$60,000");
    await closeLevers(page);
    await scenarioTab(page, "Scenario 1 (copy)").click();
    await openLevers(page);
    await expect(spending).toHaveValue("$72,000");
  });

  test("leave a refused value behind when another scenario is selected", async ({
    page,
  }) => {
    await chooseFromTabMenu(page, "Scenario 1", "Duplicate");
    const investmentReturn = page.getByRole("group", {
      name: "Investment return",
    });
    await openLevers(page);
    for (const field of [retirementSpending(page), investmentReturn]) {
      await field.getByRole("textbox").fill("");
      await expect(field.getByText("Enter a number")).toBeVisible();
    }
    await closeLevers(page);
    await scenarioTab(page, "Scenario 1").click();
    await openLevers(page);
    for (const field of [retirementSpending(page), investmentReturn])
      await expect(field.getByText("Enter a number")).toBeHidden();
  });

  test("keep a group of levers folded when another scenario is selected", async ({
    page,
  }) => {
    test.skip(
      isPhone(page),
      "On a phone, the levers' bottom sheet unfolds every group each time it opens.",
    );
    await chooseFromTabMenu(page, "Scenario 1", "Duplicate");
    const assumptions = page.getByRole("button", { name: "Assumptions" });
    await assumptions.click();
    await scenarioTab(page, "Scenario 1").click();
    await expect(assumptions).toHaveAttribute("aria-expanded", "false");
  });
});

test.describe("a scenario tab's menu", () => {
  test("opens from the arrow of a tab that isn't selected", async ({
    page,
  }) => {
    await chooseFromTabMenu(page, "Scenario 1", "Duplicate");
    await openTabMenu(page, "Scenario 1");
    await expect(page.getByRole("menu")).toBeVisible();
  });

  test("selects the scenario whose arrow opened it", async ({ page }) => {
    await chooseFromTabMenu(page, "Scenario 1", "Duplicate");
    await openTabMenu(page, "Scenario 1");
    await page.keyboard.press("Escape");
    await expect(selectedTab(page)).toHaveText("Scenario 1");
  });

  test("opens from the keyboard, on the selected tab", async ({ page }) => {
    await scenarioTab(page, "Scenario 1").press("Enter");
    await expect(page.getByRole("menu")).toBeVisible();
  });

  test("duplicates the scenario", async ({ page }) => {
    await chooseFromTabMenu(page, "Scenario 1", "Duplicate");
    await expect(page.getByRole("tab")).toHaveText([
      "Scenario 1",
      "Scenario 1 (copy)",
    ]);
    await expectAccessible(page);
  });

  test("switches to the scenario's copy", async ({ page }) => {
    await chooseFromTabMenu(page, "Scenario 1", "Duplicate");
    await expect(selectedTab(page)).toHaveText("Scenario 1 (copy)");
    await expect(selectedTab(page)).toBeFocused();
  });

  test("makes one copy from a double-click", async ({ page }) => {
    await openTabMenu(page, "Scenario 1");
    await page.getByRole("menuitem", { name: "Duplicate" }).dblclick();
    await expect(page.getByRole("tab")).toHaveText([
      "Scenario 1",
      "Scenario 1 (copy)",
    ]);
  });

  test("asks before it deletes the scenario", async ({ page }) => {
    await chooseFromTabMenu(page, "Scenario 1", "Duplicate");
    await chooseFromTabMenu(page, "Scenario 1", "Delete…");
    await expect(
      page.getByRole("dialog", { name: 'Delete "Scenario 1"?' }),
    ).toBeVisible();
    await expectAccessible(page);
  });

  test("leaves the scenario when its deletion is cancelled", async ({
    page,
  }) => {
    await chooseFromTabMenu(page, "Scenario 1", "Duplicate");
    await chooseFromTabMenu(page, "Scenario 1", "Delete…");
    await page.getByRole("button", { name: "Cancel" }).click();
    await expect(page.getByRole("dialog")).toBeHidden();
    await expect(page.getByRole("tab")).toHaveText([
      "Scenario 1",
      "Scenario 1 (copy)",
    ]);
  });

  test("deletes the scenario", async ({ page }) => {
    await chooseFromTabMenu(page, "Scenario 1", "Duplicate");
    await chooseFromTabMenu(page, "Scenario 1", "Delete…");
    await page.getByRole("button", { name: "Delete" }).click();
    await expect(page.getByRole("tab")).toHaveText(["Scenario 1 (copy)"]);
  });

  test("switches to the scenario after the deleted one", async ({ page }) => {
    await chooseFromTabMenu(page, "Scenario 1", "Duplicate");
    await chooseFromTabMenu(page, "Scenario 1", "Delete…");
    await page.getByRole("button", { name: "Delete" }).click();
    await expect(selectedTab(page)).toHaveText("Scenario 1 (copy)");
    await expect(selectedTab(page)).toBeFocused();
  });

  test("switches to the scenario before the deleted one when none comes after it", async ({
    page,
  }) => {
    await chooseFromTabMenu(page, "Scenario 1", "Duplicate");
    await chooseFromTabMenu(page, "Scenario 1 (copy)", "Delete…");
    await page.getByRole("button", { name: "Delete" }).click();
    await expect(selectedTab(page)).toHaveText("Scenario 1");
  });

  test("doesn't delete the only scenario", async ({ page }) => {
    await openTabMenu(page, "Scenario 1");
    await expect(
      page.getByRole("menuitem", { name: "Delete…" }),
    ).toBeDisabled();
  });
});

test.describe("a scenario's name field", () => {
  test("saves the new name with Enter", async ({ page }) => {
    await chooseFromTabMenu(page, "Scenario 1", "Rename");
    await expect(nameField(page)).toHaveValue("Scenario 1");
    await expectAccessible(page);
    await nameField(page).fill("Retire early");
    await nameField(page).press("Enter");
    await expect(nameField(page)).toBeHidden();
    await expect(selectedTab(page)).toHaveText("Retire early");
    await expect(selectedTab(page)).toBeFocused();
  });

  test("saves the new name with a click outside it", async ({ page }) => {
    await clickOutsideNameField(page, "Retire early");
    await expect(nameField(page)).toBeHidden();
    await expect(selectedTab(page)).toHaveText("Retire early");
  });

  test("keeps a click outside it from pressing anything", async ({ page }) => {
    await clickOutsideNameField(page, "Retire early");
    await expect(page.getByRole("dialog")).toBeHidden();
  });

  test("keeps the old name with Escape", async ({ page }) => {
    await chooseFromTabMenu(page, "Scenario 1", "Rename");
    // A name no other test types, so Firefox has nothing to suggest. Firefox suggests names that earlier tests saved. While its list of suggestions is open, the first Escape closes only the list.
    await nameField(page).fill("Work longer");
    await nameField(page).press("Escape");
    await expect(nameField(page)).toBeHidden();
    await expect(selectedTab(page)).toHaveText("Scenario 1");
    await expect(selectedTab(page)).toBeFocused();
  });

  test("stays open when Escape only closes an input method's suggestions", async ({
    page,
  }) => {
    await chooseFromTabMenu(page, "Scenario 1", "Rename");
    await nameField(page).dispatchEvent("keydown", {
      key: "Escape",
      isComposing: true,
    });
    await expect(nameField(page)).toBeFocused();
  });

  test("stays open when the window loses the focus", async ({ page }) => {
    await chooseFromTabMenu(page, "Scenario 1", "Rename");
    // What a browser sends as the window loses the focus. The field is still the page's active element.
    await nameField(page).dispatchEvent("focusout");
    await expect(nameField(page)).toBeFocused();
  });

  test('stays open after a double-click on "Rename"', async ({ page }) => {
    await openTabMenu(page, "Scenario 1");
    await page.getByRole("menuitem", { name: "Rename" }).dblclick();
    await expect(nameField(page)).toBeFocused();
  });
});

test.describe('the "New scenario" button', () => {
  test("adds a scenario with its name selected for typing", async ({
    page,
  }) => {
    await page.getByRole("button", { name: "New scenario" }).click();
    await expect(nameField(page)).toHaveValue("Scenario 2");
    await expect(nameField(page)).toBeFocused();
    await expectAccessible(page);
    // Typed over the selected name.
    await page.keyboard.type("Retire early");
    await page.keyboard.press("Enter");
    await expect(selectedTab(page)).toHaveText("Retire early");
    await expect(page.getByRole("tab")).toHaveText([
      "Scenario 1",
      "Retire early",
    ]);
  });

  test("starts the scenario fresh, not from the one on screen", async ({
    page,
  }) => {
    const spending = retirementSpending(page).getByRole("textbox");
    await openLevers(page);
    await spending.fill("72000");
    await closeLevers(page);
    await page.getByRole("button", { name: "New scenario" }).click();
    // Saves the suggested name, since a click while the name field is open only closes it.
    await nameField(page).press("Enter");
    await openLevers(page);
    // The household's spending while working.
    await expect(spending).toHaveValue("$56,000");
  });
});

const nameField = (page: Page) =>
  page.getByRole("textbox", { name: "Scenario name" });

const scenarioTab = (page: Page, name: string) =>
  page.getByRole("tab", { name, exact: true });

const selectedTab = (page: Page) => page.getByRole("tab", { selected: true });

const retirementSpending = (page: Page) =>
  page.getByRole("group", { name: "Retirement spending" });

// Adds a scenario, types a name for it, and clicks a button that opens a dialog when nothing is over it.
async function clickOutsideNameField(page: Page, typedName: string) {
  // Opens the field with "New scenario", since the tab's menu could take the click as it fades out.
  await page.getByRole("button", { name: "New scenario" }).click();
  await nameField(page).fill(typedName);
  await page
    .getByRole("button", { name: isPhone(page) ? "Levers" : "Year by year" })
    // Forced, since Playwright doesn't click a button it finds something over.
    .click({ force: true });
}

// Opens a tab's menu from its arrow, the only picture in the tab.
async function openTabMenu(page: Page, scenarioName: string) {
  await waitForTabsToStopScrolling(page);
  await scenarioTab(page, scenarioName).locator("svg").click();
}

// On a phone, the tabs scroll to the one just selected. The scroll ends so slowly that Playwright takes it for finished,
// and scrolls the tabs back to reach the arrow. The scroll's last frame then moves the tabs under the click.
// `finishAnimations` doesn't see this scroll, since MUI runs it from script.
async function waitForTabsToStopScrolling(page: Page) {
  await page.getByRole("tablist").evaluate(async (tabList) => {
    let tabListX = tabList.getBoundingClientRect().x;
    let framesWithoutMoving = 0;
    // A tenth of a second at 60 frames a second, in which a scroll that isn't over moves the tabs.
    while (framesWithoutMoving < 6) {
      await new Promise(requestAnimationFrame);
      const newTabListX = tabList.getBoundingClientRect().x;
      framesWithoutMoving =
        newTabListX === tabListX ? framesWithoutMoving + 1 : 0;
      tabListX = newTabListX;
    }
  });
}

async function chooseFromTabMenu(
  page: Page,
  scenarioName: string,
  menuItem: string,
) {
  await openTabMenu(page, scenarioName);
  await page.getByRole("menuitem", { name: menuItem }).click();
}
