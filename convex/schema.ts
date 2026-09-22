import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";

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
});
