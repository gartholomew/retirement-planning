import type { Page } from "@playwright/test";
import {
  chooseFromScenarioTabMenu,
  expect,
  expectAccessible,
  openLevers,
  openSavedHousehold,
  scenarioNameField,
  setUpHousehold,
  sliderField,
  test,
} from "@e2e/fixtures";

test.describe("a browser tab opened earlier", () => {
  test("keeps another browser tab's edit when it makes its own", async ({
    page,
  }) => {
    await openSavedHousehold(page);
    const otherTab = await openAnotherTab(page);
    await openLevers(otherTab);
    await sliderFieldTextBox(otherTab, "Retirement spending").fill("72000");

    await openLevers(page);
    await expect(sliderFieldTextBox(page, "Retirement spending")).toHaveValue(
      "$72,000",
    );
    await sliderFieldTextBox(page, "Inflation").fill("3");
    await expectAccessible(page);

    for (const tab of [page, otherTab]) {
      await tab.reload();
      await openLevers(tab);
      await expect(sliderFieldTextBox(tab, "Retirement spending")).toHaveValue(
        "$72,000",
      );
      await expect(sliderFieldTextBox(tab, "Inflation")).toHaveValue("3%");
    }
  });

  test("shows another browser tab's edit in place of a refused value", async ({
    page,
  }) => {
    await openSavedHousehold(page);
    await openLevers(page);
    await sliderFieldTextBox(page, "Retirement spending").fill("");
    // The field keeps what's typed in it until it loses the focus.
    await sliderFieldTextBox(page, "Retirement spending").blur();
    await expect(page.getByText("Enter a number")).toBeVisible();

    const otherTab = await openAnotherTab(page);
    await openLevers(otherTab);
    await sliderFieldTextBox(otherTab, "Retirement spending").fill("72000");
    await expect(sliderFieldTextBox(page, "Retirement spending")).toHaveValue(
      "$72,000",
    );
    await expect(page.getByText("Enter a number")).toBeHidden();
  });

  test("closes the name field of a scenario another browser tab deletes", async ({
    page,
  }) => {
    await openSavedHousehold(page);
    await page.getByRole("button", { name: "New scenario" }).click();
    await expect(scenarioNameField(page)).toHaveValue("Scenario 2");

    await deleteScenario(await openAnotherTab(page), "Scenario 2");
    await expect(scenarioNameField(page)).toBeHidden();
    await expect(page.getByRole("tab")).toHaveText(["Scenario 1"]);
  });

  test("shows another browser tab's rename in an open name field", async ({
    page,
  }) => {
    await openSavedHousehold(page);
    await page.getByRole("button", { name: "New scenario" }).click();
    await expect(scenarioNameField(page)).toHaveValue("Scenario 2");

    const otherTab = await openAnotherTab(page);
    await chooseFromScenarioTabMenu(otherTab, "Scenario 2", "Rename");
    await scenarioNameField(otherTab).fill("Retire early");
    await scenarioNameField(otherTab).press("Enter");
    await expect(scenarioNameField(page)).toHaveValue("Retire early");
  });

  test("forgets a deletion it was asking about once another browser tab leaves only that scenario", async ({
    page,
  }) => {
    await openSavedHousehold(page);
    await chooseFromScenarioTabMenu(page, "Scenario 1", "Duplicate");
    await chooseFromScenarioTabMenu(page, "Scenario 1", "Delete…");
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

  test("says when another browser tab's plan is from a newer version of the planner", async ({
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

  test("leaves setup for the plan another browser tab sets up", async ({
    page,
  }) => {
    await page.goto("/");
    await page.getByRole("button", { name: "Set up the household" }).click();
    await expect(
      page.getByRole("group", { name: "First person" }),
    ).toBeVisible();

    await setUpHousehold(await openAnotherTab(page));
    await expect(page.getByRole("tab", { name: "Scenario 1" })).toBeVisible();
    await expect(scenarioNameField(page)).toBeHidden();
    await expectAccessible(page);
  });

  test("goes back to the start screen once another browser tab removes the plan set up here", async ({
    page,
  }) => {
    await setUpHousehold(page);
    await expect(page.getByRole("tab", { name: "Scenario 1" })).toBeVisible();

    await removePlanInAnotherTab(page);
    await expect(
      page.getByRole("button", { name: "Set up the household" }),
    ).toBeEnabled();
    await expectAccessible(page);
  });

  test("opens the example household with no scenario's name field open once another browser tab removes the plan set up here", async ({
    page,
  }) => {
    await setUpHousehold(page);
    await removePlanInAnotherTab(page);
    await page
      .getByRole("button", { name: "Explore the example household" })
      .click();
    await expect(
      page.getByRole("tab", { name: "Retire at 65", selected: true }),
    ).toBeVisible();
    await expect(scenarioNameField(page)).toBeHidden();
  });
});

async function openAnotherTab(page: Page) {
  const otherTab = await page.context().newPage();
  await otherTab.goto("/");
  return otherTab;
}

async function removePlanInAnotherTab(page: Page) {
  const otherTab = await openAnotherTab(page);
  await otherTab.evaluate(() => {
    localStorage.removeItem("plan");
  });
}

const sliderFieldTextBox = (page: Page, label: string) =>
  sliderField(page, label).getByRole("textbox");

async function deleteScenario(page: Page, scenarioName: string) {
  await chooseFromScenarioTabMenu(page, scenarioName, "Delete…");
  await page.getByRole("button", { name: "Delete" }).click();
}
