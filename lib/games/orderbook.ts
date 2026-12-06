// ORDER BOOK - what a market order actually pays when it walks the book.
//
// A market buy of N lots takes the best ask first, and when that level runs
// out it takes the next one, and so on. The average price paid is the
// size-weighted mean of the levels it touched:
//   average = Σ (price_i × lots_i) / N
// Prices are whole ticks and sizes are whole lots, so the numerator is an
// integer and the average is exact; it is labelled to two decimals.
//
// THE NAMED ERRORS are what a person computes instead:
//   - the best ask only (ignores depth: the book is deeper than the top level);
//   - a simple mean of the prices touched (ignores that sizes differ);
//   - the mid price (the quote on the screen, not what gets filled);
//   - a sell into the bids (the order is a buy, and it walks the asks).
//
// The generator always makes N larger than the best level, so "best ask only"
// is a real mistake here and not the correct answer by accident.

import { createRng, randInt, clampDifficulty } from "@/lib/rng";
import { buildOptions, type Candidate } from "@/lib/games/choice";

export type MistakeKey = "best-only" | "simple-mean" | "mid-price" | "sell-side";

export type Level = { price: number; size: number };

export type BookQuestion = {
  /** Asks, best (lowest) first. */
  asks: Level[];
  /** Bids, best (highest) first. */
  bids: Level[];
  /** Lots the market order buys. */
  lots: number;
  /** Lots taken from each ask level, in order. */
  fills: { price: number; lots: number }[];
  /** The average price per lot, exact as a fraction over lots. */
  totalTicks: number;
  exact: number;
  options: number[];
  answerIndex: number;
  diagnoses: (MistakeKey | null)[];
  difficulty: number;
};

export const MISTAKE_LABEL: Record<MistakeKey, string> = {
  "best-only": "Used the best ask for every lot",
  "simple-mean": "Averaged the prices touched, ignoring the sizes",
  "mid-price": "Used the mid price on the screen",
  "sell-side": "Walked the bids, as if the order were a sell",
};

export const MISTAKE_FIX: Record<MistakeKey, string> = {
  "best-only":
    "The best level is only as deep as its size. Once it is exhausted the order keeps buying at the next price up.",
  "simple-mean":
    "Each price is weighted by how many lots it filled. A level that gave you ten lots counts ten times as much as one that gave you one.",
  "mid-price":
    "The mid price is a quote, not a fill. A market order pays the ask (or receives the bid), never the middle.",
  "sell-side":
    "A buy takes liquidity from the asks. Walking the bids is what a sell order would do, and this order is a buy.",
};

function levelsFor(rng: () => number, d: number) {
  const bestAsk = randInt(rng, 40, 120);
  const spread = d <= 3 ? 1 : randInt(rng, 1, 2);
  const bestBid = bestAsk - spread;
  const depth = d <= 3 ? 3 : 4;
  const asks: Level[] = [];
  const bids: Level[] = [];
  for (let i = 0; i < depth; i++) {
    asks.push({ price: bestAsk + i, size: randInt(rng, 2, 9) * (d >= 6 ? 2 : 1) });
    bids.push({ price: bestBid - i, size: randInt(rng, 2, 9) * (d >= 6 ? 2 : 1) });
  }
  return { asks, bids };
}

const MAX_ATTEMPTS = 200;

export function generate(seed: string, difficulty: number): BookQuestion {
  const d = clampDifficulty(difficulty);
  const rng = createRng(`orderbook:${seed}:${d}`);

  for (let attempt = 0; attempt < MAX_ATTEMPTS; attempt++) {
    const { asks, bids } = levelsFor(rng, d);
    const topSize = asks[0].size;
    // The order must clear the top level and reach into the next one or two.
    const maxLots = asks.slice(0, d <= 3 ? 2 : 3).reduce((s, l) => s + l.size, 0);
    if (maxLots <= topSize) continue;
    const lots = randInt(rng, topSize + 1, maxLots);

    const fills: { price: number; lots: number }[] = [];
    let remaining = lots;
    for (const level of asks) {
      if (remaining <= 0) break;
      const take = Math.min(level.size, remaining);
      fills.push({ price: level.price, lots: take });
      remaining -= take;
    }
    if (remaining > 0) continue;

    const totalTicks = fills.reduce((s, f) => s + f.price * f.lots, 0);
    const exact = totalTicks / lots;

    const wrong = wrongWays(asks, bids, lots, fills, exact);
    const built = buildOptions<MistakeKey>(
      rng,
      exact,
      wrong,
      (v) => v.toFixed(2),
      (k, dir) => exact + dir * 0.25 * k
    );
    if (!built) continue;

    return {
      asks,
      bids,
      lots,
      fills,
      totalTicks,
      exact,
      options: built.options,
      answerIndex: built.answerIndex,
      diagnoses: built.diagnoses,
      difficulty: d,
    };
  }

  throw new Error(`orderbook: no valid question for seed ${seed} at difficulty ${d}`);
}

/** The named errors, each recomputed from the same book. */
export function wrongWays(
  asks: Level[],
  bids: Level[],
  lots: number,
  fills: { price: number; lots: number }[],
  exact: number
): Candidate<MistakeKey>[] {
  const out: Candidate<MistakeKey>[] = [];
  out.push({ key: "best-only", value: asks[0].price });
  out.push({ key: "simple-mean", value: fills.reduce((s, f) => s + f.price, 0) / fills.length });
  out.push({ key: "mid-price", value: (asks[0].price + bids[0].price) / 2 });

  // A sell of the same size walks the bids.
  let remaining = lots;
  let total = 0;
  for (const level of bids) {
    if (remaining <= 0) break;
    const take = Math.min(level.size, remaining);
    total += level.price * take;
    remaining -= take;
  }
  if (remaining <= 0) out.push({ key: "sell-side", value: total / lots });

  // Keep only values that differ from the answer by more than the label can show.
  return out.filter((c) => Math.abs(c.value - exact) >= 0.005);
}

export function difficultyForIndex(index: number): number {
  return clampDifficulty(1 + Math.floor(index / 2));
}

export function questionAt(runSeed: string, index: number): BookQuestion {
  return generate(`${runSeed}#${index}`, difficultyForIndex(index));
}

export function validate(question: BookQuestion, chosen: number): boolean {
  return chosen === question.answerIndex;
}

export const ROUND_MS = 60_000;
export const WRONG_PENALTY_MS = 2_000;
export const GUESS_FLOOR_MS = 700;

export function score(question: BookQuestion, msElapsed: number, streak: number): number {
  const base = 100;
  const speed =
    msElapsed < GUESS_FLOOR_MS ? 0 : Math.max(0, Math.min(1, (14_000 - msElapsed) / 9_000));
  const multiplier = Math.min(2, 1 + streak * 0.05);
  const difficultyBonus = 1 + (question.difficulty - 1) * 0.05;
  return Math.round((base + speed * 100) * multiplier * difficultyBonus);
}
