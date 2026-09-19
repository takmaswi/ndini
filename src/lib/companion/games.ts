// Pure helpers for the no fail activities. Nothing here keeps a score.

export type Rand = () => number;

export function shuffle<T>(items: readonly T[], rand: Rand = Math.random): T[] {
  const out = [...items];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

export type PairCard = { key: string; mediaId: string };

/** Two cards per photo, shuffled. Uses at most `pairs` distinct photos. */
export function buildPairs(mediaIds: string[], pairs = 3, rand: Rand = Math.random): PairCard[] {
  const chosen = shuffle([...new Set(mediaIds)], rand).slice(0, pairs);
  return shuffle(
    chosen.flatMap((id) => [
      { key: `${id}:a`, mediaId: id },
      { key: `${id}:b`, mediaId: id },
    ]),
    rand,
  );
}

export function isPair(a: PairCard, b: PairCard): boolean {
  return a.mediaId === b.mediaId && a.key !== b.key;
}

export type ChoiceItem = { start: string; end: string; options: string[] };

/** The right ending plus up to two others, in a random order. */
export function choicesFor(item: ChoiceItem, rand: Rand = Math.random): string[] {
  const others = item.options.filter((o) => o && o !== item.end).slice(0, 2);
  return shuffle([item.end, ...others], rand);
}

export type SortData = { groups: [string, string]; items: Array<{ label: string; group: 0 | 1 }> };

/** Accepts activity data from the database and returns a clean sort game, or null. */
export function parseSortData(data: unknown): SortData | null {
  if (!data || typeof data !== "object") return null;
  const d = data as { groups?: unknown; items?: unknown };
  if (!Array.isArray(d.groups) || d.groups.length !== 2 || !Array.isArray(d.items)) return null;
  const items = d.items
    .map((raw) => {
      const r = raw as { label?: unknown; group?: unknown };
      const group = Number(r.group);
      return typeof r.label === "string" && (group === 0 || group === 1) ? { label: r.label, group: group as 0 | 1 } : null;
    })
    .filter((x): x is { label: string; group: 0 | 1 } => x !== null);
  if (items.length < 2) return null;
  return { groups: [String(d.groups[0]), String(d.groups[1])], items };
}

/** "Cup: 1" lines from the admin form into sort items (1 = first group, 2 = second). */
export function parseSortLines(text: string): Array<{ label: string; group: 0 | 1 }> {
  return text
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => {
      const m = line.match(/^(.*?)[:=]\s*([12])$/);
      return m ? { label: m[1].trim(), group: (Number(m[2]) - 1) as 0 | 1 } : null;
    })
    .filter((x): x is { label: string; group: 0 | 1 } => x !== null && x.label.length > 0);
}

export const PUZZLE_SLOTS = [0, 1, 2, 3] as const;

/** Four piece puzzle: a piece snaps in only where it belongs. Returns the new placement. */
export function placePiece(placed: Array<number | null>, piece: number, slot: number): Array<number | null> {
  if (piece !== slot || placed[slot] !== null) return placed;
  return placed.map((p, i) => (i === slot ? piece : p));
}

export function puzzleDone(placed: Array<number | null>): boolean {
  return placed.every((p, i) => p === i);
}

export function pickPraise(list: string[], rand: Rand = Math.random): string {
  return list[Math.floor(rand() * list.length)] ?? "";
}
