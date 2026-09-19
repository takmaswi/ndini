import { expect, test, type Page } from "@playwright/test";
import { demoCircleId, signIn } from "./helpers";

async function openCompanion(page: Page) {
  await signIn(page, "lead.demo@example.com");
  const cid = await demoCircleId();
  await page.goto(`/companion?circle=${cid}`);
  await expect(page.getByTestId("companion-greeting")).toBeVisible({ timeout: 60_000 });
  return cid;
}

test("Companion moves with big buttons and ignores swipes", async ({ page }) => {
  await openCompanion(page);

  // Design rules: large text and large touch targets.
  const fontSize = await page.locator(".companion").evaluate((el) => parseFloat(getComputedStyle(el).fontSize));
  expect(fontSize).toBeGreaterThanOrEqual(24);
  const home = await page.getByTestId("home-button").boundingBox();
  expect(home!.height).toBeGreaterThanOrEqual(72);
  const tile = await page.getByTestId("tile-people").boundingBox();
  expect(tile!.height).toBeGreaterThanOrEqual(72);
  await expect(page.getByTestId("read-aloud")).toBeVisible();

  await page.getByTestId("tile-life").click();
  const name = page.getByTestId("chapter-title");
  await expect(name).toBeVisible();
  const first = await name.textContent();

  // A swipe (touch or mouse drag) must not change the screen.
  const box = (await page.locator("main").boundingBox())!;
  const y = box.y + box.height / 2;
  await page.mouse.move(box.x + box.width * 0.8, y);
  await page.mouse.down();
  await page.mouse.move(box.x + box.width * 0.1, y, { steps: 10 });
  await page.mouse.up();
  await page.locator("main").dispatchEvent("touchstart", { touches: [{ identifier: 1, clientX: 800, clientY: y }] }).catch(() => undefined);
  await page.locator("main").dispatchEvent("touchend", { changedTouches: [{ identifier: 1, clientX: 100, clientY: y }] }).catch(() => undefined);
  await expect(name).toHaveText(first!);

  // Arrows do move.
  await page.getByTestId("arrow-next").click();
  await expect(name).not.toHaveText(first!);
  await page.getByTestId("arrow-back").click();
  await expect(name).toHaveText(first!);

  // Home is always there.
  await page.getByTestId("home-button").click();
  await expect(page.getByTestId("companion-greeting")).toBeVisible();
  await page.getByTestId("tile-today").click();
  await expect(page.getByTestId("home-button")).toBeVisible();
  await page.getByTestId("home-button").click();
  await expect(page.getByTestId("tile-people")).toBeVisible();
});

test("leaving the Companion needs the Circle PIN", async ({ page }) => {
  const cid = await openCompanion(page);
  await page.getByTestId("leave-button").click();
  const dialog = page.getByRole("dialog");
  await expect(dialog).toBeVisible();
  for (const d of "9999") await dialog.getByRole("button", { name: d, exact: true }).click();
  await dialog.getByTestId("pin-submit").click();
  await expect(dialog.getByRole("alert")).toBeVisible();
  for (const d of "1234") await dialog.getByRole("button", { name: d, exact: true }).click();
  await dialog.getByTestId("pin-submit").click();
  await expect(page).toHaveURL(new RegExp(`/c/${cid}/dashboard`));
});

test("Companion works offline after the first load", async ({ page, context }) => {
  await openCompanion(page);
  // Wait for the service worker to control the page and for media to be saved.
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready;
  });
  await page.reload();
  await expect(page.getByTestId("companion-greeting")).toBeVisible({ timeout: 60_000 });
  await page.waitForFunction(() => Boolean(navigator.serviceWorker.controller));
  await page.waitForTimeout(3000);

  await context.setOffline(true);
  await page.reload();
  await expect(page.getByTestId("companion-greeting")).toBeVisible({ timeout: 30_000 });
  await page.getByTestId("tile-people").click();
  await expect(page.getByRole("heading", { name: "My people" })).toBeVisible();
  const img = page.locator("main img").first();
  await expect(img).toBeVisible();
  expect(await img.evaluate((el: HTMLImageElement) => el.naturalWidth)).toBeGreaterThan(0);
  await context.setOffline(false);
});
