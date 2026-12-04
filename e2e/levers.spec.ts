import type { Page } from "@playwright/test";
import {
  expect,
  expectAccessible,
  isPhone,
  test,
  waitForAnimations,
} from "@e2e/fixtures";

test.describe("the levers panel, in the example household,", () => {
  test("change whether the money lasts as retirement spending is dragged", async ({
    page,
  }) => {
    const levers = await exampleHouseholdLevers(page);
    // Retiring in 2030, Alex leaves enough to last on the example's $60,000 of retirement spending, but not on the
    // most the planner allows, $150,000.
    // Alex, the first person, has the first retirement date.
    await levers
      .getByRole("textbox", { name: "Retirement date" })
      .first()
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
    // Alex, the first person, has the first retirement date.
    const retirementDate = levers
      .getByRole("group", { name: "Retirement date" })
      .first();
    const increase = retirementDate.getByRole("button", { name: "Increase" });
    // The example has Alex, born in 1985, retire in 2050.
    for (let year = 2050; year < 2055; year++) await increase.click();
    await expect(retirementDate.getByRole("textbox")).toHaveValue("2055");
    await expect(retirementDate.getByText("Turns 70 that year")).toBeVisible();
    await expect(increase).toBeDisabled();
  });

  test("refuse a typed retirement date past its limits", async ({ page }) => {
    const levers = await exampleHouseholdLevers(page);
    // Alex, the first person, has the first retirement date.
    const retirementDate = levers
      .getByRole("group", { name: "Retirement date" })
      .first();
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

  test('fold away with "Hide levers" and come back with "Show levers"', async ({
    page,
  }) => {
    test.skip(
      isPhone(page),
      "On a phone, the levers open in a bottom sheet instead.",
    );
    const levers = await exampleHouseholdLevers(page);
    const spending = levers.getByRole("group", { name: "Retirement spending" });
    await levers.getByRole("button", { name: "Hide levers" }).click();
    await expect(spending).toBeHidden();
    await expectAccessible(page);
    await levers.getByRole("button", { name: "Show levers" }).click();
    await expect(spending).toBeVisible();
  });

  test("fold a person's group away and back", async ({ page }) => {
    const levers = await exampleHouseholdLevers(page);
    const alex = levers.getByRole("button", { name: "Alex" });
    // Alex, the first person, has the first retirement date, hidden or not.
    const retirementDate = levers
      .getByRole("group", { name: "Retirement date", includeHidden: true })
      .first();
    await expect(retirementDate).toBeVisible();
    await alex.click();
    await expect(retirementDate).toBeHidden();
    await alex.click();
    await expect(retirementDate).toBeVisible();
    await expectAccessible(page);
  });

  test("show the real return beside the investment return as it changes", async ({
    page,
  }) => {
    const levers = await exampleHouseholdLevers(page);
    const investmentReturn = levers.getByRole("group", {
      name: "Investment return",
    });
    // The example has the default 4.8% return and 2.1% inflation: 1.048 ÷ 1.021 − 1 is 2.6%.
    await expect(investmentReturn.getByText("Real return: 2.6%")).toBeVisible();
    await investmentReturn.getByRole("textbox").fill("6");
    // 1.06 ÷ 1.021 − 1 is 3.8%.
    await expect(investmentReturn.getByText("Real return: 3.8%")).toBeVisible();
    await expectAccessible(page);
  });

  test("change whether the money lasts as the investment return changes", async ({
    page,
  }) => {
    const levers = await exampleHouseholdLevers(page);
    await expect(page.getByText("Yup.", { exact: true })).toBeVisible();
    // With no return, the example's money runs out.
    await levers
      .getByRole("group", { name: "Investment return" })
      .getByRole("textbox")
      .fill("0");
    await expect(page.getByText("Nope.", { exact: true })).toBeVisible();
  });

  test("show a default's source, its link opening in a new tab", async ({
    page,
  }) => {
    const levers = await exampleHouseholdLevers(page);
    await levers
      .getByRole("button", { name: "Source of the investment return default" })
      .click();
    // The investment return's source cites one document.
    await expect(
      page
        .getByRole("dialog", {
          name: "Source of the investment return default",
        })
        .getByRole("link"),
    ).toHaveAttribute("target", "_blank");
    await expectAccessible(page);
  });

  test("put an assumption back to its default with its reset button", async ({
    page,
  }) => {
    const levers = await exampleHouseholdLevers(page);
    const investmentReturn = levers.getByRole("group", {
      name: "Investment return",
    });
    await investmentReturn.getByRole("textbox").fill("6");
    // The default return is 4.8%.
    await investmentReturn
      .getByRole("button", { name: "Reset investment return to 4.8%" })
      .click();
    await expect(investmentReturn.getByRole("textbox")).toHaveValue("4.8%");
    // With the example's 2.1% inflation, 1.048 ÷ 1.021 − 1 is 2.6%.
    await expect(investmentReturn.getByText("Real return: 2.6%")).toBeVisible();
    await expectAccessible(page);
  });

  test("hand the focus from the reset button, gone once the default is back, to the source button", async ({
    page,
  }) => {
    const levers = await exampleHouseholdLevers(page);
    const investmentReturn = levers.getByRole("group", {
      name: "Investment return",
    });
    await investmentReturn.getByRole("textbox").fill("6");
    const reset = investmentReturn.getByRole("button", {
      name: "Reset investment return to 4.8%",
    });
    await reset.click();
    await expect(reset).toBeHidden();
    await expect(
      investmentReturn.getByRole("button", {
        name: "Source of the investment return default",
      }),
    ).toBeFocused();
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

// Opens the example household and gives back its levers: the left panel, or on a phone, the bottom sheet.
async function exampleHouseholdLevers(page: Page) {
  await page.goto("/");
  await page
    .getByRole("button", { name: "Explore the example household" })
    .click();
  if (!isPhone(page))
    return page.getByRole("complementary", { name: "Levers" });
  await page.getByRole("button", { name: "Levers" }).click();
  // The sheet slides up, so a lever is where it stays only once the sheet stops.
  await waitForAnimations(page);
  return page.getByRole("dialog", { name: "Levers" });
}
