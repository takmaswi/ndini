import { convexTest } from "convex-test";
import { describe, expect, it } from "vitest";
import { api, internal } from "../../convex/_generated/api";
import schema from "../../convex/schema";

const modules = import.meta.glob("../../convex/**/*.ts");

describe("Convex preview data", () => {
  it("is absent until seeded and contains only the invented circle", async () => {
    const t = convexTest(schema, modules);
    expect(await t.query(api.demo.get)).toBeNull();

    await t.mutation(internal.demo.seed);
    const circle = await t.query(api.demo.get);
    expect(circle).toMatchObject({
      key: "baba-demo",
      name: "Baba Demo's circle",
      personName: "Baba Demo",
    });
  });

  it("does not duplicate the preview circle when seeded twice", async () => {
    const t = convexTest(schema, modules);
    await t.mutation(internal.demo.seed);
    await t.mutation(internal.demo.seed);
    const rows = await t.run((ctx) => ctx.db.query("previewCircles").collect());
    expect(rows).toHaveLength(1);
  });

  it("returns the invented diary entry for the preview dashboard", async () => {
    const t = convexTest(schema, modules);
    await t.mutation(internal.demo.seed);
    const dashboard = await t.query(api.demo.dashboard);
    expect(dashboard.diary).toMatchObject([
      { kind: "mood", score: 4, note: "Enjoyed listening to music this morning." },
    ]);
  });
});
