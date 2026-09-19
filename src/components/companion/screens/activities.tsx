"use client";

import { useMemo, useState } from "react";
import {
  Bed,
  Brush,
  CookingPot,
  Coffee,
  Egg,
  Flower2,
  Image as ImageIcon,
  LayoutGrid,
  Moon,
  Music,
  Puzzle,
  Quote,
  Shovel,
  Shapes,
  Star,
  Sun,
  Sunrise,
  TreeDeciduous,
  Utensils,
  RotateCcw,
  type LucideIcon,
} from "lucide-react";
import { buildPairs, choicesFor, isPair, parseSortData, pickPraise, placePiece, puzzleDone, shuffle, type ChoiceItem, type PairCard, type SortData } from "@/lib/companion/games";
import { useCompanion, useScreenText } from "../context";
import { ArrowNav, BigButton } from "../parts";
import { messages, t, tDynamic, tList } from "@/i18n";

type Kind = "pairs" | "sort" | "proverb" | "song_line" | "puzzle" | "colouring";

const KIND_ICON: Record<Kind, LucideIcon> = { pairs: LayoutGrid, sort: Shapes, proverb: Quote, song_line: Music, puzzle: Puzzle, colouring: Brush };
const KIND_LABEL: Record<Kind, string> = {
  pairs: "companion.activities.pairs",
  sort: "companion.activities.sort",
  proverb: "companion.activities.proverb",
  song_line: "companion.activities.songLine",
  puzzle: "companion.activities.puzzle",
  colouring: "companion.activities.colouring",
};
const KIND_HELP: Record<Kind, string> = {
  pairs: "companion.activities.pairsHelp",
  sort: "companion.activities.sortHelp",
  proverb: "companion.activities.proverbHelp",
  song_line: "companion.activities.songLineHelp",
  puzzle: "companion.activities.puzzleHelp",
  colouring: "companion.activities.colouringHelp",
};

const ITEM_ICONS: Record<string, LucideIcon> = {
  cup: Coffee,
  pot: CookingPot,
  utensils: Utensils,
  spade: Shovel,
  flower: Flower2,
  tree: TreeDeciduous,
  sun: Sun,
  sunrise: Sunrise,
  egg: Egg,
  moon: Moon,
  star: Star,
  bed: Bed,
};

function usePhotos(): string[] {
  const { snap, url } = useCompanion();
  return useMemo(() => {
    const ids = [
      ...snap.people.map((p) => p.photo_media_id),
      ...snap.memories.filter((m) => m.media_kind === "image").map((m) => m.media_id),
      snap.person.photo_media_id,
    ];
    return [...new Set(ids.filter((id): id is string => Boolean(id && url(id))))];
  }, [snap, url]);
}

function useChoiceItems(kind: "proverb" | "song_line"): ChoiceItem[] {
  const { snap } = useCompanion();
  const own = snap.activities
    .filter((a) => a.kind === kind)
    .map((a) => a.data as Partial<ChoiceItem>)
    .filter((d): d is ChoiceItem => typeof d.start === "string" && typeof d.end === "string")
    .map((d) => ({ ...d, options: Array.isArray(d.options) ? d.options : [] }));
  const defaults = kind === "proverb" ? messages.companion.activities.defaults.proverbs : messages.companion.activities.defaults.songs;
  return own.length ? own : defaults.map((d) => ({ start: d.start, end: d.end, options: [...d.options] }));
}

function useSortSets(): Array<SortData & { title: string; icons?: string[] }> {
  const { snap } = useCompanion();
  const own = snap.activities
    .filter((a) => a.kind === "sort")
    .map((a) => {
      const parsed = parseSortData(a.data);
      return parsed ? { ...parsed, title: a.title } : null;
    })
    .filter((x): x is SortData & { title: string } => x !== null);
  if (own.length) return own;
  return messages.companion.activities.defaults.sorts.map((s) => ({
    title: s.title,
    groups: [s.groups[0], s.groups[1]] as [string, string],
    items: s.items.map((i) => ({ label: i.label, group: i.group as 0 | 1 })),
    icons: s.items.map((i) => i.icon),
  }));
}

