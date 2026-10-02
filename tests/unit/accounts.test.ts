import { convexTest } from "convex-test";
import { describe, expect, it } from "vitest";
import { api } from "../../convex/_generated/api";
import schema from "../../convex/schema";

const modules = import.meta.glob("../../convex/**/*.ts");
const signup = { name: "Rudo Moyo", email: "Rudo@Example.com ", password: "correct horse", role: "family" as const, personName: "Gogo" };

describe("preview accounts", () => {
  it("creates an account with a seeded circle and signs in again", async () => {
    const t = convexTest(schema, modules);
    const { token } = await t.action(api.password.signUp, signup);
    const data = await t.query(api.circle.get, { token });
    expect(data?.circle.personName).toBe("Gogo");
    expect(data?.user.email).toBe("rudo@example.com");
    expect(data?.items.some((item) => item.kind === "event")).toBe(true);
    expect(data?.items.find((item) => item.kind === "person")?.title).toBe("Rudo Moyo");

    const again = await t.action(api.password.signIn, { email: "RUDO@example.com", password: "correct horse" });
    expect(await t.query(api.accounts.me, { token: again.token })).toMatchObject({ name: "Rudo Moyo" });
  });

  it("never stores the password in plain text", async () => {
    const t = convexTest(schema, modules);
    await t.action(api.password.signUp, signup);
    const users = await t.run((ctx) => ctx.db.query("users").collect());
    expect(JSON.stringify(users)).not.toContain("correct horse");
  });

  it("rejects a wrong password, a duplicate email and a short password", async () => {
    const t = convexTest(schema, modules);
    await t.action(api.password.signUp, signup);
    await expect(t.action(api.password.signIn, { email: signup.email, password: "wrong one" })).rejects.toThrow(/do not match/);
    await expect(t.action(api.password.signUp, signup)).rejects.toThrow(/already exists/);
    await expect(t.action(api.password.signUp, { ...signup, email: "new@example.com", password: "short" })).rejects.toThrow(/8 characters/);
  });

  it("keeps circles private to their owner", async () => {
    const t = convexTest(schema, modules);
    const first = await t.action(api.password.signUp, signup);
    const second = await t.action(api.password.signUp, { ...signup, email: "tendai@example.com", personName: "Sekuru" });
    const firstItems = (await t.query(api.circle.get, { token: first.token }))!.items;
    await expect(t.mutation(api.circle.setDone, { token: second.token, id: firstItems[0].id, done: true })).rejects.toThrow(/could not find/);
    await expect(t.mutation(api.circle.remove, { token: second.token, id: firstItems[0].id })).rejects.toThrow(/could not find/);
    expect(await t.query(api.circle.get, { token: "not a real token" })).toBeNull();
  });

  it("adds, approves and removes items, and signs out", async () => {
    const t = convexTest(schema, modules);
    const { token } = await t.action(api.password.signUp, signup);
    const id = await t.mutation(api.circle.add, { token, kind: "memory", title: "Wedding day", body: "1972, Mutare", time: "" });
    await t.mutation(api.circle.setDone, { token, id, done: true });
    let data = await t.query(api.circle.get, { token });
    expect(data?.items.find((item) => item.id === id)).toMatchObject({ done: true, sample: false, author: "Rudo Moyo" });
    await t.mutation(api.circle.remove, { token, id });
    data = await t.query(api.circle.get, { token });
    expect(data?.items.some((item) => item.id === id)).toBe(false);
    await t.mutation(api.accounts.signOut, { token });
    expect(await t.query(api.circle.get, { token })).toBeNull();
  });

  it("locks an account after repeated wrong passwords", async () => {
    const t = convexTest(schema, modules);
    await t.action(api.password.signUp, signup);
    for (let i = 0; i < 8; i++) await expect(t.action(api.password.signIn, { email: signup.email, password: "nope nope" })).rejects.toThrow();
    await expect(t.action(api.password.signIn, { email: signup.email, password: "correct horse" })).rejects.toThrow(/15 minutes/);
  });
});
