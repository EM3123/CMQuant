// RANK IT - a scenario and four outcomes; put them in order, most likely first.
// The format of a probability-ranking test.
//
// HOW AN ANSWER IS KNOWN. Each scenario is a small, fully listable set of
// equally likely results (36 rolls, 216 rolls, 16 or 32 flip sequences, 52
// cards, 2,652 ordered pairs of cards). An outcome's chance is the number of
// results it covers, found here by listing every result and testing it. The
// verifier checks each count against a combinatorial formula instead.
//
// FOUR OUTCOMES WITH FOUR DIFFERENT COUNTS are drawn, so the order is never a
// tie. Early questions keep the counts well apart; later ones allow them to sit
// close, which is where the ranking has to be counted rather than guessed.
//
// THE WRONG ORDERS are the ones a solver actually produces: the two closest
// outcomes swapped, two other neighbours swapped, or the whole list ranked
// least likely first.

import { createRng, randInt, pick, clampDifficulty, type Rng } from "@/lib/rng";

export type Scenario = "two-dice" | "three-dice" | "coins-4" | "coins-5" | "one-card" | "two-cards";

export type MistakeKey = "close-pair" | "neighbours" | "reversed";

export type RankEvent = { id: string; text: string; count: number };

export type RankItQuestion = {
  scenario: Scenario;
  setup: string;
  /** How many equally likely results the scenario has. */
  space: number;
  /** The four outcomes in the order they are lettered on screen: A, B, C, D. */
  events: RankEvent[];
  /** Indices into `events`, most likely first. */
  order: number[];
  /** Four candidate orders, each a list of indices into `events`. */
  options: number[][];
  answerIndex: number;
  diagnoses: (MistakeKey | null)[];
  difficulty: number;
};

export const MISTAKE_LABEL: Record<MistakeKey, string> = {
  "close-pair": "Swapped the two closest outcomes",
  neighbours: "Swapped two outcomes that sit next to each other in the order",
  reversed: "Ranked them least likely first",
};

export const MISTAKE_FIX: Record<MistakeKey, string> = {
  "close-pair":
    "When two outcomes feel about as likely as each other, stop estimating and count them. A close pair is the one place a rough guess loses.",
  neighbours:
    "Settle what logic gives you first: an outcome that sits inside another can never be the more likely one. Then put a rough count on each of the rest.",
  reversed: "The order asked for runs from most likely to least likely. Check the direction before you answer.",
};

export const SETUP: Record<Scenario, string> = {
  "two-dice": "Two dice are rolled.",
  "three-dice": "Three dice are rolled.",
  "coins-4": "A coin is flipped four times.",
  "coins-5": "A coin is flipped five times.",
  "one-card": "One card is drawn from a full deck.",
  "two-cards": "Two cards are dealt from a full deck, without putting the first back.",
};

/* ------------------------------------------------------------------ the results of each scenario */

type Roll = number[];
type Flips = string;
type Card = { rank: number; suit: number }; // rank 1 ace .. 11 jack, 12 queen, 13 king; suit 0 hearts, 1 diamonds, 2 clubs, 3 spades

function allRolls(dice: number): Roll[] {
  let out: Roll[] = [[]];
  for (let i = 0; i < dice; i++) out = out.flatMap((r) => [1, 2, 3, 4, 5, 6].map((f) => [...r, f]));
  return out;
}
function allFlips(n: number): Flips[] {
  let out: Flips[] = [""];
  for (let i = 0; i < n; i++) out = out.flatMap((s) => [`${s}H`, `${s}T`]);
  return out;
}
const DECK: Card[] = Array.from({ length: 52 }, (_, c) => ({ rank: (c % 13) + 1, suit: Math.floor(c / 13) }));
function allPairs(): [Card, Card][] {
  const out: [Card, Card][] = [];
  for (let i = 0; i < 52; i++) for (let j = 0; j < 52; j++) if (i !== j) out.push([DECK[i], DECK[j]]);
  return out;
}

const total = (r: Roll) => r.reduce((a, b) => a + b, 0);
const sixes = (r: Roll) => r.filter((f) => f === 6).length;
const heads = (s: Flips) => s.split("H").length - 1;
const isRed = (c: Card) => c.suit <= 1;
const isFace = (c: Card) => c.rank >= 11;
const PRIMES = new Set([2, 3, 5, 7, 11]);

