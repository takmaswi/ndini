import { en, type Messages } from "./en";

type Leaves<T, P extends string = ""> = {
  [K in keyof T & string]: T[K] extends string
    ? `${P}${K}`
    : T[K] extends readonly unknown[]
      ? never
      : Leaves<T[K], `${P}${K}.`>;
}[keyof T & string];

export type TKey = Leaves<Messages>;
export type Vars = Record<string, string | number | null | undefined>;

export const messages: Messages = en;

function lookup(key: string): unknown {
  return key.split(".").reduce<unknown>((node, part) => {
    if (node && typeof node === "object" && part in (node as Record<string, unknown>)) {
      return (node as Record<string, unknown>)[part];
    }
    return undefined;
  }, messages);
}

export function interpolate(text: string, vars?: Vars): string {
  if (!vars) return text;
  return text.replace(/\{(\w+)\}/g, (_, name: string) => {
    const value = vars[name];
    return value === undefined || value === null ? "" : String(value);
  });
}

/** Translate a key. Unknown keys return the key itself so gaps are easy to spot. */
export function t(key: TKey, vars?: Vars): string {
  const value = lookup(key);
  return typeof value === "string" ? interpolate(value, vars) : key;
}

/** For keys built at runtime (for example a database enum value). */
export function tDynamic(key: string, vars?: Vars, fallback?: string): string {
  const value = lookup(key);
  return typeof value === "string" ? interpolate(value, vars) : (fallback ?? key);
}

export function tList(key: string): string[] {
  const value = lookup(key);
  return Array.isArray(value) ? (value as string[]) : [];
}
