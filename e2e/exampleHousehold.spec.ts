import type { Page } from "@playwright/test";
import {
  expect,
  expectAccessible,
  isPhone,
  openExampleHousehold,
  scenarioNameField,
  test,
} from "@e2e/fixtures";

for (const colorScheme of ["light", "dark"] as const) {
  test.describe(`the example household, with the system in ${colorScheme} mode,`, () => {
    test.use({ colorScheme });

    test("opens from the start screen without touching local storage", async ({
      page,
    }) => {
      await page.goto("/");
      await expect(
        page.getByRole("heading", {
          level: 1,
          name: "Are We There Yet?",
        }),
      ).toBeVisible();
      await expect(page).toHaveTitle("Are We There Yet?");
      expect(await loadedFontFamilies(page)).toEqual([
        "Source Sans 3 Variable",
        "Source Serif 4 Variable",
      ]);
      await expectAccessible(page);

      await page
        .getByRole("button", { name: "Explore the example household" })
        .click();
      await expect(
        page.getByText(
          "This is the fictional example household. Edits aren't saved.",
        ),
      ).toBeVisible();
      await expect(
        page.getByRole("tab", { name: "Retire at 65", selected: true }),
      ).toBeVisible();
      await expect(scenarioNameField(page)).toBeHidden();
      // Only screen readers find the workspace's heading.
      await expect(
        page.getByRole("heading", { level: 1, name: "Are We There Yet?" }),
      ).toBeAttached();
      await expectAccessible(page);

      // On a phone, the levers move from the left panel to a bottom sheet.
      if (isPhone(page)) {
        await expect(
          page.getByRole("complementary", { name: "Levers" }),
        ).toBeHidden();
        await page.getByRole("button", { name: "Levers" }).click();
        await expect(
          page.getByRole("dialog", { name: "Levers" }),
        ).toBeVisible();
        await expectAccessible(page);
      } else {
        await expect(
          page.getByRole("complementary", { name: "Levers" }),
        ).toBeVisible();
        // Exactly, since "Hide levers" contains it.
        await expect(
          page.getByRole("button", { name: "Levers", exact: true }),
        ).toBeHidden();
      }

      expect(await page.evaluate(() => localStorage.length)).toBe(0);
    });

    test("shows whether the money lasts", async ({ page }) => {
      await openExampleHousehold(page);

      await expect(
        page.getByRole("heading", { level: 2, name: "Does the money last?" }),
      ).toBeVisible();
      await expect(page.getByText("Yup.", { exact: true })).toBeVisible();
      // The engine's committed figures test pins the figures. This pins the words and the money's rounding, to $100.
      await expect(page.getByText(/^Lasts to \d{4}$/)).toBeVisible();
      await expect(
        page.getByText(/^Lowest: \$[\d,]+00 in \d{4}$/),
      ).toBeVisible();
      await expect(
        page.getByText(
          /^Left at end: \$[\d,]+00 \(\$[\d,]+00 untaxed RRSP\/RRIF\), before estate costs$/,
        ),
      ).toBeVisible();
      await expectAccessible(page);
    });

    test('shows a message with "Reload" when a projection fails', async ({
      page,
    }) => {
      // As when the site changes while the start screen is open: the worker's file loads only when the workspace opens,
      // and the new version doesn't have the old file.
      await page.route("**/assets/worker-*.js", (route) =>
        route.fulfill({ status: 404 }),
      );
      await openExampleHousehold(page);

      await expect(
        page.getByText(
          "The planner couldn't work out the results. Reload this page to try again.",
        ),
      ).toBeVisible();
      await expectAccessible(page);

      // The example household isn't saved, so a reload goes back to the start screen.
      await page.getByRole("button", { name: "Reload" }).click();
      await expect(
        page.getByRole("button", { name: "Explore the example household" }),
      ).toBeVisible();
    });
  });
}

// Each family's faces the page has loaded, without the quotes some browsers keep around its name.
async function loadedFontFamilies(page: Page) {
  const families = await page.evaluate(async () => {
    await document.fonts.ready;
    const loaded = new Set<string>();
    document.fonts.forEach((face) => {
      if (face.status === "loaded") loaded.add(face.family.replaceAll('"', ""));
    });
    return [...loaded];
  });
  return families.sort();
}
