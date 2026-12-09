// NEXT TERM - a list of numbers made by a hidden rule; pick the number that
// comes next. The format of a number-sequence aptitude test.
//
// EIGHT FAMILIES OF RULE, in the order a solver should check them:
//   arithmetic     add the same step each time
//   geometric      multiply (or divide) by the same ratio each time
//   growing-gap    the gap itself grows by a fixed amount (constant second difference)
//   square-shift   squares or cubes of consecutive numbers, plus a constant
//   interleaved    two arithmetic lists shuffled together, taking turns
//   double-plus    multiply by a number, then add a constant
//   sum-of-two     each term is the sum of the two before it
//   ratio-ladder   multiply by 2, then 3, then 4, ...
//
// THE SERIES IS BUILT STEP BY STEP here. The verifier recomputes every term
// from a closed form instead, so a slip in one cannot hide in the other.
//
// THE NAMED ERRORS are the answers a solver reaches by stopping one check
// early: repeating the last gap when the gap was changing, landing two steps
// ahead, following the wrong list in a zig-zag, forgetting the added constant,
// or reusing the last multiplier when the multiplier was climbing.

import { createRng, randInt, pick, clampDifficulty, type Rng } from "@/lib/rng";
import { buildOptions, type Candidate } from "@/lib/games/choice";

export type Family =
  | "arithmetic"
  | "geometric"
  | "growing-gap"
  | "square-shift"
  | "interleaved"
  | "double-plus"
  | "sum-of-two"
  | "ratio-ladder";

export type MistakeKey = "repeated-gap" | "two-steps" | "wrong-strand" | "dropped-constant" | "repeated-ratio";

export type Params =
  | { family: "arithmetic"; start: number; step: number }
  | { family: "geometric"; start: number; ratio: number; falling: boolean }
  | { family: "growing-gap"; start: number; gap: number; grow: number }
  | { family: "square-shift"; from: number; power: 2 | 3; shift: number }
  | { family: "interleaved"; a: number; stepA: number; b: number; stepB: number }
  | { family: "double-plus"; start: number; mult: number; add: number }
  | { family: "sum-of-two"; first: number; second: number }
  | { family: "ratio-ladder"; start: number; firstMult: number };

export type NextTermQuestion = {
  params: Params;
  /** The terms on screen. */
  shown: number[];
  /** The term that follows them. */
  answer: number;
  options: number[];
  answerIndex: number;
  diagnoses: (MistakeKey | null)[];
  difficulty: number;
};

export const FAMILY_LABEL: Record<Family, string> = {
  arithmetic: "Add the same step each time",
  geometric: "Multiply or divide by the same number each time",
  "growing-gap": "The gap grows by a fixed amount",
  "square-shift": "Squares or cubes, shifted by a constant",
  interleaved: "Two lists taking turns",
  "double-plus": "Multiply, then add a constant",
  "sum-of-two": "Each term is the sum of the two before",
  "ratio-ladder": "Multiply by 2, then 3, then 4",
};

export const MISTAKE_LABEL: Record<MistakeKey, string> = {
  "repeated-gap": "Repeated the last gap, when the gap was changing",
  "two-steps": "Landed two steps ahead instead of one",
  "wrong-strand": "Continued the wrong one of the two lists",
  "dropped-constant": "Forgot the constant that is added each time",
  "repeated-ratio": "Reused the last multiplier, when the multiplier was climbing",
};

export const MISTAKE_FIX: Record<MistakeKey, string> = {
  "repeated-gap":
    "Write the gaps underneath the list before answering. If they are not all the same, the rule lives in the gaps: take their differences or ratios too.",
  "two-steps": "Apply the rule once from the last number shown. Count the positions if the list is long.",
  "wrong-strand":
    "In a zig-zag, split the list into the 1st, 3rd, 5th terms and the 2nd, 4th, 6th terms. Work out which list the missing position belongs to before continuing it.",
  "dropped-constant":
    "Check the rule against every term, not just the shape. A list that is nearly squares, or nearly doubling, usually has a small constant added.",
  "repeated-ratio":
    "Divide each term by the one before and write the ratios down. If they climb 2, 3, 4, the next multiplier is one more, not the same again.",
};

/** How many terms are shown for each family. Enough that the rule is not ambiguous. */
const SHOWN: Record<Family, number> = {
  arithmetic: 5,
  geometric: 5,
  "growing-gap": 5,
  "square-shift": 5,
  interleaved: 7,
  "double-plus": 5,
  "sum-of-two": 6,
  "ratio-ladder": 5,
};

