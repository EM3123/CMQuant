// 80 IN 8 - eighty mental-arithmetic questions in eight minutes, multiple
// choice, no calculator. Six seconds a question, so each one has to be done in
// one pass.
//
// WHAT IS ASKED: whole numbers, decimals, fractions and percentages, with the
// four operations. Every value is held as an exact fraction of two integers,
// so 0.1 + 0.2 is three tenths and nothing is ever rounded.
//
// THE VERIFIER DOES NOT TRUST THIS FILE'S ARITHMETIC. It reads the question as
// printed ("3.6 × 0.4", "5/6 − 1/4", "15% of 240"), parses it, and works it
// out again with big integers.
//
// THE NAMED ERRORS are the slips that happen at this speed: the decimal point
// one place out, a carry or borrow dropped, the wrong operation, adding tops
// and bottoms of fractions, and dividing by a fraction without flipping it.
//
// LEFT OUT: negative numbers. The shared option builder only offers positive
// values, so every answer here is above zero.

import { createRng, randInt, pick, clampDifficulty, type Rng } from "@/lib/rng";
import { buildOptions, type Candidate } from "@/lib/games/choice";

export type Kind =
  | "whole-add"
  | "whole-subtract"
  | "whole-multiply"
  | "whole-divide"
  | "decimal-add"
  | "decimal-subtract"
  | "decimal-multiply"
  | "decimal-divide"
  | "fraction-add"
  | "fraction-subtract"
  | "fraction-multiply"
  | "fraction-divide"
  | "percent-of";

export type MistakeKey = "place-value" | "carry" | "wrong-operation" | "added-across" | "not-flipped" | "flipped-first";

export type SprintQuestion = {
  kind: Kind;
  /** The sum as printed, for example "3.6 × 0.4". */
  text: string;
  format: "whole" | "decimal" | "fraction";
  /** The exact answer as a reduced fraction. */
  num: number;
  den: number;
  exact: number;
  options: number[];
  labels: string[];
  answerIndex: number;
  diagnoses: (MistakeKey | null)[];
  difficulty: number;
};

export const MISTAKE_LABEL: Record<MistakeKey, string> = {
  "place-value": "Put the decimal point one place out",
  carry: "Dropped a carry or a borrow",
  "wrong-operation": "Did a different operation from the one asked",
  "added-across": "Added or subtracted the tops and the bottoms separately",
  "not-flipped": "Divided by a fraction without flipping it",
  "flipped-first": "Flipped the first fraction instead of the second",
};

export const MISTAKE_FIX: Record<MistakeKey, string> = {
  "place-value":
    "Estimate the size first. 3.6 × 0.4 is a bit under half of 3.6, so about 1.4. An answer ten times that is the point in the wrong place.",
  carry: "Check the last digit and the size separately. If the last digit is right and the answer is 10 or 100 out, a carry or borrow went missing.",
  "wrong-operation": "Read the sign before the numbers. At this speed the eye fills in the operation it expects.",
  "added-across": "Fractions need the same bottom before the tops can be added. Find a common bottom, then add only the tops.",
  "not-flipped": "Dividing by a fraction is multiplying by it upside down. Flip the second fraction, then multiply.",
  "flipped-first": "The fraction you divide by is the one that turns over. The first fraction stays as it is.",
};

/* ------------------------------------------------------------------ exact fractions */

export type Fr = { n: number; d: number };
const gcd = (a: number, b: number): number => (b === 0 ? Math.abs(a) : gcd(b, a % b));
const fr = (n: number, d: number): Fr => {
  const g = gcd(n, d) || 1;
  const sign = d < 0 ? -1 : 1;
  return { n: (sign * n) / g, d: (sign * d) / g };
};
const add = (a: Fr, b: Fr): Fr => fr(a.n * b.d + b.n * a.d, a.d * b.d);
const sub = (a: Fr, b: Fr): Fr => fr(a.n * b.d - b.n * a.d, a.d * b.d);
const mul = (a: Fr, b: Fr): Fr => fr(a.n * b.n, a.d * b.d);
const div = (a: Fr, b: Fr): Fr => fr(a.n * b.d, a.d * b.n);
const valueOf = (f: Fr): number => f.n / f.d;

