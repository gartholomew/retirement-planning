import type { Page } from "@playwright/test";
import { expect, openExampleHousehold, test } from "@e2e/fixtures";

test.describe("the GitHub button", () => {
  test("opens the repository in a new tab, without the planner's address", async ({
    page,
    context,
  }) => {
    // Answers in GitHub's place, so the test doesn't depend on it.
    await context.route("https://github.com/**", (route) =>
      route.fulfill({ contentType: "text/html", body: "The repository" }),
    );
    await page.goto("/");
    const repositoryRequest = context.waitForEvent("request", (request) =>
      request.url().startsWith("https://github.com/"),
    );
    const newTab = context.waitForEvent("page");
    await gitHubButton(page).click();
    await expect((await newTab).getByText("The repository")).toBeVisible();
    expect(await (await repositoryRequest).allHeaders()).not.toHaveProperty(
      "referer",
    );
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