function Praise({ onAgain }: { onAgain: () => void }) {
  const [text] = useState(() => pickPraise(tList("companion.activities.praise")));
  useScreenText(text);
  return (
    <div className="flex flex-col items-center gap-6 py-8 text-center">
      <Star aria-hidden className="size-24" strokeWidth={1.8} />
      <h2 className="text-[1.6em]" data-testid="praise">
        {text}
      </h2>
      <BigButton icon={RotateCcw} tone="key" onClick={onAgain}>
        {t("companion.activities.another")}
      </BigButton>
    </div>
  );
}

export function ActivitiesScreen() {
  const photos = usePhotos();
  const [kind, setKind] = useState<Kind | null>(null);
  const [round, setRound] = useState(0);
  const kinds: Kind[] = ["pairs", "sort", "proverb", "song_line", "puzzle", "colouring"].filter((k) => (k === "pairs" ? photos.length >= 2 : k === "puzzle" ? photos.length >= 1 : true)) as Kind[];
  useScreenText(kind ? tDynamic(KIND_HELP[kind]) : `${t("companion.activities.choose")}. ${kinds.map((k) => tDynamic(KIND_LABEL[k])).join(". ")}`);

  if (!kind) {
    return (
      <section className="flex flex-col gap-6">
        <h1>{t("companion.activities.choose")}</h1>
        <ul className="grid gap-4 sm:grid-cols-2">
          {kinds.map((k) => {
            const Icon = KIND_ICON[k];
            return (
              <li key={k}>
                <button
                  type="button"
                  onClick={() => setKind(k)}
                  data-testid={`activity-${k}`}
                  className="flex min-h-[120px] w-full items-center gap-4 rounded-3xl border-[3px] border-line bg-surface p-5 text-left font-bold"
                >
                  <Icon aria-hidden className="size-14 shrink-0" />
                  <span>
                    {tDynamic(KIND_LABEL[k])}
                    <span className="block text-[0.75em] font-normal">{tDynamic(KIND_HELP[k])}</span>
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      </section>
    );
  }

  const again = () => setRound(round + 1);
  return (
    <section className="flex flex-1 flex-col gap-6">
      <h1>{tDynamic(KIND_LABEL[kind])}</h1>
      <div key={round} className="flex flex-col gap-6">
        {kind === "pairs" ? <PairsGame photos={photos} onAgain={again} /> : null}
        {kind === "sort" ? <SortGame round={round} onAgain={again} /> : null}
        {kind === "proverb" || kind === "song_line" ? <ChoiceGame kind={kind} round={round} onAgain={again} /> : null}
        {kind === "puzzle" ? <PuzzleGame photo={photos[round % photos.length]} onAgain={again} /> : null}
        {kind === "colouring" ? <Colouring round={round} onAgain={again} /> : null}
      </div>
      <ArrowNav onBack={() => setKind(null)} />
    </section>
  );
}

function PairsGame({ photos, onAgain }: { photos: string[]; onAgain: () => void }) {
  const { url } = useCompanion();
  const [cards] = useState<PairCard[]>(() => buildPairs(photos, 3));
  const [open, setOpen] = useState<string[]>([]);
  const [matched, setMatched] = useState<string[]>([]);
  const done = matched.length === cards.length;

  function flip(card: PairCard) {
    if (matched.includes(card.key) || open.includes(card.key) || open.length === 2) return;
    const next = [...open, card.key];
    setOpen(next);
    if (next.length === 2) {
      const [a, b] = next.map((k) => cards.find((c) => c.key === k)!);
      window.setTimeout(() => {
        if (isPair(a, b)) setMatched((m) => [...m, a.key, b.key]);
        setOpen([]);
      }, 1200);
    }
  }

  if (done) return <Praise onAgain={onAgain} />;
  return (
    <ul className="grid grid-cols-3 gap-4">
      {cards.map((card, i) => {
        const visible = open.includes(card.key) || matched.includes(card.key);
        return (
          <li key={card.key}>
            <button
              type="button"
              onClick={() => flip(card)}
              aria-label={t("companion.activities.card", { n: i + 1 })}
              className="flex aspect-square w-full items-center justify-center overflow-hidden rounded-2xl border-[3px] border-line bg-surface-2"
            >
              {visible ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={url(card.mediaId)} alt="" className="size-full object-cover" />
              ) : (
                <ImageIcon aria-hidden className="size-14 text-muted" />
              )}
            </button>
          </li>
        );
      })}
    </ul>
  );
}

function SortGame({ round, onAgain }: { round: number; onAgain: () => void }) {
  const sets = useSortSets();
  const set = sets[round % sets.length];
  const [queue] = useState(() => shuffle(set.items.map((item, i) => ({ ...item, icon: set.icons?.[i], key: i }))));
  const [step, setStep] = useState(0);
  const [placed, setPlaced] = useState<Array<{ label: string; group: 0 | 1 }>>([]);
  const current = queue[step];
  useScreenText(current ? `${current.label}. ${set.groups[0]}. ${set.groups[1]}.` : "");

  if (!current) return <Praise onAgain={onAgain} />;
  const Icon = current.icon ? ITEM_ICONS[current.icon] : undefined;

  // Every choice is accepted gently: the item always goes where it belongs.
  function choose() {
    setPlaced([...placed, { label: current.label, group: current.group }]);
    setStep(step + 1);
  }

  return (
    <div className="flex flex-col items-center gap-6">
      <p className="text-[0.85em]">{set.title}</p>
      <div className="flex min-h-[180px] min-w-[240px] flex-col items-center justify-center gap-3 rounded-3xl border-[3px] border-line bg-surface p-6">
        {Icon ? <Icon aria-hidden className="size-20" /> : null}
        <p className="text-[1.3em] font-bold" data-testid="sort-item">
          {current.label}
        </p>
      </div>
      <div className="grid w-full gap-4 sm:grid-cols-2">
        {([0, 1] as const).map((g) => (
          <div key={g} className="flex flex-col gap-3">
            <BigButton tone="key" onClick={choose} className="w-full" data-testid={`sort-group-${g}`}>
              {set.groups[g]}
            </BigButton>
            <ul className="flex flex-wrap gap-2 text-[0.8em]">
              {placed
                .filter((p) => p.group === g)
                .map((p) => (
                  <li key={p.label} className="rounded-xl border-2 border-line px-3 py-1">
                    {p.label}
                  </li>
                ))}
            </ul>
          </div>
        ))}
      </div>
    </div>
  );
}

function ChoiceGame({ kind, round, onAgain }: { kind: "proverb" | "song_line"; round: number; onAgain: () => void }) {
  const items = useChoiceItems(kind);
  const item = items[round % items.length];
  const [options] = useState(() => choicesFor(item));
  const [picked, setPicked] = useState<string | null>(null);
  const { speak } = useCompanion();
  useScreenText(`${item.start}. ${options.join(". ")}`);

  if (picked !== null) {
    const full = `${item.start} ${item.end}.`;
    const said = kind === "proverb" ? t("companion.activities.theSayingGoes", { text: full }) : t("companion.activities.theSongGoes", { text: full });
    return (
      <div className="flex flex-col gap-4">
        <p className="text-[1.2em] font-bold" data-testid="choice-full">
          {said}
        </p>
        <Praise onAgain={onAgain} />
      </div>
    );
  }
  return (
    <div className="flex flex-col gap-5">
      <p className="text-[1.4em] font-bold">{item.start} ...</p>
      <ul className="flex flex-col gap-3">
        {options.map((o) => (
          <li key={o}>
            <BigButton
              className="w-full justify-start"
              onClick={() => {
                setPicked(o);
                speak(`${item.start} ${item.end}`);
              }}
            >
              {o}
            </BigButton>
          </li>
        ))}
      </ul>
    </div>
  );
}

function PuzzleGame({ photo, onAgain }: { photo: string; onAgain: () => void }) {
  const { url } = useCompanion();
  const src = url(photo);
  const [tray] = useState(() => shuffle([0, 1, 2, 3]));
  const [placed, setPlaced] = useState<Array<number | null>>([null, null, null, null]);
  const [selected, setSelected] = useState<number | null>(null);
  if (!src) return null;
  if (puzzleDone(placed)) return <Praise onAgain={onAgain} />;

  const pieceStyle = (n: number) => ({
    backgroundImage: `url(${src})`,
    backgroundSize: "200% 200%",
    backgroundPosition: `${n % 2 === 0 ? "0%" : "100%"} ${n < 2 ? "0%" : "100%"}`,
  });

  return (
    <div className="flex flex-col gap-6">
      <p>{t("companion.activities.tapPiece")}</p>
      <div className="grid aspect-square w-full max-w-md grid-cols-2 gap-1 self-center rounded-2xl border-[3px] border-line p-1">
        {[0, 1, 2, 3].map((slot) => (
          <button
            key={slot}
            type="button"
            aria-label={t("companion.activities.place", { n: slot + 1 })}
            onClick={() => {
              if (selected === null) return;
              const next = placePiece(placed, selected, slot);
              if (next !== placed) setSelected(null);
              setPlaced(next);
            }}
            className="rounded-lg border-2 border-dashed border-line bg-surface-2"
            style={placed[slot] !== null ? pieceStyle(slot) : undefined}
          />
        ))}
      </div>
      <ul className="flex flex-wrap justify-center gap-4">
        {tray
          .filter((n) => !placed.includes(n))
          .map((n) => (
            <li key={n}>
              <button
                type="button"
                aria-label={t("companion.activities.piece", { n: n + 1 })}
                aria-pressed={selected === n}
                onClick={() => setSelected(n)}
                className={`size-32 rounded-xl border-[4px] ${selected === n ? "border-primary" : "border-line"}`}
                style={pieceStyle(n)}
              />
            </li>
          ))}
      </ul>
    </div>
  );
}

const COLOURS: Array<[string, string]> = [
  ["red", "#d64545"],
  ["orange", "#f08c2e"],
  ["yellow", "#f5d442"],
  ["green", "#3f9e4d"],
  ["blue", "#3b76c4"],
  ["purple", "#8a5cc2"],
  ["brown", "#8b5a2b"],
  ["white", "#ffffff"],
];

const SHAPES: Array<{ key: string; regions: string[] }> = [
  {
    key: "flower",
    regions: [
      "M200 120a40 40 0 1 1 0.1 0z",
      "M200 40c30 0 40 40 0 70c-40-30-30-70 0-70z",
      "M280 120c0 30-40 40-70 0c30-40 70-30 70 0z",
      "M200 200c-30 0-40-40 0-70c40 30 30 70 0 70z",
      "M120 120c0-30 40-40 70 0c-30 40-70 30-70 0z",
      "M195 205h10v160h-10z",
      "M205 290c30-40 70-40 80-20c-20 30-60 30-80 20z",
    ],
  },
  {
    key: "house",
    regions: ["M90 190l110-90l110 90z", "M110 190h180v170h-180z", "M180 280h40v80h-40z", "M130 215h40v40h-40z", "M230 215h40v40h-40z", "M330 60a30 30 0 1 1 0.1 0z"],
  },
];

function Colouring({ round, onAgain }: { round: number; onAgain: () => void }) {
  const shape = SHAPES[round % SHAPES.length];
  const [colour, setColour] = useState(COLOURS[0][1]);
  const [fills, setFills] = useState<Record<number, string>>({});
  const done = Object.keys(fills).length === shape.regions.length;
  return (
    <div className="flex flex-col gap-5">
      <p>{t("companion.activities.tapColour")}</p>
      <ul className="flex flex-wrap gap-3">
        {COLOURS.map(([name, hex]) => (
          <li key={name}>
            <button
              type="button"
              onClick={() => setColour(hex)}
              aria-pressed={colour === hex}
              className={`flex min-h-[72px] items-center gap-2 rounded-2xl border-[3px] px-4 font-bold ${colour === hex ? "border-ink" : "border-line"}`}
            >
              <span aria-hidden className="size-10 rounded-full border-2 border-ink" style={{ background: hex }} />
              {tDynamic(`companion.activities.colours.${name}`)}
            </button>
          </li>
        ))}
      </ul>
      <svg viewBox="0 0 400 400" className="w-full max-w-lg self-center rounded-2xl border-[3px] border-line bg-white" role="img" aria-label={t("companion.activities.colouring")}>
        {shape.regions.map((d, i) => (
          <path
            key={i}
            d={d}
            fill={fills[i] ?? "#ffffff"}
            stroke="#111111"
            strokeWidth={4}
            role="button"
            aria-label={t("companion.activities.region", { n: i + 1 })}
            tabIndex={0}
            onClick={() => setFills({ ...fills, [i]: colour })}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " ") setFills({ ...fills, [i]: colour });
            }}
            className="cursor-pointer"
          />
        ))}
      </svg>
      {done ? <Praise onAgain={onAgain} /> : null}
    </div>
  );
}
