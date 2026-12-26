import type { Page } from "@playwright/test";
import { expect, openExampleHousehold, test } from "@e2e/fixtures";

test.describe("the GitHub button", () => {
  test("opens the repository in a new tab", async ({ page }) => {
    const { newTab } = await openRepository(page);
    await expect(newTab.getByText("The repository")).toBeVisible();
  });

  test("doesn't send GitHub the planner's address", async ({ page }) => {
    const { request } = await openRepository(page);
    expect(await request.allHeaders()).not.toHaveProperty("referer");
  });

  test("shows on the start screen, in setup and in the workspace", async ({
    page,
  }) => {
    await page.goto("/");
    await expect(gitHubButton(page)).toBeVisible();
    await page.getByRole("button", { name: "Set up the household" }).click();
    await expect(gitHubButton(page)).toBeVisible();
    await openExampleHousehold(page);
    await expect(gitHubButton(page)).toBeVisible();
  });
});

const gitHubButton = (page: Page) =>
  page.getByRole("link", { name: "Source code on GitHub" });

// Presses the GitHub button on the start screen, and gives back the tab it opens and that tab's request.
async function openRepository(page: Page) {
  const repositoryUrl = "https://github.com/gartholomew/retirement-planning";
  // Answers in GitHub's place, so the tests don't depend on it.
  await page
    .context()
    .route(repositoryUrl, (route) =>
      route.fulfill({ contentType: "text/html", body: "The repository" }),
    );
  await page.goto("/");
  const [newTab, request] = await Promise.all([
    page.context().waitForEvent("page"),
    page
      .context()
      .waitForEvent("request", (sent) => sent.url() === repositoryUrl),
    gitHubButton(page).click(),
  ]);
  return { newTab, request };
}