/** The first `length` terms, built one step at a time. */
export function series(p: Params, length: number): number[] {
  const out: number[] = [];
  switch (p.family) {
    case "arithmetic": {
      let t = p.start;
      for (let i = 0; i < length; i++) {
        out.push(t);
        t += p.step;
      }
      return out;
    }
    case "geometric": {
      let t = p.start;
      for (let i = 0; i < length; i++) {
        out.push(t);
        t = p.falling ? t / p.ratio : t * p.ratio;
      }
      return out;
    }
    case "growing-gap": {
      let t = p.start;
      let gap = p.gap;
      for (let i = 0; i < length; i++) {
        out.push(t);
        t += gap;
        gap += p.grow;
      }
      return out;
    }
    case "square-shift": {
      for (let i = 0; i < length; i++) out.push((p.from + i) ** p.power + p.shift);
      return out;
    }
    case "interleaved": {
      let a = p.a;
      let b = p.b;
      for (let i = 0; i < length; i++) {
        if (i % 2 === 0) {
          out.push(a);
          a += p.stepA;
        } else {
          out.push(b);
          b += p.stepB;
        }
      }
      return out;
    }
    case "double-plus": {
      let t = p.start;
      for (let i = 0; i < length; i++) {
        out.push(t);
        t = t * p.mult + p.add;
      }
      return out;
    }
    case "sum-of-two": {
      let a = p.first;
      let b = p.second;
      for (let i = 0; i < length; i++) {
        out.push(a);
        [a, b] = [b, a + b];
      }
      return out;
    }
    case "ratio-ladder": {
      let t = p.start;
      let m = p.firstMult;
      for (let i = 0; i < length; i++) {
        out.push(t);
        t *= m;
        m += 1;
      }
      return out;
    }
  }
}

function familiesFor(d: number): readonly Family[] {
  if (d <= 1) return ["arithmetic"];
  if (d === 2) return ["arithmetic", "geometric"];
  if (d === 3) return ["growing-gap", "geometric"];
  if (d === 4) return ["growing-gap", "square-shift"];
  if (d === 5) return ["interleaved", "double-plus"];
  if (d === 6) return ["interleaved", "double-plus", "sum-of-two"];
  if (d === 7) return ["sum-of-two", "ratio-ladder", "square-shift"];
  return ["interleaved", "double-plus", "sum-of-two", "ratio-ladder", "square-shift", "growing-gap", "geometric"];
}

const nonZero = (rng: Rng, lo: number, hi: number): number => {
  for (;;) {
    const v = randInt(rng, lo, hi);
    if (v !== 0) return v;
  }
};

function drawParams(rng: Rng, family: Family, d: number): Params {
  const hard = d >= 8;
  switch (family) {
    case "arithmetic": {
      const falling = d >= 2 && rng() < 0.35;
      const size = randInt(rng, d <= 1 ? 2 : 3, d <= 1 ? 9 : 17);
      const step = falling ? -size : size;
      // A falling list starts high enough that six terms stay positive.
      const start = falling ? randInt(rng, 6 * size + 2, 6 * size + 60) : randInt(rng, 1, 40);
      return { family, start, step };
    }
    case "geometric": {
      const falling = d >= 7 && rng() < 0.5;
      // A falling list divides seven times in all (the answer and the term after it
      // must still be whole), so it keeps to small ratios.
      const ratio = pick(rng, hard && !falling ? [2, 3, 4, 5] : [2, 3]);
      const base = randInt(rng, 1, hard ? 7 : 5);
      return { family, ratio, falling, start: falling ? base * ratio ** 6 : base };
    }
    case "growing-gap":
      return {
        family,
        start: randInt(rng, 1, 20),
        gap: randInt(rng, 1, hard ? 12 : 6),
        grow: hard ? nonZero(rng, 2, 7) : randInt(rng, 1, 4),
      };
    case "square-shift": {
      const power = d >= 7 && rng() < 0.5 ? 3 : 2;
      return {
        family,
        power,
        from: randInt(rng, 1, power === 3 ? 3 : hard ? 9 : 5),
        shift: nonZero(rng, -3, 6),
      };
    }
    case "interleaved": {
      const stepA = randInt(rng, 2, hard ? 9 : 5);
      const down = randInt(rng, 1, hard ? 6 : 4);
      return {
        family,
        a: randInt(rng, 1, 15),
        stepA,
        // The second list falls, and starts high enough to stay positive.
        b: randInt(rng, 5 * down + 2, 5 * down + 30),
        stepB: -down,
      };
    }
    case "double-plus":
      return {
        family,
        start: randInt(rng, 1, hard ? 9 : 5),
        mult: hard ? pick(rng, [2, 3]) : 2,
        add: nonZero(rng, -2, hard ? 7 : 4),
      };
    case "sum-of-two":
      return { family, first: randInt(rng, 1, hard ? 9 : 4), second: randInt(rng, 1, hard ? 12 : 6) };
    case "ratio-ladder":
      return { family, start: randInt(rng, 1, hard ? 6 : 3), firstMult: pick(rng, [2, 3]) };
  }
}

