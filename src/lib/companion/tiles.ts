export const TILE_KEYS = ["today", "who", "people", "life", "music", "remember", "activities", "calm", "reminders", "help", "talk"] as const;
export type TileKey = (typeof TILE_KEYS)[number];

export const DEFAULT_TILES: Record<TileKey, boolean> = {
  today: true,
  who: true,
  people: true,
  life: true,
  music: true,
  remember: true,
  activities: true,
  calm: true,
  reminders: true,
  help: true,
  talk: false,
};

/** Tiles to show: the Lead's choices, and Talk only when AI is on for the circle. */
export function enabledTiles(tiles: Partial<Record<string, boolean>> | null | undefined, aiOn: boolean): TileKey[] {
  const merged = { ...DEFAULT_TILES, ...(tiles ?? {}) };
  return TILE_KEYS.filter((k) => merged[k] && (k !== "talk" || aiOn));
}
