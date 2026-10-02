"use node";

import { randomBytes, scryptSync, timingSafeEqual } from "node:crypto";
import { ConvexError, v } from "convex/values";
import { action } from "./_generated/server";
import { internal } from "./_generated/api";
import { roleValidator } from "./schema";

const KEY_LENGTH = 64;

function hash(password: string, salt: string): string {
  return scryptSync(password, salt, KEY_LENGTH, { N: 16384, r: 8, p: 1 }).toString("hex");
}

function normaliseEmail(email: string): string {
  return email.trim().toLowerCase();
}

function checkEmail(email: string): void {
  if (email.length > 200 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new ConvexError("Please enter a valid email address.");
}

export const signUp = action({
  args: { name: v.string(), email: v.string(), password: v.string(), role: roleValidator, personName: v.string() },
  handler: async (ctx, args): Promise<{ token: string }> => {
    const email = normaliseEmail(args.email);
    const name = args.name.trim();
    const personName = args.role === "self" ? name : args.personName.trim();
    checkEmail(email);
    if (!name || name.length > 80) throw new ConvexError("Please tell us your name.");
    if (!personName || personName.length > 80) throw new ConvexError("Please tell us the name of the person you support.");
    if (args.password.length < 8 || args.password.length > 200) throw new ConvexError("Your password needs at least 8 characters.");
    const salt = randomBytes(16).toString("hex");
    const token = randomBytes(32).toString("hex");
    await ctx.runMutation(internal.accounts.createAccount, {
      email, name, personName, role: args.role, salt, passwordHash: hash(args.password, salt), token,
    });
    return { token };
  },
});

export const signIn = action({
  args: { email: v.string(), password: v.string() },
  handler: async (ctx, args): Promise<{ token: string }> => {
    const email = normaliseEmail(args.email);
    const user = await ctx.runQuery(internal.accounts.credentials, { email });
    const wrong = "That email and password do not match an account.";
    if (!user) throw new ConvexError(wrong);
    if (user.lockedUntil > Date.now()) throw new ConvexError("Too many attempts. Please wait 15 minutes and try again.");
    const expected = Buffer.from(user.passwordHash, "hex");
    const actual = Buffer.from(hash(args.password.slice(0, 200), user.salt), "hex");
    if (expected.length !== actual.length || !timingSafeEqual(expected, actual)) {
      await ctx.runMutation(internal.accounts.recordFailure, { userId: user._id });
      throw new ConvexError(wrong);
    }
    const token = randomBytes(32).toString("hex");
    await ctx.runMutation(internal.accounts.createSession, { userId: user._id, token });
    return { token };
  },
});
