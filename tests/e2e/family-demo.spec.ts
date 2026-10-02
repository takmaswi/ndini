import { expect, test } from "@playwright/test";

test("a diary note is trimmed, saved in this tab and shown in the handover", async ({ page }) => {
  await page.goto("/demo/diary");
  const note = page.getByRole("textbox", { name: "Add a note" });
  await note.fill("   David enjoyed looking through the garden photographs.   ");
  await page.getByRole("button", { name: "Save note", exact: true }).click();
  await expect(page.getByRole("status")).toContainText("Note saved in this tab");
  await expect(note).toHaveValue("");
  await expect(page.getByText("David enjoyed looking through the garden photographs.", { exact: true })).toBeVisible();
  await page.getByRole("link", { name: "Today", exact: true }).click();
  await expect(page.getByText("David enjoyed looking through the garden photographs.", { exact: true })).toBeVisible();
  await page.reload();
  await expect(page.getByText("David enjoyed looking through the garden photographs.", { exact: true })).toBeVisible();
});

test("the diary prevents blank notes and bounds the entered text", async ({ page }) => {
  await page.goto("/demo/diary");
  const note = page.getByRole("textbox", { name: "Add a note" });
  const save = page.getByRole("button", { name: "Save note", exact: true });
  await expect(save).toBeDisabled();
  await note.fill("   ");
  await expect(save).toBeDisabled();
  await note.fill("A".repeat(1005));
  await expect(note).toHaveValue("A".repeat(1000));
});

test("a reviewed memory remains approved when returning to the page", async ({ page }) => {
  await page.goto("/demo/memories");
  await page.getByRole("button", { name: "Approve for Companion", exact: true }).click();
  await expect(page.getByText("Approved for Companion", { exact: true })).toBeVisible();
  await expect(page.getByRole("link", { name: "Open Companion", exact: true }).last()).toBeFocused();
  await expect(page.getByRole("button", { name: "Approve for Companion", exact: true })).toHaveCount(0);
  await page.reload();
  await expect(page.getByText("Approved for Companion", { exact: true })).toBeVisible();
  await expect(page.getByRole("link", { name: "Open Companion", exact: true }).last()).toHaveAttribute("href", "/demo/companion");
});

test("simulated visit and medicine records can be reset only after confirmation", async ({ page }) => {
  await page.goto("/demo");
  await page.getByRole("button", { name: "Mark visit complete", exact: true }).click();
  await expect(page.getByRole("status")).toContainText("Visit marked complete");
  await expect(page.getByRole("status")).toBeFocused();
  await page.getByRole("link", { name: "Care plan", exact: true }).click();
  await page.getByRole("button", { name: "Mark as taken in demo", exact: true }).click();
  await expect(page.getByText("Marked as taken in demo", { exact: true })).toBeVisible();
  await expect(page.getByRole("status")).toBeFocused();
  await page.getByRole("button", { name: "Reset demo", exact: true }).click();
  await expect(page.getByRole("button", { name: "Reset this tab", exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Keep changes", exact: true }).click();
  await expect(page.getByText("Marked as taken in demo", { exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Reset demo", exact: true }).click();
  await page.getByRole("button", { name: "Reset this tab", exact: true }).click();
  await expect(page.getByRole("button", { name: "Mark as taken in demo", exact: true })).toBeVisible();
  await page.getByRole("link", { name: "Today", exact: true }).click();
  await expect(page.getByRole("button", { name: "Mark visit complete", exact: true })).toBeVisible();
});

test("the people details disclose sample roles without offering a real call", async ({ page }) => {
  await page.goto("/demo/people");
  await page.getByText("About Tendai", { exact: true }).click();
  await expect(page.getByText("David's son. He visits in the afternoon and enjoys looking through family photographs with his father.", { exact: true })).toBeVisible();
  await expect(page.getByText("Sample people. Contacting someone is not available in this demo.", { exact: true })).toBeVisible();
  await expect(page.locator('a[href^="tel:"]')).toHaveCount(0);
});

test("resetting the diary removes saved notes and the old save confirmation", async ({ page }) => {
  await page.goto("/demo/diary");
  await page.getByRole("textbox", { name: "Add a note" }).fill("A sample note to clear.");
  await page.getByRole("button", { name: "Save note", exact: true }).click();
  await expect(page.getByRole("status")).toContainText("Note saved in this tab");
  await page.getByRole("button", { name: "Reset demo", exact: true }).click();
  await page.getByRole("button", { name: "Reset this tab", exact: true }).click();
  await expect(page.getByText("A sample note to clear.", { exact: true })).toHaveCount(0);
  await expect(page.getByText("Note saved in this tab", { exact: true })).toHaveCount(0);
});

test("family navigation is visible without a drawer at 320 pixels", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 740 });
  await page.goto("/demo");
  for (const label of ["Today", "Care diary", "Memories", "People", "Care plan"]) {
    await expect(page.getByRole("link", { name: label, exact: true })).toBeVisible();
  }
  await expect(page.getByRole("heading", { name: "David's day", exact: true })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
});
