import { expect, test } from "@playwright/test";

test("opens the Convex demo workspace without signing in", async ({ page }) => {
  await page.goto("/login?next=%2Fstart%2Ffamily");
  await expect(page).toHaveURL(/\/home$/);
  await expect(page.getByRole("heading", { name: "Your circles" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Baba" })).toBeVisible();
  await page.getByRole("link", { name: "Open workspace" }).click();
  await expect(page.getByRole("heading", { name: "Today at a glance" })).toBeVisible();
  await expect(page.getByText("Enjoyed listening to music this morning.")).toBeVisible();
  await page.goto("/start/family");
  await expect(page).toHaveURL(/\/home$/);
});

test("shows a retry action when the Convex preview cannot load", async ({ page }) => {
  let allowSuccess = false;
  await page.route("**/api/preview/dashboard", async (route) => {
    if (!allowSuccess) {
      await route.fulfill({ status: 503, body: "Preview unavailable" });
    } else {
      await route.continue();
    }
  });

  await page.goto("/home");
  await page.getByRole("link", { name: "Open workspace" }).click();
  await expect(page.getByText("Something went wrong. Please try again.")).toBeVisible();
  allowSuccess = true;
  await page.getByRole("button", { name: "Try again" }).click();
  await expect(page.getByText("Enjoyed listening to music this morning.")).toBeVisible();
});
