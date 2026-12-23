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
    const nameField = page.getByRole("textbox", { name: "Scenario name" });
    await expect(nameField).toHaveValue("Scenario 2");

    const otherTab = await openAnotherTab(page);
    await otherTab.getByRole("tab", { name: "Scenario 2" }).click();
    await otherTab.getByRole("tab", { name: "Scenario 2" }).press("Enter");
    await otherTab.getByRole("menuitem", { name: "Delete…" }).click();
    await otherTab.getByRole("button", { name: "Delete" }).click();
    await expect(nameField).toBeHidden();
    await expect(page.getByRole("tab")).toHaveText(["Scenario 1"]);
  });

  test("leaves setup for the plan another tab sets up, and shows the start screen once that's removed", async ({
    page,
  }) => {
    await page.goto("/");
    const setUpButton = page.getByRole("button", {
      name: "Set up the household",
    });
    await setUpButton.click();
    await expect(
      page.getByRole("group", { name: "First person" }),
    ).toBeVisible();

    const otherTab = await page.context().newPage();
    await setUpHousehold(otherTab);
    await expect(page.getByRole("tab", { name: "Scenario 1" })).toBeVisible();
    await expectAccessible(page);

    await otherTab.evaluate(() => {
      localStorage.removeItem("plan");
    });
    await expect(setUpButton).toBeVisible();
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
