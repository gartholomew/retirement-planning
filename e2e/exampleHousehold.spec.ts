import type { Page } from "@playwright/test";
import { expect, expectAccessible, test } from "@e2e/fixtures";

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
          name: "When can each of us stop working, and how much can we spend?",
        }),
      ).toBeVisible();
      await expect(
        page.getByRole("button", { name: "Set up the household" }),
      ).toBeDisabled();
      await expect(page.locator("body")).toHaveCSS(
        "background-color",
        pageColours[colorScheme],
      );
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
      await expectAccessible(page);

      // Below MUI's md breakpoint, 900px, the levers move from the left panel to a bottom sheet.
      if ((page.viewportSize()?.width ?? 0) < 900) {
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
        await expect(page.getByRole("button", { name: "Levers" })).toBeHidden();
      }

      expect(await page.evaluate(() => localStorage.length)).toBe(0);
    });
  });

  test.describe(`the colour scheme menu, with the system in ${colorScheme} mode,`, () => {
    test.use({ colorScheme });

    test("overrides the system with the scheme chosen, after a reload too", async ({
      page,
    }) => {
      const other = colorScheme === "light" ? "dark" : "light";
      await page.goto("/");
      await page
        .getByRole("button", { name: "Explore the example household" })
        .click();

      await page.getByRole("button", { name: "Colour scheme" }).click();
      await expect(
        page.getByRole("menuitemradio", { name: "System", checked: true }),
      ).toBeVisible();
      await page
        .getByRole("menuitemradio", {
          name: { light: "Light", dark: "Dark" }[other],
        })
        .click();
      await expect(page.locator("body")).toHaveCSS(
        "background-color",
        pageColours[other],
      );
      // The closed menu stays on the page, hidden from screen readers, while it fades out, and its
      // half-transparent items fail axe's contrast check.
      await expect(page.getByRole("menu", { includeHidden: true })).toHaveCount(
        0,
      );
      await expectAccessible(page);

      await page.reload();
      await expect(page.locator("body")).toHaveCSS(
        "background-color",
        pageColours[other],
      );

      await page.getByRole("button", { name: "Colour scheme" }).click();
      await page.getByRole("menuitemradio", { name: "System" }).click();
      await expect(page.locator("body")).toHaveCSS(
        "background-color",
        pageColours[colorScheme],
      );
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

// The theme's page colour in each colour scheme.
const pageColours = { light: "rgb(238, 241, 245)", dark: "rgb(15, 19, 25)" };