/** A decimal with `places` digits after the point, built from a whole number of units. */
const dec = (units: number, places: number): Fr => fr(units, 10 ** places);
const printDec = (units: number, places: number): string => (units / 10 ** places).toFixed(places);

/** How a value reads on screen in each format. */
export function printValue(f: Fr, format: SprintQuestion["format"]): string {
  if (format === "fraction") return f.d === 1 ? String(f.n) : `${f.n}/${f.d}`;
  if (format === "whole") return (f.n / f.d).toLocaleString("en-US");
  // Decimals: up to four places, without trailing zeros.
  return String(Number((f.n / f.d).toFixed(4)));
}

/* ------------------------------------------------------------------ the kinds */

type Wrong = { f: Fr; key: MistakeKey };
type Draft = {
  kind: Kind;
  text: string;
  format: SprintQuestion["format"];
  exact: Fr;
  wrong: Wrong[];
  /** The size of one step for near misses: 1 for whole numbers, 0.1 or 0.01 for decimals. */
  unit: Fr;
};

const tenTimes = (f: Fr): Fr => mul(f, fr(10, 1));
const tenth = (f: Fr): Fr => mul(f, fr(1, 10));

function wholeRange(d: number): [number, number] {
  // Six seconds a question: two digits early, three after that, never four.
  if (d <= 2) return [11, 89];
  return [101, 899];
}

function wholeAdd(rng: Rng, d: number): Draft {
  const [lo, hi] = wholeRange(d);
  const a = randInt(rng, lo, hi);
  const b = randInt(rng, lo, hi);
  const exact = fr(a + b, 1);
  return {
    kind: "whole-add",
    text: `${a} + ${b}`,
    format: "whole",
    exact,
    unit: fr(1, 1),
    wrong: [
      { f: fr(a + b - 10, 1), key: "carry" },
      { f: fr(a + b + 10, 1), key: "carry" },
      { f: fr(Math.abs(a - b), 1), key: "wrong-operation" },
    ],
  };
}

function wholeSubtract(rng: Rng, d: number): Draft {
  const [lo, hi] = wholeRange(d);
  let a = randInt(rng, lo, hi);
  let b = randInt(rng, lo, hi);
  if (a < b) [a, b] = [b, a];
  if (a === b) a += 7;
  return {
    kind: "whole-subtract",
    text: `${a} − ${b}`,
    format: "whole",
    exact: fr(a - b, 1),
    unit: fr(1, 1),
    wrong: [
      { f: fr(a - b + 10, 1), key: "carry" },
      { f: fr(a - b - 10, 1), key: "carry" },
      { f: fr(a + b, 1), key: "wrong-operation" },
    ],
  };
}

function wholeMultiply(rng: Rng, d: number): Draft {
  const a = d <= 3 ? randInt(rng, 12, 49) : d <= 7 ? randInt(rng, 12, 99) : randInt(rng, 11, 29);
  const b = d <= 3 ? randInt(rng, 3, 9) : d <= 7 ? randInt(rng, 3, 12) : randInt(rng, 11, 25);
  const exact = fr(a * b, 1);
  return {
    kind: "whole-multiply",
    text: `${a} × ${b}`,
    format: "whole",
    exact,
    unit: fr(1, 1),
    wrong: [
      { f: tenTimes(exact), key: "place-value" },
      { f: fr(a * b - 10, 1), key: "carry" },
      { f: fr(a * b + 10, 1), key: "carry" },
      { f: fr(a + b, 1), key: "wrong-operation" },
    ],
  };
}

function wholeDivide(rng: Rng, d: number): Draft {
  const divisor = d <= 6 ? randInt(rng, 3, 9) : randInt(rng, 11, 25);
  const quotient = randInt(rng, 12, d <= 6 ? 99 : 40);
  const exact = fr(quotient, 1);
  return {
    kind: "whole-divide",
    text: `${divisor * quotient} ÷ ${divisor}`,
    format: "whole",
    exact,
    unit: fr(1, 1),
    wrong: [
      { f: tenTimes(exact), key: "place-value" },
      { f: fr(divisor * quotient - divisor, 1), key: "wrong-operation" },
    ],
  };
}

