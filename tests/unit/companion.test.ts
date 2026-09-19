import { describe, expect, it } from "vitest";
import { checkPin, hashPin, isValidPin } from "@/lib/companion/pin";
import { enabledTiles } from "@/lib/companion/tiles";
import { buildPairs, choicesFor, isPair, parseSortData, parseSortLines, placePiece, puzzleDone, shuffle } from "@/lib/companion/games";
import { safeNext } from "@/lib/nav";

// Deterministic "random" numbers for repeatable shuffles.
function seq(...values: number[]) {
  let i = 0;
  return () => values[i++ % values.length];
}

describe("Circle PIN", () => {
  it("accepts four to six digits only", () => {
    expect(isValidPin("1234")).toBe(true);
    expect(isValidPin("123456")).toBe(true);
    expect(isValidPin("123")).toBe(false);
    expect(isValidPin("12a4")).toBe(false);
  });

  it("checks offline against a hash salted with the circle", async () => {
    const hash = await hashPin("circle-a", "1234");
    expect(hash).toMatch(/^[0-9a-f]{64}$/);
    expect(await checkPin("circle-a", "1234", hash)).toBe(true);
    expect(await checkPin("circle-a", "4321", hash)).toBe(false);
    expect(await checkPin("circle-b", "1234", hash)).toBe(false);
    expect(await checkPin("circle-a", "1234", null)).toBe(false);
  });
});

describe("tiles", () => {
  it("keeps Talk with me off by default and needs AI", () => {
    expect(enabledTiles(null, true)).not.toContain("talk");
    expect(enabledTiles({ talk: true }, true)).toContain("talk");
    expect(enabledTiles({ talk: true }, false)).not.toContain("talk");
    expect(enabledTiles({ music: false }, true)).not.toContain("music");
  });
});

describe("activities", () => {
  it("shuffles without losing items", () => {
    expect(shuffle([1, 2, 3, 4], seq(0.9, 0.1, 0.5)).sort()).toEqual([1, 2, 3, 4]);
  });

  it("builds matching pairs from distinct photos", () => {
    const cards = buildPairs(["a", "b", "c", "d", "a"], 3, seq(0.3, 0.7, 0.1));
    expect(cards).toHaveLength(6);
    const [x, y] = cards.filter((c) => c.mediaId === cards[0].mediaId);
    expect(isPair(x, y)).toBe(true);
    expect(isPair(x, x)).toBe(false);
  });

  it("always offers the right ending", () => {
    const options = choicesFor({ start: "Chara chimwe", end: "hachitswanyi inda", options: ["a", "b", "c"] });
    expect(options).toContain("hachitswanyi inda");
    expect(options).toHaveLength(3);
  });

  it("reads sort games from the admin form and the database", () => {
    expect(parseSortLines("Cup: 1\nSpoon=2\nbad line")).toEqual([
      { label: "Cup", group: 0 },
      { label: "Spoon", group: 1 },
    ]);
    expect(parseSortData({ groups: ["Kitchen", "Garden"], items: [{ label: "Cup", group: 0 }, { label: "Hoe", group: 1 }] })?.items).toHaveLength(2);
    expect(parseSortData({ groups: ["one"] })).toBeNull();
  });

  it("only lets a puzzle piece go where it belongs", () => {
    const empty = [null, null, null, null];
    expect(placePiece(empty, 2, 1)).toBe(empty);
    const placed = [0, 1, 2].reduce<Array<number | null>>((p, i) => placePiece(p, i, i), empty);
    expect(puzzleDone(placed)).toBe(false);
    expect(puzzleDone(placePiece(placed, 3, 3))).toBe(true);
  });
});

describe("safe redirects", () => {
  it("only allows same site paths", () => {
    expect(safeNext("/c/abc/dashboard")).toBe("/c/abc/dashboard");
    expect(safeNext("//evil.example")).toBe("/home");
    expect(safeNext("https://evil.example")).toBe("/home");
    expect(safeNext(null)).toBe("/home");
  });
});
