import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { en } from "@/i18n/en";
import { t, tDynamic, tList } from "@/i18n";
import { buildCopy } from "../../scripts/sync-i18n";

const root = process.cwd();

function strings(node: unknown, path = ""): Array<[string, string]> {
  if (typeof node === "string") return [[path, node]];
  if (Array.isArray(node)) return node.flatMap((v, i) => strings(v, `${path}[${i}]`));
  if (node && typeof node === "object") return Object.entries(node).flatMap(([k, v]) => strings(v, path ? `${path}.${k}` : k));
  return [];
}

// Any dash character, or a hyphen joining or standing between words.
const DASHES = /[\u2010-\u2015\u2212]|\w-\w|\s-\s/;

describe("user facing copy", () => {
  it("has no dashes or hyphens anywhere in the i18n file", () => {
    const bad = strings(en).filter(([, v]) => DASHES.test(v));
    expect(bad).toEqual([]);
  });

  it("keeps the Edge Function copy in sync with the app copy", () => {
    const copy = readFileSync(join(root, "supabase/functions/_shared/i18n.ts"), "utf8");
    expect(copy).toBe(buildCopy(root));
  });

  it("has no dashes in the seeded guidance library or contacts", () => {
    const sql = readFileSync(join(root, "supabase/migrations/20260919000500_guidance_directory.sql"), "utf8");
    const bodies = [...sql.matchAll(/\$t\$([\s\S]*?)\$t\$/g)].map((m) => m[1]);
    expect(bodies.length).toBeGreaterThan(20);
    for (const body of bodies) expect(DASHES.test(body), body.slice(0, 80)).toBe(false);
  });

  it("has no dash characters in any source file", () => {
    const offenders: string[] = [];
    const walk = (dir: string) => {
      for (const entry of readdirSync(dir, { withFileTypes: true })) {
        const p = join(dir, entry.name);
        if (entry.isDirectory()) walk(p);
        else if (/\.(ts|tsx|sql|css)$/.test(entry.name) && /[\u2012-\u2015]/.test(readFileSync(p, "utf8"))) offenders.push(p);
      }
    };
    for (const dir of ["src", "supabase", "scripts"]) walk(join(root, dir));
    expect(offenders).toEqual([]);
  });

  it("translates keys, fills variables and falls back to the key", () => {
    expect(t("app.name")).toBe("Ndini");
    expect(t("members.expires", { date: "1 May" })).toBe("Expires 1 May");
    expect(tDynamic("roles.carer")).toBe("Carer");
    expect(tDynamic("no.such.key")).toBe("no.such.key");
    expect(tList("wellbeing.questions")).toHaveLength(5);
  });
});