function decimalAddSubtract(rng: Rng, d: number, subtract: boolean): Draft {
  const places = d <= 5 ? 1 : 2;
  const top = d <= 5 ? 99 : 999;
  let a = randInt(rng, 11, top);
  let b = randInt(rng, 11, top);
  if (subtract && a < b) [a, b] = [b, a];
  if (subtract && a === b) a += 3;
  const exact = subtract ? dec(a - b, places) : dec(a + b, places);
  const whole = 10 ** places; // one whole unit, in the units these decimals are counted in
  const other = subtract ? dec(a + b, places) : dec(Math.abs(a - b), places);
  return {
    kind: subtract ? "decimal-subtract" : "decimal-add",
    text: `${printDec(a, places)} ${subtract ? "−" : "+"} ${printDec(b, places)}`,
    format: "decimal",
    exact,
    unit: dec(1, places),
    wrong: [
      { f: add(exact, dec(whole, places)), key: "carry" },
      { f: sub(exact, dec(whole, places)), key: "carry" },
      { f: other, key: "wrong-operation" },
      { f: tenTimes(exact), key: "place-value" },
    ],
  };
}

function decimalMultiply(rng: Rng, d: number): Draft {
  const a = randInt(rng, 12, 98);
  if (d <= 6) {
    // One decimal place times a whole number.
    const b = randInt(rng, 3, 12);
    const exact = dec(a * b, 1);
    return {
      kind: "decimal-multiply",
      text: `${printDec(a, 1)} × ${b}`,
      format: "decimal",
      exact,
      unit: dec(1, 1),
      wrong: [
        { f: tenTimes(exact), key: "place-value" },
        { f: tenth(exact), key: "place-value" },
        { f: add(dec(a, 1), fr(b, 1)), key: "wrong-operation" },
      ],
    };
  }
  const b = randInt(rng, 2, 9);
  const exact = dec(a * b, 2);
  return {
    kind: "decimal-multiply",
    text: `${printDec(a, 1)} × ${printDec(b, 1)}`,
    format: "decimal",
    exact,
    unit: dec(1, 2),
    wrong: [
      { f: tenTimes(exact), key: "place-value" },
      { f: tenth(exact), key: "place-value" },
      { f: add(dec(a, 1), dec(b, 1)), key: "wrong-operation" },
    ],
  };
}

function decimalDivide(rng: Rng, d: number): Draft {
  if (d <= 7) {
    // A one-place decimal divided by a whole number, coming out to one place.
    const divisor = randInt(rng, 2, 9);
    const quotient = randInt(rng, 3, 98); // tenths
    const exact = dec(quotient, 1);
    return {
      kind: "decimal-divide",
      text: `${printDec(divisor * quotient, 1)} ÷ ${divisor}`,
      format: "decimal",
      exact,
      unit: dec(1, 1),
      wrong: [
        { f: tenTimes(exact), key: "place-value" },
        { f: tenth(exact), key: "place-value" },
      ],
    };
  }
  // A decimal divided by a decimal, coming out whole: 4.2 ÷ 0.7.
  const divisor = randInt(rng, 2, 9); // tenths
  const quotient = randInt(rng, 3, 40);
  const exact = fr(quotient, 1);
  return {
    kind: "decimal-divide",
    text: `${printDec(divisor * quotient, 1)} ÷ ${printDec(divisor, 1)}`,
    format: "decimal",
    exact,
    unit: fr(1, 1),
    wrong: [
      { f: tenTimes(exact), key: "place-value" },
      { f: tenth(exact), key: "place-value" },
      { f: mul(dec(divisor * quotient, 1), dec(divisor, 1)), key: "wrong-operation" },
    ],
  };
}

const BOTTOMS = [2, 3, 4, 5, 6, 8, 10, 12] as const;

/** A proper fraction in lowest terms. */
function properFraction(rng: Rng): Fr {
  for (;;) {
    const d = pick(rng, BOTTOMS);
    const n = randInt(rng, 1, d - 1);
    if (gcd(n, d) === 1) return { n, d };
  }
}
const printFr = (f: Fr): string => `${f.n}/${f.d}`;

