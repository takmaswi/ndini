import { ConvexError, v } from "convex/values";
import { internalMutation, internalQuery, mutation, query } from "./_generated/server";
import { roleValidator } from "./schema";
import { SAMPLE_AUTHOR, SESSION_DAYS, sampleItems, sessionUser } from "./lib";

const DAY = 24 * 60 * 60 * 1000;

export const createAccount = internalMutation({
  args: { email: v.string(), name: v.string(), personName: v.string(), role: roleValidator, salt: v.string(), passwordHash: v.string(), token: v.string() },
  handler: async (ctx, args) => {
    const existing = await ctx.db.query("users").withIndex("by_email", (q) => q.eq("email", args.email)).unique();
    if (existing) throw new ConvexError("An account with this email already exists. Please sign in instead.");
    const now = Date.now();
    const userId = await ctx.db.insert("users", { email: args.email, name: args.name, passwordHash: args.passwordHash, salt: args.salt, failedAttempts: 0, lockedUntil: 0, createdAt: now });
    await ctx.db.insert("sessions", { userId, token: args.token, expiresAt: now + SESSION_DAYS * DAY });
    const circleId = await ctx.db.insert("circles", { ownerId: userId, personName: args.personName, role: args.role, companionSeen: false, createdAt: now });
    for (const [index, item] of sampleItems(args.personName, args.name, args.role).entries()) {
      await ctx.db.insert("items", { circleId, ...item, author: SAMPLE_AUTHOR, createdAt: now - index });
    }
    return userId;
  },
});

export const credentials = internalQuery({
  args: { email: v.string() },
  handler: async (ctx, { email }) => ctx.db.query("users").withIndex("by_email", (q) => q.eq("email", email)).unique(),
});

export const recordFailure = internalMutation({
  args: { userId: v.id("users") },
  handler: async (ctx, { userId }) => {
    const user = await ctx.db.get(userId);
    if (!user) return;
    const failedAttempts = user.failedAttempts + 1;
    await ctx.db.patch(userId, failedAttempts >= 8 ? { failedAttempts: 0, lockedUntil: Date.now() + 15 * 60 * 1000 } : { failedAttempts });
  },
});

export const createSession = internalMutation({
  args: { userId: v.id("users"), token: v.string() },
  handler: async (ctx, { userId, token }) => {
    await ctx.db.patch(userId, { failedAttempts: 0, lockedUntil: 0 });
    await ctx.db.insert("sessions", { userId, token, expiresAt: Date.now() + SESSION_DAYS * DAY });
  },
});

export const signOut = mutation({
  args: { token: v.string() },
  handler: async (ctx, { token }) => {
    const session = await ctx.db.query("sessions").withIndex("by_token", (q) => q.eq("token", token)).unique();
    if (session) await ctx.db.delete(session._id);
  },
});

export const me = query({
  args: { token: v.string() },
  handler: async (ctx, { token }) => {
    const user = await sessionUser(ctx, token);
    if (!user) return null;
    return { name: user.name, email: user.email };
  },
});
