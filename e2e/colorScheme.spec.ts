import { expect, expectAccessible, test } from "@e2e/fixtures";

for (const colorScheme of ["light", "dark"] as const) {
  test.describe(`the colour scheme, with the system in ${colorScheme} mode,`, () => {
    test.use({ colorScheme });

    test("is the system's, or the one chosen in the menu, after a reload too", async ({
      page,
    }) => {
      const chosen = colorScheme === "light" ? "dark" : "light";
      await page.goto("/");
      await expect(page.locator("body")).toHaveCSS(
        "background-color",
        pageColours[colorScheme],
      );
      await page
        .getByRole("button", { name: "Explore the example household" })
        .click();

      await page.getByRole("button", { name: "Colour scheme" }).click();
      await expect(
        page.getByRole("menuitemradio", { name: "System", checked: true }),
      ).toBeVisible();
      await page
        .getByRole("menuitemradio", {
          name: { light: "Light", dark: "Dark" }[chosen],
        })
        .click();
      await expect(page.locator("body")).toHaveCSS(
        "background-color",
        pageColours[chosen],
      );
      // A closed menu stays on the page while it fades out. Its half-transparent items fail axe's
      // contrast check. It is hidden from screen readers by then, so only includeHidden finds it.
      await expect(page.getByRole("menu", { includeHidden: true })).toHaveCount(
        0,
      );
      await expectAccessible(page);

      // A reload goes back to the start screen, so the rest uses the start screen's menu.
      await page.reload();
      await expect(page.locator("body")).toHaveCSS(
        "background-color",
        pageColours[chosen],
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

// The page colour, background.default in each colour scheme in src/ui/theme.ts.
const pageColours = { light: "rgb(238, 241, 245)", dark: "rgb(15, 19, 25)" };
