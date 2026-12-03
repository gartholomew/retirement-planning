import type { Page } from "@playwright/test";
import {
  expect,
  expectAccessible,
  test,
  waitForAnimations,
} from "@e2e/fixtures";

test.describe("the levers, in the example household,", () => {
  test("change whether the money lasts as retirement spending is dragged", async ({
    page,
  }) => {
    const levers = await exampleHouseholdLevers(page);
    // Retiring in 2030, Alex leaves enough to last on the example's $60,000 of retirement spending, but not on the
    // most the planner allows, $150,000.
    await levers
      .getByRole("textbox", { name: "Alex's retirement date" })
      .fill("2030");
    await expect(page.getByText("Yup.", { exact: true })).toBeVisible();

    const spending = levers.getByRole("group", { name: "Retirement spending" });
    const thumb = await spending.getByRole("slider").boundingBox();
    const panel = await levers.boundingBox();
    if (!thumb || !panel) throw new Error("The levers aren't on screen");
    const thumbMiddle = thumb.y + thumb.height / 2;
    await page.mouse.move(thumb.x + thumb.width / 2, thumbMiddle);
    await page.mouse.down();
    // To the panel's edge, past the slider's end.
    await page.mouse.move(panel.x + panel.width - 1, thumbMiddle, {
      steps: 20,
    });
    await page.mouse.up();

    await expect(spending.getByRole("textbox")).toHaveValue("$150,000");
    await expect(page.getByText("Nope.", { exact: true })).toBeVisible();
    await expectAccessible(page);
  });

  test("stop a retirement date's up button at the year the person turns 70", async ({
    page,
  }) => {
    const levers = await exampleHouseholdLevers(page);
    const retirementDate = levers.getByRole("group", {
      name: "Alex's retirement date",
    });
    const increase = retirementDate.getByRole("button", { name: "Increase" });
    // The example has Alex, born in 1985, retire in 2050.
    for (let year = 2050; year < 2055; year++) await increase.click();
    await expect(retirementDate.getByRole("textbox")).toHaveValue("2055");
    await expect(retirementDate.getByText("Turns 70 that year")).toBeVisible();
    await expect(increase).toBeDisabled();
  });

  test("refuse a typed retirement date past its limits", async ({ page }) => {
    const levers = await exampleHouseholdLevers(page);
    const retirementDate = levers.getByRole("group", {
      name: "Alex's retirement date",
    });
    await retirementDate.getByRole("textbox").fill("2056");
    // The earliest is 2027, the year after the example's balance date in 2026. The latest is 2055, the year Alex, born
    // in 1985, turns 70.
    await expect(retirementDate.getByText("From 2027 to 2055")).toBeVisible();
    await expectAccessible(page);
  });

  test("refuse a blank retirement spending, and one below zero, in the planner's words", async ({
    page,
  }) => {
    const levers = await exampleHouseholdLevers(page);
    const spending = levers.getByRole("group", { name: "Retirement spending" });
    await spending.getByRole("textbox").fill("");
    await expect(spending.getByText("Enter a number")).toBeVisible();
    // The scenario schema refuses spending below $0 before its limits are checked. The refusal still reads as the
    // limits, which are the same for every household.
    await spending.getByRole("textbox").fill("-1");
    await expect(spending.getByText("From $30,000 to $150,000")).toBeVisible();
    await expectAccessible(page);
  });

  test("keep their changes out of local storage", async ({ page }) => {
    const levers = await exampleHouseholdLevers(page);
    const spending = levers.getByRole("group", { name: "Retirement spending" });
    await spending.getByRole("button", { name: "Increase" }).click();
    // The example's $60,000, one step up.
    await expect(spending.getByRole("textbox")).toHaveValue("$61,000");
    expect(await page.evaluate(() => localStorage.length)).toBe(0);
  });
});

// Opens the example household and gives back its levers: the left panel, or below MUI's md breakpoint, 900px, the
// bottom sheet.
async function exampleHouseholdLevers(page: Page) {
  await page.goto("/");
  await page
    .getByRole("button", { name: "Explore the example household" })
    .click();
  if ((page.viewportSize()?.width ?? 0) >= 900)
    return page.getByRole("complementary", { name: "Levers" });
  await page.getByRole("button", { name: "Levers" }).click();
  // The sheet slides up, so a lever is where it stays only once the sheet stops.
  await waitForAnimations(page);
  return page.getByRole("dialog", { name: "Levers" });
}
