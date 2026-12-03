import { expect, expectAccessible, test } from "@e2e/fixtures";

test.describe("the audit view, for the example household,", () => {
  test("shows future dollars until switched to today's dollars", async ({
    page,
  }) => {
    await page.goto("/");
    await page
      .getByRole("button", { name: "Explore the example household" })
      .click();
    await page.getByRole("button", { name: "Year by year" }).click();
    // TODO(https://github.com/gartholomew/retirement-planning/issues/274): shortcut: finds the audit view by its heading,
    // as expectAccessible explains; find it by its name.
    const auditView = page.getByRole("dialog").filter({
      has: page.getByRole("heading", { name: "Year by year" }),
    });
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
});