type Def<T> = { id: string; text: string; test: (x: T) => boolean };

const TWO_DICE: Def<Roll>[] = [
  ...[2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].map((s) => ({ id: `total-eq-${s}`, text: `the total is ${s}`, test: (r: Roll) => total(r) === s })),
  ...[8, 9, 10, 11].map((t) => ({ id: `total-ge-${t}`, text: `the total is ${t} or more`, test: (r: Roll) => total(r) >= t })),
  ...[3, 4, 5, 6].map((t) => ({ id: `total-le-${t}`, text: `the total is ${t} or less`, test: (r: Roll) => total(r) <= t })),
  { id: "doubles", text: "both dice show the same number", test: (r) => r[0] === r[1] },
  { id: "both-even", text: "both dice show an even number", test: (r) => r[0] % 2 === 0 && r[1] % 2 === 0 },
  { id: "any-six", text: "at least one die shows a six", test: (r) => sixes(r) >= 1 },
  { id: "no-six", text: "neither die shows a six", test: (r) => sixes(r) === 0 },
  { id: "one-six", text: "exactly one die shows a six", test: (r) => sixes(r) === 1 },
  { id: "first-greater", text: "the first die is higher than the second", test: (r) => r[0] > r[1] },
  { id: "total-even", text: "the total is even", test: (r) => total(r) % 2 === 0 },
  { id: "total-prime", text: "the total is a prime number", test: (r) => PRIMES.has(total(r)) },
  { id: "differ-by-one", text: "the two numbers differ by exactly one", test: (r) => Math.abs(r[0] - r[1]) === 1 },
  { id: "product-even", text: "the two numbers multiply to an even number", test: (r) => (r[0] * r[1]) % 2 === 0 },
  { id: "both-high", text: "both dice show a five or a six", test: (r) => r[0] >= 5 && r[1] >= 5 },
];

const THREE_DICE: Def<Roll>[] = [
  { id: "any-six", text: "at least one die shows a six", test: (r) => sixes(r) >= 1 },
  { id: "no-six", text: "no die shows a six", test: (r) => sixes(r) === 0 },
  { id: "one-six", text: "exactly one die shows a six", test: (r) => sixes(r) === 1 },
  { id: "two-plus-sixes", text: "at least two dice show a six", test: (r) => sixes(r) >= 2 },
  { id: "all-same", text: "all three dice show the same number", test: (r) => new Set(r).size === 1 },
  { id: "all-different", text: "all three dice show different numbers", test: (r) => new Set(r).size === 3 },
  { id: "one-pair", text: "exactly two of the dice match", test: (r) => new Set(r).size === 2 },
  { id: "total-eq-10", text: "the total is 10", test: (r) => total(r) === 10 },
  { id: "total-ge-15", text: "the total is 15 or more", test: (r) => total(r) >= 15 },
  { id: "total-le-5", text: "the total is 5 or less", test: (r) => total(r) <= 5 },
  { id: "all-even", text: "all three dice show an even number", test: (r) => r.every((f) => f % 2 === 0) },
];

function coinDefs(n: number): Def<Flips>[] {
  const alternating = [0, 1].map((first) => Array.from({ length: n }, (_, i) => ((i + first) % 2 === 0 ? "H" : "T")).join(""));
  return [
    ...Array.from({ length: n - 1 }, (_, i) => i + 1).map((k) => ({
      id: `exactly-${k}`,
      text: `exactly ${k} ${k === 1 ? "head" : "heads"}`,
      test: (s: Flips) => heads(s) === k,
    })),
    ...Array.from({ length: n - 1 }, (_, i) => i + 1).map((k) => ({
      id: `at-least-${k}`,
      text: `at least ${k} ${k === 1 ? "head" : "heads"}`,
      test: (s: Flips) => heads(s) >= k,
    })),
    { id: "all-same", text: "every flip lands the same way", test: (s) => heads(s) === 0 || heads(s) === n },
    { id: "first-two-heads", text: "the first two flips are both heads", test: (s) => s.startsWith("HH") },
    { id: "alternating", text: "the flips alternate, never the same twice running", test: (s) => alternating.includes(s) },
    { id: "more-heads", text: "more heads than tails", test: (s) => heads(s) > n - heads(s) },
    { id: "no-adjacent-heads", text: "no two heads in a row", test: (s) => !s.includes("HH") },
    { id: "ends-match", text: "the first and last flips match", test: (s) => s[0] === s[n - 1] },
  ];
}

