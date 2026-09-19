import { readFileSync } from "node:fs";
import { expect, test } from "@playwright/test";
import { admin, demoCircleId, signIn } from "./helpers";

async function userId(email: string): Promise<string> {
  const { data } = await admin().from("users_profile").select("id").eq("email", email).single();
  return data!.id as string;
}

test("a Lead approves a memory from the inbox", async ({ page }) => {
  const cid = await demoCircleId();
  const title = `E2E memory ${Date.now()}`;
  const { data: memory, error } = await admin()
    .from("memories")
    .insert({ circle_id: cid, kind: "written", status: "pending", title, body: "Baba sang at every wedding.", submitted_by: await userId("family.demo@example.com") })
    .select("id")
    .single();
  expect(error).toBeNull();

  await signIn(page, "lead.demo@example.com", `/c/${cid}/inbox`);
  const card = page.getByRole("listitem").filter({ hasText: title });
  await expect(card).toBeVisible();
  await card.getByTestId("approve").click();
  await expect(card).toHaveCount(0);

  const { data: after } = await admin().from("memories").select("status, approved_by").eq("id", memory!.id).single();
  expect(after!.status).toBe("approved");
  expect(after!.approved_by).toBe(await userId("lead.demo@example.com"));
});

test("a carer with health access logs a medicine as given", async ({ page }) => {
  const cid = await demoCircleId();
  const soon = new Date(Date.now() + 2 * 3600_000);
  const time = `${String(soon.getHours()).padStart(2, "0")}:${String(soon.getMinutes()).padStart(2, "0")}`;
  const name = `E2E Vitamin ${Date.now()}`;
  const { data: med } = await admin().from("medications").insert({ circle_id: cid, name, dose: "1 tablet", times: [time] }).select("id").single();
  try {
    await signIn(page, "carer.demo@example.com", `/c/${cid}/medicines`);
    const dose = page.getByRole("listitem").filter({ hasText: name });
    await expect(dose).toBeVisible();
    await dose.getByRole("button", { name: "Given" }).click();
    await expect(dose.getByText(/given at \d\d:\d\d by/)).toBeVisible();
    const { data: logs } = await admin().from("medication_logs").select("status").eq("medication_id", med!.id);
    expect(logs).toEqual([{ status: "given" }]);
  } finally {
    await admin().from("medications").delete().eq("id", med!.id);
  }
});

test("a friend cannot open medicines", async ({ page }) => {
  const cid = await demoCircleId();
  await signIn(page, "friend.demo@example.com", `/c/${cid}/medicines`);
  await expect(page.getByText(/do not have access|Medicines are hidden/)).toBeVisible();
  await expect(page.getByRole("button", { name: "Given" })).toHaveCount(0);
});

test("a Lead downloads the doctor summary PDF", async ({ page }) => {
  const cid = await demoCircleId();
  await signIn(page, "lead.demo@example.com", `/c/${cid}/doctor`);
  await page.getByLabel(/Questions for the doctor/).fill("Is the poor drinking a concern?");
  const [download] = await Promise.all([page.waitForEvent("download"), page.getByTestId("doctor-pdf").click()]);
  expect(download.suggestedFilename()).toMatch(/^ndini_doctor_summary_.*\.pdf$/);
  const path = await download.path();
  const head = readFileSync(path!).subarray(0, 5).toString();
  expect(head).toBe("%PDF-");
});

test("the public emergency page shows only the card, with call buttons", async ({ page }) => {
  const cid = await demoCircleId();
  const { data: card } = await admin().from("emergency_cards").select("token, first_name").eq("circle_id", cid).single();
  await page.goto(`/e/${card!.token}`);
  await expect(page.getByTestId("card-name")).toContainText(card!.first_name);
  await expect(page.getByText("I live with dementia.")).toBeVisible();
  const call = page.getByRole("link", { name: /^Call / }).first();
  await expect(call).toHaveAttribute("href", /^tel:/);
  await expect(page.getByText(/Donepezil|diagnosis/i)).toHaveCount(0);

  await page.goto("/e/this-token-does-not-exist-123");
  await expect(page.getByTestId("card-invalid")).toBeVisible();
});
