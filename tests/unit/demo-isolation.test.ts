import { expect, it, vi } from "vitest";
import { NextRequest } from "next/server";
import { updateSession } from "@/lib/supabase/proxy";
vi.hoisted(() => { process.env.NEXT_PUBLIC_NDINI_PREVIEW = "true"; });

it("blocks operational API writes in synthetic preview mode", async () => {
  const response = await updateSession(new NextRequest("https://demo.example/api/companion/help", {method:"POST"}));
  expect(response.status).toBe(403);
});

it("sends legacy sign up and sign in entry points to the preview account pages", async () => {
  const cases: Array<[string, string]> = [["/start/family", "/signup"], ["/start", "/signup"], ["/login", "/signin"], ["/home", "/app"], ["/c/abc/dashboard", "/"]];
  for (const [from, to] of cases) {
    const response = await updateSession(new NextRequest(`https://demo.example${from}`));
    expect(response.headers.get("location")).toBe(`https://demo.example${to}`);
  }
});

it("serves the account pages in preview mode", async () => {
  for (const path of ["/signin", "/signup", "/app", "/app/diary", "/app/companion"]) {
    const response = await updateSession(new NextRequest(`https://demo.example${path}`));
    expect(response.headers.get("x-middleware-next")).toBe("1");
  }
});

it("allows the demo, nested screens and generated image assets", async () => {
  for (const path of ["/demo", "/demo/companion", "/demo/memories", "/images/demo/david.webp"]) {
    const response = await updateSession(new NextRequest(`https://demo.example${path}`));
    expect(response.headers.get("x-middleware-next")).toBe("1");
  }
});
