import {
  auditViewAmountsIn,
  expect,
  expectAccessible,
  openAuditView,
  openExampleHousehold,
  test,
} from "@e2e/fixtures";

test.describe("the audit view, for the example household,", () => {
  test("shows future dollars until switched to today's dollars", async ({
    page,
  }) => {
    await openExampleHousehold(page);
    const auditView = await openAuditView(page);
    await expect(
      auditView.getByRole("button", { name: "Future dollars", pressed: true }),
    ).toBeVisible();
    await expectAccessible(page);

    // The example spends $60,000 a year in today's dollars from 2050, Alex's retirement date. By 2060 prices have
    // risen, so in future dollars that year's spending is more.
    const year2060 = auditView.getByRole("row").filter({
      has: page.getByRole("rowheader", { name: "2060", exact: true }),
    });
    const retirementSpending = year2060.getByRole("cell", {
      name: "$60,000",
      exact: true,
    });
    await expect(year2060).toBeVisible();
    await expect(retirementSpending).toHaveCount(0);

    await auditView.getByRole("button", { name: "Today's dollars" }).click();
    await expect(retirementSpending).toBeVisible();
    await expectAccessible(page);
  });

  test("names the last year whose tax brackets and limits are all published", async ({
    page,
  }) => {
    await openExampleHousehold(page);
    const auditView = await openAuditView(page);
    // The pattern accepts any year, since each yearly update moves the last published tax year.
    await expect(
      auditView.getByText(
        /^Tax brackets and limits are all published up to \d{4}\. After that, some are estimated\.$/,
      ),
    ).toBeVisible();
  });

  test("shows each person's RRSP and TFSA contribution room in the opening year", async ({
    page,
  }) => {
    await openExampleHousehold(page);
    const auditView = await openAuditView(page);
    // Alex's RRSP and TFSA contribution room, then Sam's.
    expect(
      await auditViewAmountsIn(auditView, 2026, "Contribution room"),
    ).toEqual(["$21,400", "$12,500", "$34,800", "$23,000"]);
  });

  test("shows each person's CPP contributions and EI premium in the opening year", async ({
    page,
  }) => {
    await openExampleHousehold(page);
    const auditView = await openAuditView(page);
    // October to December: 3/12 of what 2026's pay owes. Alex's $72,000 owes $4,075.75 to CPP, 5.95% of the pay above
    // the $3,500 basic exemption, and the maximum EI premium of $1,123.07. Sam's $64,000 owes $3,599.75 to CPP and an
    // EI premium of $1,043.20, 1.63% of it.
    // https://www.canada.ca/en/revenue-agency/services/tax/businesses/topics/payroll/payroll-deductions-contributions/canada-pension-plan-cpp/cpp-contribution-rates-maximums-exemptions.html
    // https://www.canada.ca/en/revenue-agency/services/tax/businesses/topics/payroll/payroll-deductions-contributions/employment-insurance-ei/ei-premium-rates-maximums.html
    expect(await auditViewAmountsIn(auditView, 2026, "CPP and EI")).toEqual([
      "$1,300",
      "$1,161",
    ]);
  });
});
