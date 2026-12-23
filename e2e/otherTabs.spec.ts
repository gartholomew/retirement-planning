import type { Page } from "@playwright/test";
import {
  expect,
  expectAccessible,
  openLevers,
  openSavedHousehold,
  setUpHousehold,
  test,
} from "@e2e/fixtures";

test.describe("a tab opened earlier", () => {
  test("keeps another tab's edit when it makes its own", async ({ page }) => {
    await openSavedHousehold(page);
    const otherTab = await openAnotherTab(page);
    await openLevers(otherTab);
    await retirementSpending(otherTab).fill("72000");

    await openLevers(page);
    await expect(retirementSpending(page)).toHaveValue("$72,000");
    await inflation(page).fill("3");
    await expectAccessible(page);

    for (const tab of [page, otherTab]) {
      await tab.reload();
      await openLevers(tab);
      await expect(retirementSpending(tab)).toHaveValue("$72,000");
      await expect(inflation(tab)).toHaveValue("3%");
    }
  });

  test("shows another tab's edit in place of a refused value", async ({
    page,
  }) => {
    await openSavedHousehold(page);
    await openLevers(page);
    await retirementSpending(page).fill("");
    // The field keeps what's typed in it until it loses the focus.
    await retirementSpending(page).blur();
    await expect(page.getByText("Enter a number")).toBeVisible();

    const otherTab = await openAnotherTab(page);
    await openLevers(otherTab);
    await retirementSpending(otherTab).fill("72000");
    await expect(retirementSpending(page)).toHaveValue("$72,000");
    await expect(page.getByText("Enter a number")).toBeHidden();
  });

  test("closes the name field of a scenario another tab deletes", async ({
    page,
  }) => {
    await openSavedHousehold(page);
    await page.getByRole("button", { name: "New scenario" }).click();
    await expect(nameField(page)).toHaveValue("Scenario 2");

    await deleteScenario(await openAnotherTab(page), "Scenario 2");
    await expect(nameField(page)).toBeHidden();
    await expect(page.getByRole("tab")).toHaveText(["Scenario 1"]);
  });

  test("shows another tab's rename in an open name field", async ({ page }) => {
    await openSavedHousehold(page);
    await page.getByRole("button", { name: "New scenario" }).click();
    await expect(nameField(page)).toHaveValue("Scenario 2");

    const otherTab = await openAnotherTab(page);
    await chooseFromTabMenu(otherTab, "Scenario 2", "Rename");
    await nameField(otherTab).fill("Retire early");
    await nameField(otherTab).press("Enter");
    await expect(nameField(page)).toHaveValue("Retire early");
  });

  test("forgets a deletion it was asking about once another tab leaves only that scenario", async ({
    page,
  }) => {
    await openSavedHousehold(page);
    await chooseFromTabMenu(page, "Scenario 1", "Duplicate");
    await chooseFromTabMenu(page, "Scenario 1", "Delete…");
    const dialog = page.getByRole("dialog");
    await expect(dialog).toBeVisible();

    const otherTab = await openAnotherTab(page);
    await deleteScenario(otherTab, "Scenario 1 (copy)");
    await expect(dialog).toBeHidden();
    // A second scenario makes the first one deletable again.
    await otherTab.getByRole("button", { name: "New scenario" }).click();
    await expect(page.getByRole("tab")).toHaveText([
      "Scenario 1",
      "Scenario 2",
    ]);
    await expect(dialog).toBeHidden();
  });

  test("says when another tab's plan is from a newer version of the planner", async ({
    page,
  }) => {
    await openSavedHousehold(page);
    await expect(page.getByRole("tab", { name: "Scenario 1" })).toBeVisible();
    const otherTab = await openAnotherTab(page);
    await otherTab.evaluate(() => {
      localStorage.setItem("plan", JSON.stringify({ schemaVersion: 1_000 }));
    });
    await expect(page.getByRole("alert")).toContainText("newer version");
    await expect(page.getByRole("button", { name: "Reload" })).toBeVisible();
    await expectAccessible(page);
  });

  test("leaves setup for the plan another tab sets up", async ({ page }) => {
    await page.goto("/");
    await page.getByRole("button", { name: "Set up the household" }).click();
    await expect(
      page.getByRole("group", { name: "First person" }),
    ).toBeVisible();

    await setUpHousehold(await openAnotherTab(page));
    await expect(page.getByRole("tab", { name: "Scenario 1" })).toBeVisible();
    await expectAccessible(page);
  });

  test("goes back to the start screen once another tab removes the plan set up here", async ({
    page,
  }) => {
    await setUpHousehold(page);
    await expect(page.getByRole("tab", { name: "Scenario 1" })).toBeVisible();

    const otherTab = await openAnotherTab(page);
    await otherTab.evaluate(() => {
      localStorage.removeItem("plan");
    });
    await expect(
      page.getByRole("button", { name: "Set up the household" }),
    ).toBeEnabled();
    await expectAccessible(page);
  });
});

async function openAnotherTab(page: Page) {
  const otherTab = await page.context().newPage();
  await otherTab.goto("/");
  return otherTab;
}

const retirementSpending = (page: Page) =>
  page.getByRole("group", { name: "Retirement spending" }).getByRole("textbox");

const inflation = (page: Page) =>
  page
    .getByRole("group", { name: "Inflation", exact: true })
    .getByRole("textbox");

const nameField = (page: Page) =>
  page.getByRole("textbox", { name: "Scenario name" });

// Opens the menu from the keyboard, which works only on the selected tab, so it selects the tab first.
async function chooseFromTabMenu(
  page: Page,
  scenarioName: string,
  menuItem: string,
) {
  const tab = page.getByRole("tab", { name: scenarioName, exact: true });
  if ((await tab.getAttribute("aria-selected")) !== "true") await tab.click();
  await tab.press("Enter");
  await page.getByRole("menuitem", { name: menuItem }).click();
}

async function deleteScenario(page: Page, scenarioName: string) {
  await chooseFromTabMenu(page, scenarioName, "Delete…");
  await page.getByRole("button", { name: "Delete" }).click();
}
