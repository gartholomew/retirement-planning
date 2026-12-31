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

  test("shows each person's taxable income and tax in the opening year", async ({
    page,
  }) => {
    await openExampleHousehold(page);
    const auditView = await openAuditView(page);
    const amountsOf = (columnLabel: string) =>
      auditViewAmountsIn(auditView, 2026, columnLabel);
    // October to December: 3/12 of what TaxTips.ca's calculator has for Sam's 2026 pay of $64,000, recorded on 31
    // December 2026: $63,395 of taxable income, $6,113 of federal tax and $2,858 of BC tax.
    // https://www.taxtips.ca/calculators/canadian-tax/canadian-tax-calculator.htm
    // Pay of $34,000 less $14,000 of spending, Sam's tax of $2,242 and the $2,461 of CPP and EI above leaves $15,297,
    // which goes into Alex's RRSP. Taking that and $171 of additional CPP contributions from Alex's $18,000 of pay
    // leaves $2,532, too little to owe tax.
    expect(await amountsOf("Taxable income")).toEqual(["$2,532", "$15,849"]);
    expect(await amountsOf("Federal tax")).toEqual(["$0", "$1,528"]);
    expect(await amountsOf("BC tax")).toEqual(["$0", "$714"]);
    // Nobody in the example gets OAS yet.
    expect(await amountsOf("OAS recovery tax")).toEqual(["$0", "$0"]);
  });
});