function fractionAddSubtract(rng: Rng, subtract: boolean): Draft | null {
  let a = properFraction(rng);
  let b = properFraction(rng);
  if (a.d === b.d && a.n === b.n) return null;
  if (subtract && valueOf(a) < valueOf(b)) [a, b] = [b, a];
  const exact = subtract ? sub(a, b) : add(a, b);
  const wrong: Wrong[] = [{ f: subtract ? add(a, b) : fr(Math.abs(a.n * b.d - b.n * a.d), a.d * b.d), key: "wrong-operation" }];
  // Tops and bottoms combined separately, where that still makes a fraction.
  const top = subtract ? a.n - b.n : a.n + b.n;
  const bottom = subtract ? a.d - b.d : a.d + b.d;
  if (top > 0 && bottom > 0) wrong.push({ f: fr(top, bottom), key: "added-across" });
  return {
    kind: subtract ? "fraction-subtract" : "fraction-add",
    text: `${printFr(a)} ${subtract ? "−" : "+"} ${printFr(b)}`,
    format: "fraction",
    exact,
    unit: fr(1, exact.d),
    wrong,
  };
}

function fractionMultiplyDivide(rng: Rng, divide: boolean): Draft | null {
  const a = properFraction(rng);
  const b = properFraction(rng);
  if (a.d === b.d && a.n === b.n) return null;
  const exact = divide ? div(a, b) : mul(a, b);
  return {
    kind: divide ? "fraction-divide" : "fraction-multiply",
    text: `${printFr(a)} ${divide ? "÷" : "×"} ${printFr(b)}`,
    format: "fraction",
    exact,
    unit: fr(1, exact.d),
    wrong: divide
      ? [
          { f: mul(a, b), key: "not-flipped" },
          { f: div(b, a), key: "flipped-first" },
        ]
      : [{ f: div(a, b), key: "wrong-operation" }],
  };
}

function percentOf(rng: Rng, d: number): Draft {
  const percent = pick(rng, d <= 6 ? [10, 20, 25, 50, 75] : [5, 15, 30, 35, 40, 60, 12.5]);
  const base = randInt(rng, 2, d <= 6 ? 30 : 60) * 40;
  const exact = fr(percent * 10 * base, 1000);
  return {
    kind: "percent-of",
    text: `${percent}% of ${base}`,
    format: "decimal",
    exact,
    unit: fr(1, 1),
    wrong: [
      { f: tenTimes(exact), key: "place-value" },
      { f: tenth(exact), key: "place-value" },
    ],
  };
}

function kindsFor(d: number): readonly Kind[] {
  if (d <= 1) return ["whole-add", "whole-subtract"];
  if (d === 2) return ["whole-add", "whole-subtract", "whole-multiply"];
  if (d === 3) return ["whole-multiply", "whole-divide", "whole-subtract"];
  if (d === 4) return ["decimal-add", "decimal-subtract", "whole-multiply", "whole-divide"];
  if (d === 5) return ["decimal-multiply", "percent-of", "decimal-add", "decimal-subtract"];
  if (d === 6) return ["fraction-add", "fraction-subtract", "decimal-divide", "percent-of"];
  if (d === 7) return ["fraction-multiply", "fraction-divide", "decimal-multiply", "decimal-divide"];
  return [
    "whole-add",
    "whole-subtract",
    "whole-multiply",
    "whole-divide",
    "decimal-add",
    "decimal-subtract",
    "decimal-multiply",
    "decimal-divide",
    "fraction-add",
    "fraction-subtract",
    "fraction-multiply",
    "fraction-divide",
    "percent-of",
  ];
}

function draft(rng: Rng, kind: Kind, d: number): Draft | null {
  switch (kind) {
    case "whole-add":
      return wholeAdd(rng, d);
    case "whole-subtract":
      return wholeSubtract(rng, d);
    case "whole-multiply":
      return wholeMultiply(rng, d);
    case "whole-divide":
      return wholeDivide(rng, d);
    case "decimal-add":
      return decimalAddSubtract(rng, d, false);
    case "decimal-subtract":
      return decimalAddSubtract(rng, d, true);
    case "decimal-multiply":
      return decimalMultiply(rng, d);
    case "decimal-divide":
      return decimalDivide(rng, d);
    case "fraction-add":
      return fractionAddSubtract(rng, false);
    case "fraction-subtract":
      return fractionAddSubtract(rng, true);
    case "fraction-multiply":
      return fractionMultiplyDivide(rng, false);
    case "fraction-divide":
      return fractionMultiplyDivide(rng, true);
    case "percent-of":
      return percentOf(rng, d);
  }
}