const ONE_CARD: Def<Card>[] = [
  { id: "heart", text: "a heart", test: (c) => c.suit === 0 },
  { id: "red", text: "a red card", test: isRed },
  { id: "face", text: "a face card (jack, queen or king)", test: isFace },
  { id: "ace", text: "an ace", test: (c) => c.rank === 1 },
  { id: "king-of-hearts", text: "the king of hearts", test: (c) => c.rank === 13 && c.suit === 0 },
  { id: "heart-or-king", text: "a heart or a king", test: (c) => c.suit === 0 || c.rank === 13 },
  { id: "red-face", text: "a red face card", test: (c) => isRed(c) && isFace(c) },
  { id: "black-ace", text: "a black ace", test: (c) => !isRed(c) && c.rank === 1 },
  { id: "number", text: "a card numbered 2 to 10", test: (c) => c.rank >= 2 && c.rank <= 10 },
  { id: "spade-or-face", text: "a spade or a face card", test: (c) => c.suit === 3 || isFace(c) },
  { id: "not-heart", text: "a card that is not a heart", test: (c) => c.suit !== 0 },
  { id: "king-or-queen", text: "a king or a queen", test: (c) => c.rank >= 12 },
  { id: "red-not-face", text: "a red card that is not a face card", test: (c) => isRed(c) && !isFace(c) },
];

const TWO_CARDS: Def<[Card, Card]>[] = [
  { id: "both-red", text: "both cards are red", test: ([a, b]) => isRed(a) && isRed(b) },
  { id: "same-suit", text: "both cards are the same suit", test: ([a, b]) => a.suit === b.suit },
  { id: "pair", text: "the two cards have the same rank", test: ([a, b]) => a.rank === b.rank },
  { id: "both-aces", text: "both cards are aces", test: ([a, b]) => a.rank === 1 && b.rank === 1 },
  { id: "any-ace", text: "at least one card is an ace", test: ([a, b]) => a.rank === 1 || b.rank === 1 },
  { id: "mixed-colours", text: "one card is red and one is black", test: ([a, b]) => isRed(a) !== isRed(b) },
  { id: "any-heart", text: "at least one card is a heart", test: ([a, b]) => a.suit === 0 || b.suit === 0 },
  { id: "both-faces", text: "both cards are face cards", test: ([a, b]) => isFace(a) && isFace(b) },
  { id: "no-face", text: "neither card is a face card", test: ([a, b]) => !isFace(a) && !isFace(b) },
];

function count<T>(results: T[], defs: Def<T>[]): { space: number; events: RankEvent[] } {
  return {
    space: results.length,
    events: defs.map((d) => ({ id: d.id, text: d.text, count: results.filter(d.test).length })),
  };
}

const cache = new Map<Scenario, { space: number; events: RankEvent[] }>();

/** Every outcome a scenario can ask about, with the number of results it covers. */
export function pool(scenario: Scenario): { space: number; events: RankEvent[] } {
  const hit = cache.get(scenario);
  if (hit) return hit;
  const built =
    scenario === "two-dice"
      ? count(allRolls(2), TWO_DICE)
      : scenario === "three-dice"
        ? count(allRolls(3), THREE_DICE)
        : scenario === "coins-4"
          ? count(allFlips(4), coinDefs(4))
          : scenario === "coins-5"
            ? count(allFlips(5), coinDefs(5))
            : scenario === "one-card"
              ? count(DECK, ONE_CARD)
              : count(allPairs(), TWO_CARDS);
  cache.set(scenario, built);
  return built;
}

/* ------------------------------------------------------------------ building a question */

function scenariosFor(d: number): readonly Scenario[] {
  if (d <= 2) return ["two-dice", "one-card"];
  if (d <= 4) return ["two-dice", "one-card", "coins-4"];
  if (d <= 6) return ["two-dice", "coins-4", "coins-5", "three-dice"];
  return ["three-dice", "coins-5", "two-cards", "two-dice", "one-card"];
}

/** The smallest gap allowed between two outcomes' counts, as a share of the larger. */
export function minGap(d: number): number {
  if (d <= 3) return 0.25;
  if (d <= 6) return 0.12;
  return 0;
}

