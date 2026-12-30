import {
  contributionRoomsIn,
  expect,
  expectAccessible,
  openExampleHousehold,
  test,
} from "@e2e/fixtures";

test.describe("the audit view, for the example household,", () => {
  test("shows future dollars until switched to today's dollars", async ({
    page,
  }) => {
    await openExampleHousehold(page);
    await page.getByRole("button", { name: "Year by year" }).click();
    const auditView = page.getByRole("dialog", { name: "Year by year" });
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

  test("shows each person's RRSP and TFSA contribution room in the opening year", async ({
    page,
  }) => {
    await openExampleHousehold(page);
    await page.getByRole("button", { name: "Year by year" }).click();
    const auditView = page.getByRole("dialog", { name: "Year by year" });
    expect(await contributionRoomsIn(auditView, 2026)).toEqual([
      "$21,400",
      "$12,500",
      "$34,800",
      "$23,000",
    ]);
  });
});
