// Copies the single i18n file into the Edge Functions folder so Deno can use it.
// The source of truth is src/i18n/en.ts. A unit test checks the copy is current.
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

export const HEADER = "// GENERATED from src/i18n/en.ts by scripts/sync-i18n.ts. Do not edit here.\n";

export function buildCopy(root: string): string {
  return HEADER + readFileSync(join(root, "src/i18n/en.ts"), "utf8");
}

const root = process.cwd();
if (process.argv[1]?.includes("sync-i18n")) {
  writeFileSync(join(root, "supabase/functions/_shared/i18n.ts"), buildCopy(root));
  console.log("i18n copied to supabase/functions/_shared/i18n.ts");
}
