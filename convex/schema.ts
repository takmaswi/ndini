import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";

export const roleValidator = v.union(v.literal("self"), v.literal("family"), v.literal("carer"), v.literal("friend"));
export const kindValidator = v.union(v.literal("note"), v.literal("event"), v.literal("person"), v.literal("memory"), v.literal("medicine"));

export default defineSchema({
  previewCircles: defineTable({
    key: v.string(),
    name: v.string(),
    personName: v.string(),
    preferredName: v.string(),
    timezone: v.string(),
    setupPath: v.string(),
    createdAt: v.number(),
  }).index("by_key", ["key"]),
  previewDiaryEntries: defineTable({
    circleKey: v.string(),
    entryDate: v.string(),
    kind: v.string(),
    score: v.number(),
    note: v.string(),
    createdAt: v.number(),
  }).index("by_circle", ["circleKey"]),

  // Tester accounts for the public preview. Passwords are stored as scrypt hashes only.
  users: defineTable({
    email: v.string(),
    name: v.string(),
    passwordHash: v.string(),
    salt: v.string(),
    failedAttempts: v.number(),
    lockedUntil: v.number(),
    createdAt: v.number(),
  }).index("by_email", ["email"]),
  sessions: defineTable({
    userId: v.id("users"),
    token: v.string(),
    expiresAt: v.number(),
  }).index("by_token", ["token"]).index("by_user", ["userId"]),
  circles: defineTable({
    ownerId: v.id("users"),
    personName: v.string(),
    role: roleValidator,
    companionSeen: v.boolean(),
    createdAt: v.number(),
  }).index("by_owner", ["ownerId"]),
  items: defineTable({
    circleId: v.id("circles"),
    kind: kindValidator,
    title: v.string(),
    body: v.string(),
    time: v.string(),
    done: v.boolean(),
    author: v.string(),
    createdAt: v.number(),
  }).index("by_circle", ["circleId"]),
});
