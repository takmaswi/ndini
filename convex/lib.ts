import { ConvexError } from "convex/values";
import type { QueryCtx } from "./_generated/server";
import type { Doc } from "./_generated/dataModel";

export const SESSION_DAYS = 30;
export const SAMPLE_AUTHOR = "Ndini sample";

export async function sessionUser(ctx: QueryCtx, token: string): Promise<Doc<"users"> | null> {
  if (!token || token.length > 200) return null;
  const session = await ctx.db.query("sessions").withIndex("by_token", (q) => q.eq("token", token)).unique();
  if (!session || session.expiresAt < Date.now()) return null;
  return ctx.db.get(session.userId);
}

export async function requireCircle(ctx: QueryCtx, token: string): Promise<{ user: Doc<"users">; circle: Doc<"circles"> }> {
  const user = await sessionUser(ctx, token);
  if (!user) throw new ConvexError("Your session has ended. Please sign in again.");
  const circle = await ctx.db.query("circles").withIndex("by_owner", (q) => q.eq("ownerId", user._id)).first();
  if (!circle) throw new ConvexError("We could not find your circle.");
  return { user, circle };
}

type Seed = { kind: Doc<"items">["kind"]; title: string; body: string; time: string; done: boolean };

export function sampleItems(personName: string, userName: string, role: Doc<"circles">["role"]): Seed[] {
  const relation = role === "carer" ? "Carer" : role === "friend" ? "Friend" : "Family";
  const items: Seed[] = [
    { kind: "event", time: "08:30", title: "Breakfast and morning tea", body: "A calm start to the day.", done: false },
    { kind: "event", time: "10:00", title: "Morning medicine", body: "Take with water after breakfast.", done: false },
    { kind: "event", time: "14:00", title: "A visit from family", body: `Time together with ${personName}.`, done: false },
    { kind: "event", time: "18:00", title: "Supper and some music", body: "A quiet evening at home.", done: false },
    { kind: "medicine", time: "10:00", title: "Morning tablets", body: "Sample entry. Replace it with the real medicine and dose.", done: false },
    { kind: "memory", time: "", title: "Sunday lunch with the family", body: "Sample memory. Approve it to show it on the Companion, or add your own.", done: false },
    { kind: "note", time: "", title: "Welcome to the care diary", body: "After a visit or a call, write a short note about how the day went. Everyone in the circle can read it.", done: false },
  ];
  if (role !== "self") items.push({ kind: "person", time: "", title: userName, body: relation, done: false });
  return items;
}