function shuffle<T>(rng: Rng, xs: T[]): T[] {
  const out = [...xs];
  for (let i = out.length - 1; i > 0; i--) {
    const j = randInt(rng, 0, i);
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

const swapped = (order: number[], i: number): number[] => {
  const out = [...order];
  [out[i], out[i + 1]] = [out[i + 1], out[i]];
  return out;
};

/** Which neighbouring pair in the true order is closest, as a share of the larger count. */
export function closestPair(events: RankEvent[], order: number[]): number {
  let best = 0;
  let bestGap = Infinity;
  for (let i = 0; i < order.length - 1; i++) {
    const hi = events[order[i]].count;
    const lo = events[order[i + 1]].count;
    const gap = (hi - lo) / hi;
    if (gap < bestGap) {
      bestGap = gap;
      best = i;
    }
  }
  return best;
}

const MAX_ATTEMPTS = 300;

export function generate(seed: string, difficulty: number): RankItQuestion {
  const d = clampDifficulty(difficulty);
  const rng = createRng(`rankit:${seed}:${d}`);
  const gap = minGap(d);

  for (let attempt = 0; attempt < MAX_ATTEMPTS; attempt++) {
    const scenario = pick(rng, scenariosFor(d));
    const { space, events: all } = pool(scenario);

    // Take outcomes in a random order, keeping each one whose count is far enough from those kept.
    const kept: RankEvent[] = [];
    for (const e of shuffle(rng, all)) {
      if (e.count <= 0 || e.count >= space) continue;
      const clear = kept.every((k) => Math.abs(k.count - e.count) / Math.max(k.count, e.count) > gap && k.count !== e.count);
      if (clear) kept.push(e);
      if (kept.length === 4) break;
    }
    if (kept.length < 4) continue;
    // The last outcome kept had the most to avoid, so it skews large. Letter them
    // in a fresh order, or "D is usually the most likely" becomes a strategy.
    const events = shuffle(rng, kept);

    const order = [0, 1, 2, 3].sort((a, b) => events[b].count - events[a].count);
    const close = closestPair(events, order);

    // Wrong orders: always the closest pair swapped, then two of the remaining slips.
    const wrong: { order: number[]; key: MistakeKey }[] = [{ order: swapped(order, close), key: "close-pair" }];
    const rest = shuffle(rng, [
      ...[0, 1, 2].filter((i) => i !== close).map((i) => ({ order: swapped(order, i), key: "neighbours" as MistakeKey })),
      { order: [...order].reverse(), key: "reversed" as MistakeKey },
    ]);
    wrong.push(rest[0], rest[1]);

    const placed = shuffle(rng, [{ order, key: null as MistakeKey | null }, ...wrong]);
    const answerIndex = placed.findIndex((p) => p.key === null);

    return {
      scenario,
      setup: SETUP[scenario],
      space,
      events,
      order,
      options: placed.map((p) => p.order),
      answerIndex,
      diagnoses: placed.map((p) => p.key),
      difficulty: d,
    };
  }

  throw new Error(`rankit: no valid question for seed ${seed} at difficulty ${d}`);
}

export const LETTERS = ["A", "B", "C", "D"] as const;

/** An order as it reads on screen, for example "B  D  A  C". */
export const orderLabel = (order: number[]): string => order.map((i) => LETTERS[i]).join(" ");

export function difficultyForIndex(index: number): number {
  return clampDifficulty(1 + index);
}

export function questionAt(runSeed: string, index: number): RankItQuestion {
  return generate(`${runSeed}#${index}`, difficultyForIndex(index));
}

export function validate(question: RankItQuestion, chosen: number): boolean {
  return chosen === question.answerIndex;
}

export const ROUND_MS = 180_000;
export const WRONG_PENALTY_MS = 5_000;
export const GUESS_FLOOR_MS = 2_000;

export function score(question: RankItQuestion, msElapsed: number, streak: number): number {
  const base = 100;
  const speed = msElapsed < GUESS_FLOOR_MS ? 0 : Math.max(0, Math.min(1, (75_000 - msElapsed) / 55_000));
  const multiplier = Math.min(2, 1 + streak * 0.05);
  const difficultyBonus = 1 + (question.difficulty - 1) * 0.05;
  return Math.round((base + speed * 100) * multiplier * difficultyBonus);
}