/** The answers a solver reaches by a named slip. Invalid ones are dropped by the option builder. */
export function wrongWays(p: Params, shown: number[], afterAnswer: number): Candidate<MistakeKey>[] {
  const n = shown.length;
  const last = shown[n - 1];
  const out: Candidate<MistakeKey>[] = [];

  if (p.family !== "arithmetic") out.push({ value: last + (last - shown[n - 2]), key: "repeated-gap" });
  out.push({ value: afterAnswer, key: p.family === "interleaved" ? "wrong-strand" : "two-steps" });
  if (p.family === "square-shift") out.push({ value: (p.from + n) ** p.power, key: "dropped-constant" });
  if (p.family === "double-plus") out.push({ value: last * p.mult, key: "dropped-constant" });
  if (p.family === "ratio-ladder") out.push({ value: last * (p.firstMult + n - 2), key: "repeated-ratio" });
  return out;
}

export const label = (value: number): string => value.toLocaleString("en-US");

const MAX_ATTEMPTS = 300;
const LARGEST = 99_999;

export function generate(seed: string, difficulty: number): NextTermQuestion {
  const d = clampDifficulty(difficulty);
  const rng = createRng(`nextterm:${seed}:${d}`);

  for (let attempt = 0; attempt < MAX_ATTEMPTS; attempt++) {
    const family = pick(rng, familiesFor(d));
    const params = drawParams(rng, family, d);
    const count = SHOWN[family];
    const all = series(params, count + 2);
    const shown = all.slice(0, count);
    const answer = all[count];

    // Whole, positive, readable, and no value repeated on screen.
    if (all.some((v) => !Number.isInteger(v) || v <= 0 || v > LARGEST * 20)) continue;
    if (answer > LARGEST) continue;
    if (new Set([...shown, answer]).size !== count + 1) continue;

    // Near misses step in the answer's own size, so a miss is not obvious from its last digit alone.
    const unit = answer < 1000 ? 1 : answer < 10_000 ? 10 : 100;
    const built = buildOptions<MistakeKey>(
      rng,
      answer,
      wrongWays(params, shown, all[count + 1]).filter((c) => Number.isInteger(c.value) && c.value <= LARGEST * 20),
      label,
      (k, dir) => answer + dir * k * unit
    );
    if (!built) continue;

    return {
      params,
      shown,
      answer,
      options: built.options,
      answerIndex: built.answerIndex,
      diagnoses: built.diagnoses,
      difficulty: d,
    };
  }

  throw new Error(`nextterm: no valid question for seed ${seed} at difficulty ${d}`);
}

/**
 * A sequence takes far longer than an arithmetic item, so the ramp is one
 * level per question: a three-minute round should reach the harder families.
 */
export function difficultyForIndex(index: number): number {
  return clampDifficulty(1 + index);
}

export function questionAt(runSeed: string, index: number): NextTermQuestion {
  return generate(`${runSeed}#${index}`, difficultyForIndex(index));
}

export function validate(question: NextTermQuestion, chosen: number): boolean {
  return chosen === question.answerIndex;
}

export const ROUND_MS = 180_000;
export const WRONG_PENALTY_MS = 5_000;
export const GUESS_FLOOR_MS = 1_200;

export function score(question: NextTermQuestion, msElapsed: number, streak: number): number {
  const base = 100;
  const speed = msElapsed < GUESS_FLOOR_MS ? 0 : Math.max(0, Math.min(1, (45_000 - msElapsed) / 35_000));
  const multiplier = Math.min(2, 1 + streak * 0.05);
  const difficultyBonus = 1 + (question.difficulty - 1) * 0.05;
  return Math.round((base + speed * 100) * multiplier * difficultyBonus);
}
