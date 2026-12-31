import type { Locator } from "@playwright/test";
import {
  expect,
  expectAccessible,
  openExampleHousehold,
  test,
} from "@e2e/fixtures";

test.describe("the projection charts, for the example household,", () => {
  for (const { title, legend } of [
    {
      title: "Investments (today's dollars)",
      legend: ["RRSP/RRIF", "TFSA", "Non-registered"],
    },
    {
      title: "Income and spending (today's dollars)",
      legend: [
        "Pay",
        "RRSP/RRIF withdrawals",
        "TFSA withdrawals",
        "Non-registered withdrawals",
        "Spending",
      ],
    },
  ]) {
    test(`draw "${title}" with its legend, year labels and tooltip amounts`, async ({
      page,
    }) => {
      await openExampleHousehold(page);
      const chart = page.getByRole("region", { name: title });
      await expect(chart.getByRole("listitem")).toHaveText(legend);
      // Only the drawing: the table for screen readers has every year.
      const chartDrawing = chart.locator("svg");
      // Every fifth year of 2026 to 2084.
      for (let year = 2030; year <= 2080; year += 5)
        await expect(
          chartDrawing.getByText(String(year), { exact: true }),
        ).toBeVisible();
      await expect(chartDrawing.getByText("2031", { exact: true })).toHaveCount(
        0,
      );

      await chart.hover();
      const tooltip = page.getByRole("tooltip");
      for (const label of legend)
        await expect(
          tooltip.getByRole("row", {
            name: new RegExp(`^${label} \\$[\\d,]+$`),
          }),
        ).toBeVisible();
      await expectAccessible(page);
    });
  }

  test("show where the keyboard is, and a year's amounts on an arrow key", async ({
    page,
  }) => {
    await openExampleHousehold(page);
    await page.getByRole("button", { name: "Year by year" }).focus();
    // Back to the chart above the button.
    await page.keyboard.press("Shift+Tab");
    const chart = page.getByRole("region", {
      name: "Income and spending (today's dollars)",
    });
    await expect(chart.locator(":has(> :focus)")).toHaveCSS(
      "outline-style",
      "solid",
    );
    await page.keyboard.press("ArrowRight");
    await expect(
      page.getByRole("tooltip").getByRole("row", { name: /^Pay \$[\d,]+$/ }),
    ).toBeVisible();
  });

  test("give screen readers each year's income and spending in today's dollars", async ({
    page,
  }) => {
    await openExampleHousehold(page);
    const table = page.getByRole("table", {
      name: "Income and spending (today's dollars)",
    });
    // October to December: 3/12 of Alex's pay of $72,000 and Sam's of $64,000, and of $56,000 of spending.
    expect(await amountIn(table, 2026, "Pay")).toBe("$34,000");
    expect(await amountIn(table, 2026, "Spending")).toBe("$14,000");
    // Both are retired by 2060, and the example spends $60,000 a year in today's dollars. In future dollars it's more.
    expect(await amountIn(table, 2060, "Pay")).toBe("$0");
    expect(await amountIn(table, 2060, "Spending")).toBe("$60,000");
  });

  test("give screen readers the RRSP/RRIF amount left at the last death, as the headline card shows it", async ({
    page,
  }) => {
    await openExampleHousehold(page);
    const leftAtEndLine = await page.getByText(/^Left at end: /).textContent();
    const [, rrspLeft] =
      /\((\$[\d,]+) untaxed RRSP\/RRIF\)/.exec(leftAtEndLine ?? "") ?? [];
    const table = page.getByRole("table", {
      name: "Investments (today's dollars)",
    });
    // Sam dies last, in 2084 at 97.
    expect(await amountIn(table, 2084, "RRSP/RRIF")).toBe(rrspLeft);
  });
});

// The amount under a column's label in a chart table's row for a year.
async function amountIn(table: Locator, year: number, columnLabel: string) {
  // `allTextContents` doesn't wait for the table, so this does.
  await expect(table).toBeVisible();
  const labels = await table.getByRole("columnheader").allTextContents();
  return table
    .getByRole("row", { name: String(year) })
    .getByRole("cell")
    .nth(labels.indexOf(columnLabel) - 1)
    .textContent();
}
