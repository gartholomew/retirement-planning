import {
  contributionRoomsIn,
  enterAgesAndPay,
  expect,
  expectAccessible,
  isPhone,
  openAuditView,
  scenarioNameField,
  test,
} from "@e2e/fixtures";
import type { Page } from "@playwright/test";

test.describe("setting up the household", () => {
  test("opens the workspace to name the first scenario, and after a reload keeps the name", async ({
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
    await expect(scenarioNameField(page)).toHaveValue("Scenario 1");
    await expect(scenarioNameField(page)).toBeFocused();
    await expectAccessible(page);
    // Typed over the selected name.
    await page.keyboard.type("Retire early");
    await page.keyboard.press("Enter");
    await expect(scenarioNameField(page)).toBeHidden();
    const namedTab = page.getByRole("tab", {
      name: "Retire early",
      selected: true,
    });
    await expect(namedTab).toBeFocused();
    await expectAccessible(page);

    await page.reload();
    await expect(namedTab).toBeVisible();
    await expect(scenarioNameField(page)).toBeHidden();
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
    await rrsp.getByLabel("RRSP contribution room for 2026").fill("30000");
    await rrsp.getByLabel("Contributed after March 2, 2026").fill("8600");
    await expect(
      rrsp.getByText("Contribution room left: $21,400"),
    ).toBeVisible();

    await tfsa.getByLabel("Balance").fill("68000");
    await tfsa.getByLabel("TFSA contribution room for 2026").fill("12500");
    await expect(
      tfsa.getByText("Contribution room left: $12,500"),
    ).toBeVisible();
    // Contributing more than the contribution room can happen, so it's accepted.
    await tfsa.getByLabel("Contributed since January 1, 2026").fill("13000");
    await expect(tfsa.getByText("Contribution room left: $0")).toBeVisible();

    await nonRegistered.getByLabel("Value, including cash").fill("42000");
    await expect(
      nonRegistered.getByText(
        "tax is then overstated because the whole value counts as a gain",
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
      "Alex: RRSP or RRIF $145,000 with $21,400 of contribution room left, TFSA $68,000 with $0 of contribution room left, non-registered $42,000 with a book value of $0, employer shares last bought in 2023",
      "Balances updated: September 2026",
    ])
      await expect(page.getByText(line)).toBeVisible();
    await expectAccessible(page);
    await page.getByRole("button", { name: "Open the workspace" }).click();
    // Saves the suggested name, since a click while the name field is open only closes it.
    await scenarioNameField(page).press("Enter");

    const auditView = await openAuditView(page);
    const openingYearRow = auditView.getByRole("row").filter({
      has: page.getByRole("rowheader", { name: "2026", exact: true }),
    });
    for (const balance of ["$145,000", "$68,000", "$42,000"])
      await expect(
        openingYearRow.getByRole("cell", { name: balance, exact: true }),
      ).toBeVisible();
    // Alex contributed $500 more than their TFSA contribution room, which shows as $0. Sam's fields were left blank.
    expect(await contributionRoomsIn(auditView, 2026)).toEqual([
      "$21,400",
      "$0",
      "$0",
      "$0",
    ]);
  });

  test('"Next" still works after a warning that the TFSA contribution room is more than the TFSA dollar limits add up to', async ({
    page,
  }) => {
    await openSavingsStepIn2026(page);
    const tfsa = page
      .getByRole("group", { name: "Alex" })
      .getByRole("group", { name: "TFSA" });
    const contributionRoom = tfsa.getByLabel("TFSA contribution room for 2026");
    const warning = tfsa.getByText(
      "For someone born in 1985, the TFSA dollar limits add up to at most $109,000.",
    );
    // Alex, born in March 1985, was 18 before 2009, the first year with a TFSA dollar limit. Those to 2026 add up to
    // $109,000: https://www.canada.ca/en/revenue-agency/services/tax/registered-plans-administrators/pspa/mp-rrsp-dpsp-tfsa-limits-ympe.html
    await contributionRoom.fill("109000");
    await expect(warning).toBeHidden();
    // Withdrawals in earlier years can give this much contribution room.
    await contributionRoom.fill("150000");
    await expect(warning).toBeVisible();
    // The warning checks the contribution room the CRA shows, before the contributions are subtracted from it.
    await tfsa.getByLabel("Contributed since January 1, 2026").fill("60000");
    await expect(
      tfsa.getByText("Contribution room left: $90,000"),
    ).toBeVisible();
    await expect(warning).toBeVisible();
    await expectAccessible(page);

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
