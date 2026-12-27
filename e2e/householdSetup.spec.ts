import {
  enterAgesAndPay,
  expect,
  expectAccessible,
  isPhone,
  test,
} from "@e2e/fixtures";
import type { Page } from "@playwright/test";

test.describe("setting up the household", () => {
  test("opens the workspace on the stored plan, after a reload too", async ({
    page,
  }) => {
    await page.goto("/");
    await page.getByRole("button", { name: "Set up the household" }).click();
    // On a phone, a line names the step in place of the stepper.
    await expect(page.getByText("Step 1 of 5: Ages and pay")).toBeVisible({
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
    await alex.getByRole("spinbutton", { name: "Month" }).click();
    await page.keyboard.type("031985");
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
    // The "Savings" step, left blank.
    await page.getByRole("button", { name: "Next" }).click();

    const spendingField = page.getByLabel(
      "Household spending per year, while working",
    );
    await spendingField.fill("56000");
    await expectAccessible(page);
    // Enter in a field presses "Next".
    await spendingField.press("Enter");

    await expect(page.getByText("Step 5 of 5: Review")).toBeVisible({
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
    const cppAt65Line = alex.getByText(/^CPP at 65: /);
    await expect(cppAt65Line).toBeHidden();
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
    await expect(cppAt65Line).toBeVisible();
    await expect(
      alex.getByText(
        "Compare it with the age-65 estimate in My Service Canada Account.",
      ),
    ).toBeVisible();
    await expectAccessible(page);
    await page.getByRole("button", { name: "Next" }).click();
    await expect(alex.getByRole("group", { name: "TFSA" })).toBeVisible();
  });

  test("starts the projection from the savings entered", async ({ page }) => {
    // The balance date is the clock's month, so the opening year is 2026.
    await openSavingsStepIn2026(page);
    const next = page.getByRole("button", { name: "Next" });
    const alex = page.getByRole("group", { name: "Alex" });
    const rrsp = alex.getByRole("group", { name: "RRSP or RRIF" });
    const tfsa = alex.getByRole("group", { name: "TFSA" });
    const nonRegistered = alex.getByRole("group", { name: "Non-registered" });

    await rrsp.getByLabel("Balance").fill("145000");
    await rrsp.getByLabel("Contribution room left").fill("21400");

    await tfsa.getByLabel("Balance").fill("68000");
    await tfsa.getByLabel("Contribution room left").fill("12500");

    await nonRegistered.getByLabel("Value, including cash").fill("42000");
    await expect(
      nonRegistered.getByText(
        "Tax is then overstated, because the whole value counts as a gain.",
      ),
    ).toBeVisible();

    await alex.getByLabel("Holds shares in an employer").check();
    await next.click();
    await expect(
      alex.getByText("Enter the year of the most recent purchase"),
    ).toBeVisible();
    const purchaseYear = alex.getByLabel("Year of the most recent purchase");
    await purchaseYear.fill("2027");
    await expect(alex.getByText("Can't be in the future")).toBeVisible();
    await purchaseYear.fill("23");
    await expect(
      alex.getByText("Can't be before the year of birth"),
    ).toBeVisible();
    await expectAccessible(page);
    await purchaseYear.fill("2023");
    await next.click();

    await page
      .getByLabel("Household spending per year, while working")
      .fill("56000");
    await next.click();
    for (const line of [
      "Alex: RRSP or RRIF $145,000 with $21,400 of contribution room left, TFSA $68,000 with $12,500 of contribution room left, non-registered $42,000 with a book value of $0, employer shares last bought in 2023",
      "Balances updated: September 2026",
    ])
      await expect(page.getByText(line)).toBeVisible();
    await expectAccessible(page);
    await page.getByRole("button", { name: "Open the workspace" }).click();

    await page.getByRole("button", { name: "Year by year" }).click();
    const auditView = page.getByRole("dialog", { name: "Year by year" });
    const openingYearRow = auditView.getByRole("row").filter({
      has: page.getByRole("rowheader", { name: "2026", exact: true }),
    });
    for (const balance of ["$145,000", "$68,000", "$42,000"])
      await expect(
        openingYearRow.getByRole("cell", { name: balance, exact: true }),
      ).toBeVisible();
  });

  test('warns about TFSA contribution room above the yearly limits without stopping "Next"', async ({
    page,
  }) => {
    await openSavingsStepIn2026(page);
    const tfsa = page
      .getByRole("group", { name: "Alex" })
      .getByRole("group", { name: "TFSA" });
    const contributionRoomLeft = tfsa.getByLabel("Contribution room left");
    const warning = tfsa.getByText(
      "At this age, the yearly TFSA dollar limits add up to at most $109,000.",
    );
    // Every year's TFSA dollar limit from 2009 to 2026, added up.
    await contributionRoomLeft.fill("109000");
    await expect(warning).toBeHidden();
    // Withdrawals in earlier years can give this much contribution room.
    await contributionRoomLeft.fill("150000");
    await expect(warning).toBeVisible();
    await expectAccessible(page);

    await page.getByRole("button", { name: "Next" }).click();
    await expect(
      page.getByLabel("Household spending per year, while working"),
    ).toBeVisible();
  });

  test("works out the contribution room left from what the CRA stated", async ({
    page,
  }) => {
    // In 2026, the latest notice of assessment is for 2025.
    await openSavingsStepIn2026(page);
    const alex = page.getByRole("group", { name: "Alex" });

    const rrsp = alex.getByRole("group", { name: "RRSP or RRIF" });
    await rrsp.getByRole("button", { name: "Work it out" }).click();
    await expect(
      rrsp.getByText(
        "The available RRSP contribution room on the 2025 notice of assessment",
        { exact: true },
      ),
    ).toBeVisible();
    await rrsp.getByLabel("Contribution room stated").fill("30000");
    const contributedSince = rrsp.getByLabel("Contributed since");
    await contributedSince.fill("30001");
    await expect(
      rrsp.getByText("More than the contribution room stated"),
    ).toBeVisible();
    await expect(rrsp.getByRole("button", { name: "Use" })).toBeDisabled();
    await expectAccessible(page);
    await contributedSince.fill("8600");
    // "Next" would leave the step without the amounts typed.
    await page.getByRole("button", { name: "Next" }).click();
    await expect(rrsp.getByText('Finish or close "Work it out"')).toBeVisible();
    await expectAccessible(page);
    await rrsp.getByRole("button", { name: "Use $21,400" }).click();
    const rrspContributionRoomLeft = rrsp.getByLabel("Contribution room left");
    await expect(rrspContributionRoomLeft).toHaveValue("$21,400");
    await expect(rrspContributionRoomLeft).toBeFocused();

    const tfsa = alex.getByRole("group", { name: "TFSA" });
    await tfsa.getByRole("button", { name: "Work it out" }).click();
    const statedContributionRoom = tfsa.getByLabel("Contribution room stated");
    await statedContributionRoom.fill("20000");
    // Enter does what "Use" does, not what "Next" does. "Contributed since" is left blank, which counts as $0.
    await statedContributionRoom.press("Enter");
    await expect(tfsa.getByLabel("Contribution room left")).toHaveValue(
      "$20,000",
    );

    // Closing "Work it out" drops its amounts, so "Next" continues.
    const workItOut = tfsa.getByRole("button", { name: "Work it out" });
    await workItOut.click();
    await statedContributionRoom.fill("5000");
    await workItOut.click();
    await page.getByRole("button", { name: "Next" }).click();
    await expect(
      page.getByLabel("Household spending per year, while working"),
    ).toBeVisible();
  });
});

// Starts setup in September 2026 for a fictional household, Alex and Sam, up to its "Savings" step.
async function openSavingsStepIn2026(page: Page) {
  await page.clock.install({ time: new Date("2026-09-15T12:00:00-07:00") });
  await enterAgesAndPay(page);
  await page.getByRole("button", { name: "Skip for now" }).click();
}
