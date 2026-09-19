import { expect, test } from "@playwright/test";
import { signIn, uniqueEmail } from "./helpers";

// One test for each answer to "Who is setting this up?"

test("the start page offers all four choices", async ({ page }) => {
  await page.goto("/start");
  await expect(page.getByRole("heading", { name: "Who is setting this up?" })).toBeVisible();
  for (const name of ["I am setting this up for myself", "I am family or a guardian", "I am a carer", "I am a friend"]) {
    await expect(page.getByRole("link", { name: new RegExp(name) })).toBeVisible();
  }
});

test("a person sets up Ndini for themselves", async ({ page }) => {
  await signIn(page, uniqueEmail("self"), "/start/self");
  await page.getByLabel("Full name").fill("Chipo Test");
  await page.getByRole("button", { name: "Next" }).click();
  await page.getByLabel(/Likes to be called/).fill("Mai Chipo");
  await page.getByRole("button", { name: "Next" }).click();
  await page.getByLabel(/Favourite thing 1/).fill("Gardening");
  await page.getByRole("button", { name: "Next" }).click();
  await page.getByLabel(/Their name/).fill("Tariro");
  await page.getByLabel(/I am happy for Ndini to keep these details/).check();
  await page.getByRole("button", { name: "Finish" }).click();
  await expect(page.getByRole("heading", { name: "Invite a support person" })).toBeVisible();
  await page.getByRole("button", { name: "Maybe later" }).click();
  await expect(page).toHaveURL(/\/c\/[0-9a-f-]{36}\/dashboard/);
});

test("family sets up a circle for someone they support", async ({ page }) => {
  await signIn(page, uniqueEmail("family"), "/start/family");
  await page.getByLabel("Their full name").fill("Sekuru Test Family");
  await page.getByLabel("Your name").fill("Nyasha");
  await page.getByLabel(/Your relationship to them/).fill("Grandson");
  await page.getByLabel("Given by family on their behalf").check();
  await page.getByLabel("How and when was it given?").fill("Agreed at a family meeting on Sunday.");
  await page.getByRole("button", { name: "Create the circle" }).click();
  await expect(page).toHaveURL(/\/c\/[0-9a-f-]{36}\/setup$/);
});

test("a carer sets up the profile and health stays hidden", async ({ page }) => {
  await signIn(page, uniqueEmail("carer"), "/start/carer");
  await expect(page.getByText(/stay hidden from you until a family Lead/)).toBeVisible();
  await page.getByLabel("Their full name").fill("Gogo Test Carer");
  await page.getByLabel("Your name").fill("Memory");
  await page.getByLabel("Given by family on their behalf").check();
  await page.getByLabel("How and when was it given?").fill("The daughter agreed by phone.");
  await page.getByRole("button", { name: "Create the circle" }).click();
  await expect(page).toHaveURL(/\/c\/[0-9a-f-]{36}\/setup\?invite=lead/);
  const circleUrl = page.url().replace(/\/setup.*$/, "");
  await page.goto(`${circleUrl}/medicines`);
  await expect(page.getByText("Medicines are hidden. A Lead can give you access.")).toBeVisible();
});

test("a friend starts a basic profile and is asked to invite the family", async ({ page }) => {
  await signIn(page, uniqueEmail("friend"), "/start/friend");
  await expect(page.getByRole("link", { name: /Join with a code or link/ })).toBeVisible();
  await page.getByRole("button", { name: /Start a basic profile/ }).click();
  await page.getByLabel("Their full name").fill("Mbuya Test Friend");
  await page.getByLabel("Your name").fill("Farai");
  await page.getByRole("button", { name: "Create the circle" }).click();
  await expect(page).toHaveURL(/\/c\/[0-9a-f-]{36}\/members\?invite=lead/);
  await expect(page.getByTestId("members")).toBeVisible();
});
