import { expect, test } from "@playwright/test";

test("Companion Help clearly simulates a request without contacting anyone", async ({ page }) => {
  const requests: string[] = [];
  page.on("request", (request) => {
    if (request.method() !== "GET") requests.push(request.url());
  });
  await page.goto("/demo/companion");
  await expect(page.getByRole("heading", { name: "Good morning, David." })).toBeVisible();
  await page.getByRole("button", { name: "Help", exact: true }).click();
  await expect(page.getByText("This is a demo. Nobody will be contacted.")).toBeVisible();
  await page.getByRole("button", { name: "Show a demo request" }).click();
  await expect(page.getByRole("status")).toContainText("Demo request shown. Nobody has been contacted.");
  expect(requests.filter((url) => url.includes("/api/"))).toEqual([]);
  await page.getByRole("button", { name: "Home", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Good morning, David." })).toBeVisible();
});

test("Companion music has local audio and pending memories stay private", async ({ page }) => {
  await page.goto("/demo/companion");
  await page.getByRole("button", { name: "My life", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Time with family" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "An afternoon in the garden" })).toHaveCount(0);
  await page.getByRole("button", { name: "Home", exact: true }).click();
  await page.getByRole("button", { name: "My music", exact: true }).click();
  await expect(page.locator("audio")).toHaveAttribute("controls", "");
  await expect(page.locator("audio source")).toHaveAttribute("src", "/samples/demo-music.wav");
});

test("Companion stays usable on a narrow screen and reports unavailable speech", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 760 });
  await page.addInitScript(() => {
    Object.defineProperty(window, "speechSynthesis", { value: undefined, configurable: true });
  });
  await page.goto("/demo/companion");
  await page.getByRole("button", { name: "Read aloud", exact: true }).click();
  await expect(page.getByRole("status")).toContainText("Read aloud is unavailable in this browser.");
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  for (const label of ["Home", "Help", "Read aloud"]) {
    const bounds = await page.getByRole("button", { name: label, exact: true }).boundingBox();
    expect(bounds?.height).toBeGreaterThanOrEqual(64);
  }
});