/** Near-miss steps, in units: a ten first (same last digit), then a one, and so on. */
const STEPS = [10, 1, 20, 2, 30, 3, 40, 4, 50, 5, 60, 6];

const MAX_ATTEMPTS = 300;

export function generate(seed: string, difficulty: number): SprintQuestion {
  const d = clampDifficulty(difficulty);
  const rng = createRng(`80in8:${seed}:${d}`);

  for (let attempt = 0; attempt < MAX_ATTEMPTS; attempt++) {
    const q = draft(rng, pick(rng, kindsFor(d)), d);
    if (!q) continue;
    const exact = valueOf(q.exact);
    if (!(exact > 0)) continue;

    const printed = new Map<number, string>();
    const register = (f: Fr): number => {
      const v = valueOf(f);
      if (!printed.has(v)) printed.set(v, printValue(f, q.format));
      return v;
    };
    const label = (v: number): string => printed.get(v) ?? String(v);
    register(q.exact);

    const wrong: Candidate<MistakeKey>[] = [];
    for (const w of q.wrong) {
      if (!(valueOf(w.f) > 0)) continue;
      // A whole-number question only offers whole numbers.
      if (q.format === "whole" && w.f.d !== 1) continue;
      wrong.push({ value: register(w.f), key: w.key });
    }

    const near = (k: number, dir: -1 | 1): number => {
      const step = q.format === "fraction" ? k : STEPS[k - 1];
      const f = add(q.exact, mul(q.unit, fr(dir * step, 1)));
      if (!(valueOf(f) > 0)) return NaN;
      return register(f);
    };

    const built = buildOptions<MistakeKey>(rng, exact, wrong, label, near);
    if (!built) continue;

    return {
      kind: q.kind,
      text: q.text,
      format: q.format,
      num: q.exact.n,
      den: q.exact.d,
      exact,
      options: built.options,
      labels: built.options.map(label),
      answerIndex: built.answerIndex,
      diagnoses: built.diagnoses,
      difficulty: d,
    };
  }

  throw new Error(`80in8: no valid question for seed ${seed} at difficulty ${d}`);
}

export const QUESTIONS = 80;

/** Eighty questions climb the ten levels evenly: eight at each. */
export function difficultyForIndex(index: number): number {
  return clampDifficulty(1 + Math.floor(index / 8));
}

/**
 * A paper never asks the same sum twice. Question i is the first draw for its
 * slot whose text has not appeared in questions 0 to i - 1, so it depends only
 * on the run seed and the index, whatever order the questions are asked for in.
 * The cache is a speed-up and holds nothing the seed does not determine.
 */
const REDRAWS = 12;
const papers = new Map<string, { questions: SprintQuestion[]; seen: Set<string> }>();

export function questionAt(runSeed: string, index: number): SprintQuestion {
  let paper = papers.get(runSeed);
  if (!paper) {
    if (papers.size >= 8) papers.delete(papers.keys().next().value as string);
    paper = { questions: [], seen: new Set() };
    papers.set(runSeed, paper);
  }
  while (paper.questions.length <= index) {
    const i = paper.questions.length;
    const d = difficultyForIndex(i);
    let q = generate(`${runSeed}#${i}`, d);
    for (let redraw = 1; paper.seen.has(q.text) && redraw <= REDRAWS; redraw++) {
      q = generate(`${runSeed}#${i}~${redraw}`, d);
    }
    paper.seen.add(q.text);
    paper.questions.push(q);
  }
  return paper.questions[index];
}

export function validate(question: SprintQuestion, chosen: number): boolean {
  return chosen === question.answerIndex;
}

export const ROUND_MS = 480_000;
// A fixed paper on a fixed clock: a wrong answer costs points, not time.
export const WRONG_PENALTY_MS = 0;
export const GUESS_FLOOR_MS = 500;

export function score(question: SprintQuestion, msElapsed: number, streak: number): number {
  const base = 100;
  const speed = msElapsed < GUESS_FLOOR_MS ? 0 : Math.max(0, Math.min(1, (10_000 - msElapsed) / 7_000));
  const multiplier = Math.min(2, 1 + streak * 0.05);
  const difficultyBonus = 1 + (question.difficulty - 1) * 0.05;
  return Math.round((base + speed * 100) * multiplier * difficultyBonus);
}
