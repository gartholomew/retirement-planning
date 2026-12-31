import type { Locator, Route } from "@playwright/test";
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
      title: "Income, withdrawals and spending (today's dollars)",
      legend: [
        "Pay",
        "RRSP/RRIF withdrawals",
        "TFSA withdrawals",
        "Non-registered withdrawals",
        "Spending, tax and deductions",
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
      name: "Income, withdrawals and spending (today's dollars)",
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

  test("say which months a short opening year covers", async ({ page }) => {
    await openExampleHousehold(page);
    // The example's balances were last updated in September 2026.
    await expect(
      page.getByText("2026 covers October to December.", { exact: true }),
    ).toBeVisible();
  });

  test("give screen readers each year's pay, spending, tax and deductions in today's dollars", async ({
    page,
  }) => {
    await openExampleHousehold(page);
    const table = page.getByRole("table", {
      name: "Income, withdrawals and spending (today's dollars)",
    });
    // October to December: 3/12 of Alex's pay of $72,000 and Sam's of $64,000. The line adds $14,000 of spending (3/12 of
    // $56,000), Sam's $2,242 of tax and both people's $2,461 of CPP and EI. The audit view's tests give the sources of the
    // tax, CPP and EI.
    expect(await amountIn(table, 2026, "Pay")).toBe("$34,000");
    expect(await amountIn(table, 2026, "Spending, tax and deductions")).toBe(
      "$18,700",
    );
    // A year's pay of $136,000 grows by 3.1% and prices by 2.1%. In future dollars it's $140,200.
    expect(await amountIn(table, 2027, "Pay")).toBe("$137,300");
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

  test('show a message with "Reload" in their place when they fail to load', async ({
    page,
  }) => {
    // A script that throws fails to load, as a missing one does, but without the console error that fails a test.
    await page.route("**/assets/projectionCharts-*.js", (route) =>
      route.fulfill({
        contentType: "text/javascript",
        body: "throw new Error()",
      }),
    );
    await openExampleHousehold(page);
    await expect(
      page.getByText(
        "The planner couldn't load the charts. Reload this page to try again.",
      ),
    ).toBeVisible();
    await expect(page.getByRole("button", { name: "Reload" })).toBeVisible();
    await expect(page.getByText(/^Lasts to \d{4}$/)).toBeVisible();
    await expect(
      page.getByRole("button", { name: "Year by year" }),
    ).toBeVisible();
    await expectAccessible(page);
  });

  test('hold back "Year by year" while they load, so they never push it down', async ({
    page,
  }) => {
    const heldChartsRequest = new Promise<Route>((resolve) => {
      void page.route("**/assets/projectionCharts-*.js", (route) => {
        resolve(route);
      });
    });
    // Firefox counts the page as loaded only once the charts are, so this doesn't wait for that.
    await page.goto("/", { waitUntil: "commit" });
    await page
      .getByRole("button", { name: "Explore the example household" })
      .click();
    await expect(page.getByText(/^Lasts to \d{4}$/)).toBeVisible();
    const yearByYear = page.getByRole("button", { name: "Year by year" });
    await expect(yearByYear).toBeHidden();
    await (await heldChartsRequest).continue();
    await expect(yearByYear).toBeVisible();
    await expect(page.getByRole("table")).toHaveCount(2);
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
