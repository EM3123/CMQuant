// ANY OF THEM - probability that at least one of several independent events
// happens. A market-making staple, and the most common place to go wrong.
//
// THE EXACT ANSWER. For independent events with probabilities p_i:
//   P(at least one) = 1 − Π(1 − p_i)
// Computed here in integers: each p_i is a fraction a/b with a small
// denominator, so the whole thing is a ratio of two integers and is exact.
//
// THE NAMED ERRORS are the four ways people reach for the wrong formula:
//   - adding the probabilities (double counts the overlaps);
//   - multiplying them (that is "all of them", not "any of them");
//   - taking only the first event;
//   - subtracting the complements instead of multiplying them.
// Candidates that are not valid probabilities (outside 0..1) are dropped, so
// that no wrong answer can be ruled out just by being impossible.

import { createRng, randInt, clampDifficulty } from "@/lib/rng";
import { buildOptions, type Candidate } from "@/lib/games/choice";

export type MistakeKey = "summed" | "all-not-any" | "first-only" | "complements-summed";

export type Event = { num: number; den: number };

export type AnyQuestion = {
  events: Event[];
  /** The exact answer as a fraction, for the verifier. */
  numerator: number;
  denominator: number;
  exact: number;
  options: number[];
  answerIndex: number;
  diagnoses: (MistakeKey | null)[];
  difficulty: number;
};

export const MISTAKE_LABEL: Record<MistakeKey, string> = {
  summed: "Added the probabilities together",
  "all-not-any": "Multiplied them, which gives the chance that all of them happen",
  "first-only": "Only looked at the first event",
  "complements-summed": "Subtracted the chances of missing, instead of multiplying them",
};

export const MISTAKE_FIX: Record<MistakeKey, string> = {
  summed:
    "Adding double counts every outcome where two events both happen. A probability cannot exceed one; if your sum does, this is the error.",
  "all-not-any":
    "A product is the chance that every event happens. 'At least one' is the complement of 'none happens', so you need the product of the misses.",
  "first-only": "Each event adds a chance. Dropping the others throws away most of the answer.",
  "complements-summed":
    "The chance that all of them miss is the product of their miss chances, not a sum. Multiply the misses, then take one minus that.",
};

const DENOMINATORS = [2, 3, 4, 5, 6, 8, 10, 12] as const;

function difficultyEvents(d: number): number {
  if (d <= 2) return 2;
  if (d <= 5) return 3;
  return 4;
}

function denomsFor(d: number): readonly number[] {
  if (d <= 2) return [2, 3, 4, 6];
  if (d <= 5) return [2, 3, 4, 5, 6];
  return DENOMINATORS;
}

const MAX_ATTEMPTS = 200;

export function generate(seed: string, difficulty: number): AnyQuestion {
  const d = clampDifficulty(difficulty);
  const rng = createRng(`anyofthem:${seed}:${d}`);
  const n = difficultyEvents(d);
  const denoms = denomsFor(d);

  for (let attempt = 0; attempt < MAX_ATTEMPTS; attempt++) {
    const events: Event[] = [];
    for (let i = 0; i < n; i++) {
      const den = denoms[randInt(rng, 0, denoms.length - 1)];
      const num = randInt(rng, 1, den - 1);
      events.push({ num, den });
    }

    // Integer arithmetic: 1 − Π(1 − p) = (Π den − Π(den − num)) / Π den.
    let denProd = 1;
    let missProd = 1;
    for (const e of events) {
      denProd *= e.den;
      missProd *= e.den - e.num;
    }
    const numerator = denProd - missProd;
    const exact = numerator / denProd;
    if (exact <= 0.05 || exact >= 0.95) continue;

    const wrong = wrongWays(events);
    const built = buildOptions<MistakeKey>(
      rng,
      exact,
      wrong,
      (v) => v.toFixed(3),
      (k, dir) => exact + dir * 0.01 * k
    );
    if (!built) continue;

    return {
      events,
      numerator,
      denominator: denProd,
      exact,
      options: built.options,
      answerIndex: built.answerIndex,
      diagnoses: built.diagnoses,
      difficulty: d,
    };
  }

  throw new Error(`anyofthem: no valid question for seed ${seed} at difficulty ${d}`);
}

/** Named errors, kept only where they are valid probabilities. */
export function wrongWays(events: Event[]): Candidate<MistakeKey>[] {
  const ps = events.map((e) => e.num / e.den);
  const out: Candidate<MistakeKey>[] = [];
  const add = (value: number, key: MistakeKey) => {
    if (value > 0 && value < 1) out.push({ value, key });
  };

  add(ps.reduce((a, b) => a + b, 0), "summed");
  add(ps.reduce((a, b) => a * b, 1), "all-not-any");
  add(ps[0], "first-only");
  add(1 - ps.reduce((a, p) => a + (1 - p), 0), "complements-summed");
  return out;
}

export function difficultyForIndex(index: number): number {
  return clampDifficulty(1 + Math.floor(index / 2));
}

export function questionAt(runSeed: string, index: number): AnyQuestion {
  return generate(`${runSeed}#${index}`, difficultyForIndex(index));
}

export function validate(question: AnyQuestion, chosen: number): boolean {
  return chosen === question.answerIndex;
}

export const ROUND_MS = 60_000;
export const WRONG_PENALTY_MS = 2_000;
export const GUESS_FLOOR_MS = 700;

export function score(question: AnyQuestion, msElapsed: number, streak: number): number {
  const base = 100;
  const speed =
    msElapsed < GUESS_FLOOR_MS ? 0 : Math.max(0, Math.min(1, (14_000 - msElapsed) / 9_000));
  const multiplier = Math.min(2, 1 + streak * 0.05);
  const difficultyBonus = 1 + (question.difficulty - 1) * 0.05;
  return Math.round((base + speed * 100) * multiplier * difficultyBonus);
}
