import { expect, test } from "@playwright/test";

// Needs a Convex deployment (NEXT_PUBLIC_CONVEX_URL) behind the preview build.
test("a visitor can sign up, try every guide step, sign out and sign back in", async ({ page }) => {
  const email = `tester${Date.now()}@example.com`;
  await page.goto("/");
  await page.getByRole("banner").getByRole("link", { name: "Create free account" }).click();
  await page.getByLabel("Your name").fill("Rudo Moyo");
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password", { exact: true }).fill("correct horse");
  await page.getByLabel("Their name").fill("Gogo");
  await page.getByRole("button", { name: "Create account" }).click();
  await expect(page.getByRole("heading", { name: "Gogo's day" })).toBeVisible();

  await page.getByRole("button", { name: "Mark as done" }).first().click();
  await page.getByRole("navigation").getByRole("link", { name: "Care diary" }).click();
  await page.getByLabel("Your note").fill("We had tea by the window.");
  await page.getByRole("button", { name: "Save note" }).click();
  await expect(page.getByText("We had tea by the window.")).toBeVisible();
  await page.getByRole("navigation").getByRole("link", { name: "Memories" }).click();
  await page.getByRole("button", { name: "Approve for the Companion" }).click();
  await page.getByRole("complementary").getByRole("link", { name: "Open Companion" }).click();
  await page.getByRole("button", { name: /My life/ }).click();
  await expect(page.getByRole("heading", { name: "Sunday lunch with the family" })).toBeVisible();
  await page.getByRole("banner").getByRole("link", { name: "Back to family view" }).click();
  await expect(page.getByText("All done. You have seen how Ndini works.")).toBeVisible();

  await page.getByRole("button", { name: "Sign out" }).first().click();
  await expect(page).toHaveURL(/\/$/);
  await page.goto("/app");
  await expect(page).toHaveURL(/\/signin$/);
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password", { exact: true }).fill("correct horse");
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page.getByText("We had tea by the window.")).toBeVisible();
});

test("the guided tour always offers a way home and a way to sign up", async ({ page }) => {
  await page.goto("/demo");
  for (let step = 1; step < 6; step++) {
    await expect(page.getByText(`Step ${step} of 6`)).toBeVisible();
    await expect(page.getByRole("link", { name: "Sign in" })).toBeVisible();
    await page.locator(".tour-primary").click();
  }
  await expect(page).toHaveURL(/\/demo\/companion$/);
  await page.locator(".tour-primary").click();
  await expect(page).toHaveURL(/\/signup$/);
});
