import {
  enterAgesAndPay,
  expect,
  expectAccessible,
  isPhone,
  test,
} from "@e2e/fixtures";

test.describe("setting up the household", () => {
  test("opens the workspace on the stored plan, after a reload too", async ({
    page,
  }) => {
    await page.goto("/");
    await page.getByRole("button", { name: "Set up the household" }).click();
    // On a phone, a line names the step in place of the stepper.
    await expect(page.getByText("Step 1 of 4: Ages and pay")).toBeVisible({
      visible: isPhone(page),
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

    const yearsAbroad = alex.getByLabel(
      "Years lived outside Canada since turning 18",
    );
    await expect(yearsAbroad).toHaveValue("0");
    // More years than anyone has lived since turning 18.
    await yearsAbroad.fill("150");
    await expect(alex.getByText(/^At most \d+$/)).toBeVisible();
    await yearsAbroad.fill("3");
    await expectAccessible(page);
    await page.getByRole("button", { name: "Next" }).click();

    const spendingField = page.getByLabel(
      "Household spending per year, while working",
    );
    await spendingField.fill("56000");
    await expectAccessible(page);
    // Enter in a field presses "Next".
    await spendingField.press("Enter");

    await expect(page.getByText("Step 4 of 4: Review")).toBeVisible({
      visible: isPhone(page),
    });
    for (const line of [
      "Alex: born March 1985, working, $72,000 a year",
      "Sam: born August 1987, retired",
      "Alex: no earnings record, 3 years lived outside Canada since turning 18",
      "Sam: no earnings record, 0 years lived outside Canada since turning 18",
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

  test("won't continue past an earnings record with a line it can't read", async ({
    page,
  }) => {
    await enterAgesAndPay(page);
    const alex = page.getByRole("group", { name: "Alex" });
    const earningsRecord = alex.getByLabel("Earnings record");
    const noRecordNote = alex.getByText(
      "With no earnings record, every past year counts as zero.",
    );
    const skip = page.getByRole("button", { name: "Skip for now" });
    await expect(noRecordNote).toBeVisible();
    await expect(skip).toBeVisible();

    // An invented table in the statement's layout, with no row for 2016 and two rows for 2017.
    const tableWith2018Row = (row2018: string) =>
      [
        "Year\tYour contributions\tYour pensionable earnings",
        "\tBase portion\tFirst additional portion\tSecond additional portion\tTotal\tBase portion\tFirst additional portion\tSecond additional portion",
        "2015\t$1,300.00\t$1,300.00\t$30,000.00",
        "2017\t$1,350.00\t$1,350.00\t$31,000.00",
        "2017\t$1,400.00\t$1,400.00\t$32,000.00 M",
        row2018,
        "2019\t$1,500.00\t$45.00\t$1,545.00\t$34,000.00\t$34,000.00",
      ].join("\n");
    await earningsRecord.fill(tableWith2018Row("2018\t$1,450.00\t$33,000.00"));
    await expect(noRecordNote).toBeHidden();
    await expect(skip).toBeHidden();
    const flaggedLine = alex.getByText(
      "Line 6, 2018: 2 dollar amounts where the statement has 3",
    );
    await expect(flaggedLine).toBeVisible();
    await page.getByRole("button", { name: "Next" }).click();
    // "Next" didn't leave the "CPP and OAS" step.
    await expect(flaggedLine).toBeVisible();
    await expect(
      alex.getByText(
        "Some lines of the earnings record can't be read. Fix them or clear the box.",
      ),
    ).toBeVisible();
    await expectAccessible(page);

    await earningsRecord.fill(
      tableWith2018Row("2018\t$1,450.00\t$1,450.00\t$33,000.00"),
    );
    await expect(flaggedLine).toBeHidden();
    for (const line of [
      "Years read: 4, from 2015 to 2019",
      "Years missing, counted as zero: 2016",
      "Years with more than one line, last line used: 2017",
    ])
      await expect(alex.getByText(line)).toBeVisible();
    await expectAccessible(page);
    await page.getByRole("button", { name: "Next" }).click();
    await expect(
      page.getByLabel("Household spending per year, while working"),
    ).toBeVisible();
  });
});
