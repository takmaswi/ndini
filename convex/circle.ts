import { ConvexError, v } from "convex/values";
import { mutation, query } from "./_generated/server";
import { kindValidator } from "./schema";
import { SAMPLE_AUTHOR, requireCircle, sampleItems, sessionUser } from "./lib";

const limits = { title: 120, body: 1000, time: 5 };

export const get = query({
  args: { token: v.string() },
  handler: async (ctx, { token }) => {
    const user = await sessionUser(ctx, token);
    if (!user) return null;
    const circle = await ctx.db.query("circles").withIndex("by_owner", (q) => q.eq("ownerId", user._id)).first();
    if (!circle) return null;
    const items = await ctx.db.query("items").withIndex("by_circle", (q) => q.eq("circleId", circle._id)).collect();
    return {
      user: { name: user.name, email: user.email },
      circle: { personName: circle.personName, role: circle.role, companionSeen: circle.companionSeen },
      items: items
        .sort((a, b) => b.createdAt - a.createdAt)
        .map((item) => ({ id: item._id, kind: item.kind, title: item.title, body: item.body, time: item.time, done: item.done, author: item.author, sample: item.author === SAMPLE_AUTHOR, createdAt: item.createdAt })),
    };
  },
});

export const add = mutation({
  args: { token: v.string(), kind: kindValidator, title: v.string(), body: v.string(), time: v.string() },
  handler: async (ctx, args) => {
    const { user, circle } = await requireCircle(ctx, args.token);
    const title = args.title.trim();
    const body = args.body.trim();
    const time = args.time.trim();
    if (!title && !body) throw new ConvexError("Please write something first.");
    if (title.length > limits.title || body.length > limits.body) throw new ConvexError("That is a little too long.");
    if (time && !/^([01]\d|2[0-3]):[0-5]\d$/.test(time)) throw new ConvexError("Please choose a time.");
    const count = (await ctx.db.query("items").withIndex("by_circle", (q) => q.eq("circleId", circle._id)).collect()).length;
    if (count >= 300) throw new ConvexError("This preview circle is full. Remove something first.");
    // Memories added by family wait for approval before the Companion shows them.
    return ctx.db.insert("items", { circleId: circle._id, kind: args.kind, title, body, time, done: false, author: user.name, createdAt: Date.now() });
  },
});

export const setDone = mutation({
  args: { token: v.string(), id: v.id("items"), done: v.boolean() },
  handler: async (ctx, { token, id, done }) => {
    const { circle } = await requireCircle(ctx, token);
    const item = await ctx.db.get(id);
    if (!item || item.circleId !== circle._id) throw new ConvexError("We could not find that item.");
    await ctx.db.patch(id, { done });
  },
});

export const remove = mutation({
  args: { token: v.string(), id: v.id("items") },
  handler: async (ctx, { token, id }) => {
    const { circle } = await requireCircle(ctx, token);
    const item = await ctx.db.get(id);
    if (!item || item.circleId !== circle._id) throw new ConvexError("We could not find that item.");
    await ctx.db.delete(id);
  },
});

export const markCompanionSeen = mutation({
  args: { token: v.string() },
  handler: async (ctx, { token }) => {
    const { circle } = await requireCircle(ctx, token);
    if (!circle.companionSeen) await ctx.db.patch(circle._id, { companionSeen: true });
  },
});

export const rename = mutation({
  args: { token: v.string(), personName: v.string() },
  handler: async (ctx, { token, personName }) => {
    const { circle } = await requireCircle(ctx, token);
    const name = personName.trim();
    if (!name || name.length > 80) throw new ConvexError("Please enter a name.");
    await ctx.db.patch(circle._id, { personName: name });
  },
});

export const startOver = mutation({
  args: { token: v.string() },
  handler: async (ctx, { token }) => {
    const { user, circle } = await requireCircle(ctx, token);
    const items = await ctx.db.query("items").withIndex("by_circle", (q) => q.eq("circleId", circle._id)).collect();
    for (const item of items) await ctx.db.delete(item._id);
    const now = Date.now();
    for (const [index, item] of sampleItems(circle.personName, user.name, circle.role).entries()) {
      await ctx.db.insert("items", { circleId: circle._id, ...item, author: SAMPLE_AUTHOR, createdAt: now - index });
    }
    await ctx.db.patch(circle._id, { companionSeen: false });
  },
});
