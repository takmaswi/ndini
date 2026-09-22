import { internalMutation, query } from "./_generated/server";

// These public queries read only invented preview tables. Real care records
// require identity and circle authorization before any public function exposes them.
const DEMO_KEY = "baba-demo";

export const get = query({
  args: {},
  handler: async (ctx) => {
    return ctx.db
      .query("previewCircles")
      .withIndex("by_key", (q) => q.eq("key", DEMO_KEY))
      .unique();
  },
});

export const dashboard = query({
  args: {},
  handler: async (ctx) => {
    const rows = await ctx.db
      .query("previewDiaryEntries")
      .withIndex("by_circle", (q) => q.eq("circleKey", DEMO_KEY))
      .collect();
    return {
      diary: rows.map((row) => ({
        id: row._id,
        entry_date: row.entryDate,
        kind: row.kind,
        score: row.score,
        note: row.note,
      })),
    };
  },
});

export const seed = internalMutation({
  args: {},
  handler: async (ctx) => {
    const existing = await ctx.db
      .query("previewCircles")
      .withIndex("by_key", (q) => q.eq("key", DEMO_KEY))
      .unique();
    const circleId = existing?._id ?? await ctx.db.insert("previewCircles", {
      key: DEMO_KEY,
      name: "Baba Demo's circle",
      personName: "Baba Demo",
      preferredName: "Baba",
      timezone: "Africa/Harare",
      setupPath: "family",
      createdAt: Date.now(),
    });
    const diary = await ctx.db
      .query("previewDiaryEntries")
      .withIndex("by_circle", (q) => q.eq("circleKey", DEMO_KEY))
      .first();
    if (!diary) {
      await ctx.db.insert("previewDiaryEntries", {
        circleKey: DEMO_KEY,
        entryDate: new Date().toISOString().slice(0, 10),
        kind: "mood",
        score: 4,
        note: "Enjoyed listening to music this morning.",
        createdAt: Date.now(),
      });
    }
    return circleId;
  },
});
