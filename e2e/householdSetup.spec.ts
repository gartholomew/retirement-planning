import { expect, expectAccessible, test } from "@e2e/fixtures";

test.describe("setting up the household", () => {
  test("opens the workspace on a plan this browser keeps, after a reload too", async ({
    page,
  }) => {
    // Below MUI's md breakpoint, 900px, a line names the step in place of the stepper.
    const isPhone = (page.viewportSize()?.width ?? 0) < 900;
    await page.goto("/");
    await page.getByRole("button", { name: "Set up the household" }).click();
    await expect(page.getByText("Step 1 of 3: Ages and pay")).toBeVisible({
      visible: isPhone,
    });

    await page.getByRole("button", { name: "Next" }).click();
    const first = page.getByRole("group", { name: "First person" });
    await expect(
      first.getByText("Enter a first name or nickname"),
    ).toBeVisible();
    await expect(
      first.getByText("Enter the month and year of birth"),
    ).toBeVisible();
    await expect(
      first.getByText("Enter pay, or mark them as retired"),
    ).toBeVisible();
    await expectAccessible(page);

    await first.getByLabel("First name or nickname").fill("Alex");
    const alex = page.getByRole("group", { name: "Alex" });
    // Born in 2020, Alex is under 18 until 2038.
    await alex.getByRole("spinbutton", { name: "Month" }).click();
    await page.keyboard.type("032020");
    await expect(alex.getByText("Must be 18 or older")).toBeVisible();
    await alex.getByRole("spinbutton", { name: "Year" }).click();
    await page.keyboard.type("1985");
    await expect(alex.getByText("Must be 18 or older")).toBeHidden();
    await alex.getByLabel("Annual gross pay").fill("72000");

    const second = page.getByRole("group", { name: "Second person" });
    await second.getByLabel("First name or nickname").fill("Sam");
    const sam = page.getByRole("group", { name: "Sam" });
    await sam.getByRole("spinbutton", { name: "Month" }).click();
    await page.keyboard.type("081987");
    // Retired, with the part-time pay left blank.
    await sam.getByLabel("Retired, maybe working part-time").check();
    await page.getByRole("button", { name: "Next" }).click();

    const spendingField = page.getByLabel(
      "Household spending per year, while working",
    );
    await spendingField.fill("56000");
    await expectAccessible(page);
    // Enter in a field presses "Next".
    await spendingField.press("Enter");

    await expect(page.getByText("Step 3 of 3: Review")).toBeVisible({
      visible: isPhone,
    });
    for (const line of [
      "Alex: born March 1985, working, $72,000 a year",
      "Sam: born August 1987, retired",
      "Spending while working: $56,000 a year",
    ])
      await expect(page.getByText(line)).toBeVisible();
    await expectAccessible(page);

    await page.getByRole("button", { name: "Open the workspace" }).click();
    await expect(
      page.getByRole("tab", { name: "Scenario 1", selected: true }),
    ).toBeVisible();
    await expectAccessible(page);

    await page.reload();
    await expect(
      page.getByRole("tab", { name: "Scenario 1", selected: true }),
    ).toBeVisible();
  });
});
