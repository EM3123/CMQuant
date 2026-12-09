/**
 * Property test for 80 In 8.
 *
 * The oracle does not import the generator's arithmetic. It reads each question
 * the way a player does, as printed text ("3.6 × 0.4", "5/6 − 1/4",
 * "12.5% of 240"), parses the numbers into exact fractions of big integers, and
 * works the sum out again. If the text and the stored answer ever disagree,
 * this is where it shows.
 *
 * Each named wrong answer is rebuilt from the parsed numbers as well, so an
 * option labelled "divided without flipping" really is the two fractions
 * multiplied.
 */

import {
  generate,
  questionAt,
  difficultyForIndex,
  validate,
  score,
  QUESTIONS,
  ROUND_MS,
  MISTAKE_LABEL,
  MISTAKE_FIX,
  type Kind,
  type MistakeKey,
  type SprintQuestion,
} from "../lib/games/eightyineight";

const failures: string[] = [];
const note = (why: string) => failures.push(why);

/* ------------------------------------------------------------------ big rationals */

type Q = { n: bigint; d: bigint };
const big = (x: number | bigint) => BigInt(x);
const ZERO = BigInt(0);
const ONE = BigInt(1);
const B10 = BigInt(10);
const bgcd = (a: bigint, b: bigint): bigint => {
  a = a < ZERO ? -a : a;
  b = b < ZERO ? -b : b;
  while (b) [a, b] = [b, a % b];
  return a;
};
const q = (n: bigint, d: bigint): Q => {
  if (d < ZERO) [n, d] = [-n, -d];
  const g = bgcd(n, d) || ONE;
  return { n: n / g, d: d / g };
};
const qadd = (a: Q, b: Q) => q(a.n * b.d + b.n * a.d, a.d * b.d);
const qsub = (a: Q, b: Q) => q(a.n * b.d - b.n * a.d, a.d * b.d);
const qmul = (a: Q, b: Q) => q(a.n * b.n, a.d * b.d);
const qdiv = (a: Q, b: Q) => q(a.n * b.d, a.d * b.n);
const qabs = (a: Q) => q(a.n < ZERO ? -a.n : a.n, a.d);
const qeq = (a: Q, b: Q) => a.n === b.n && a.d === b.d;
const qnum = (a: Q) => Number(a.n) / Number(a.d);
const TEN = q(B10, ONE);

/** "27", "3.60", "5/6" or "1,234" as an exact fraction. */
function parseNumber(text: string): Q {
  const t = text.replace(/,/g, "");
  let m = /^(\d+)\/(\d+)$/.exec(t);
  if (m) return q(BigInt(m[1]), BigInt(m[2]));
  m = /^(\d+)\.(\d+)$/.exec(t);
  if (m) return q(BigInt(m[1] + m[2]), B10 ** BigInt(m[2].length));
  if (/^\d+$/.test(t)) return q(BigInt(t), ONE);
  throw new Error(`cannot read number "${text}"`);
}

type Parsed = { a: Q; b: Q; op: "+" | "−" | "×" | "÷" | "%"; aText: string; bText: string };

function parse(text: string): Parsed {
  let m = /^(\S+)% of (\S+)$/.exec(text);
  if (m) return { a: parseNumber(m[1]), b: parseNumber(m[2]), op: "%", aText: m[1], bText: m[2] };
  m = /^(\S+) ([+−×÷]) (\S+)$/.exec(text);
  if (!m) throw new Error(`cannot read question "${text}"`);
  return { a: parseNumber(m[1]), b: parseNumber(m[3]), op: m[2] as Parsed["op"], aText: m[1], bText: m[3] };
}

function work(p: Parsed): Q {
  switch (p.op) {
    case "+":
      return qadd(p.a, p.b);
    case "−":
      return qsub(p.a, p.b);
    case "×":
      return qmul(p.a, p.b);
    case "÷":
      return qdiv(p.a, p.b);
    case "%":
      return qdiv(qmul(p.a, p.b), q(BigInt(100), ONE));
  }
}

const OP_OF: Record<Kind, Parsed["op"]> = {
  "whole-add": "+",
  "whole-subtract": "−",
  "whole-multiply": "×",
  "whole-divide": "÷",
  "decimal-add": "+",
  "decimal-subtract": "−",
  "decimal-multiply": "×",
  "decimal-divide": "÷",
  "fraction-add": "+",
  "fraction-subtract": "−",
  "fraction-multiply": "×",
  "fraction-divide": "÷",
  "percent-of": "%",
};

/** Every value a named error could honestly be, for this question. */
function mistakeValues(kind: Kind, p: Parsed, exact: Q, key: MistakeKey): Q[] {
  const fraction = kind.startsWith("fraction");
  switch (key) {
    case "place-value":
      return [qmul(exact, TEN), qdiv(exact, TEN)];
    case "carry": {
      // One ten out for whole numbers; one whole unit out for decimals.
      const step = kind.startsWith("whole") ? TEN : q(ONE, ONE);
      return [qadd(exact, step), qsub(exact, step)];
    }
    case "wrong-operation":
      if (p.op === "+") return [qabs(qsub(p.a, p.b))];
      if (p.op === "−") return [qadd(p.a, p.b)];
      if (p.op === "×") return [fraction ? qdiv(p.a, p.b) : qadd(p.a, p.b)];
      if (p.op === "÷") return [kind === "whole-divide" ? qsub(p.a, p.b) : qmul(p.a, p.b)];
      return [];
    case "added-across": {
      if (!fraction) return [];
      const [an, ad] = p.aText.split("/").map(BigInt);
      const [bn, bd] = p.bText.split("/").map(BigInt);
      if (p.op === "+") return [q(an + bn, ad + bd)];
      if (p.op === "−" && ad !== bd) return [q(an - bn, ad - bd)];
      return [];
    }
    case "not-flipped":
      return kind === "fraction-divide" ? [qmul(p.a, p.b)] : [];
    case "flipped-first":
      return kind === "fraction-divide" ? [qdiv(p.b, p.a)] : [];
  }
}

/* ------------------------------------------------------------------ the run */

const SEEDS = 300;
const slots = [0, 0, 0, 0];
const ranks = [0, 0, 0, 0];
const mistakes = new Set<MistakeKey>();
const kinds = new Map<Kind, number>();
let questions = 0;
let named = 0;

function check(item: SprintQuestion, tag: string) {
  let p: Parsed;
  try {
    p = parse(item.text);
  } catch (err) {
    note(`${tag}: ${(err as Error).message}`);
    return;
  }
  if (p.op !== OP_OF[item.kind]) note(`${tag}: kind ${item.kind} but the text says ${p.op}`);

  // 1. The stored answer is the printed sum, worked again.
  const want = work(p);
  if (!(want.n === big(item.num) && want.d === big(item.den))) {
    note(`${tag}: "${item.text}" stored ${item.num}/${item.den}, works out to ${want.n}/${want.d}`);
  }
  if (Math.abs(item.exact - qnum(want)) > 1e-9) note(`${tag}: exact ${item.exact} is not ${qnum(want)}`);
  if (!(item.exact > 0)) note(`${tag}: answer is not positive`);

  // 2. Four distinct labels, each reading back to its own value.
  if (item.options.length !== 4 || item.labels.length !== 4) note(`${tag}: not four options`);
  if (new Set(item.labels).size !== 4) note(`${tag}: two options read the same: ${item.labels.join(" | ")}`);
  item.options.forEach((value, i) => {
    let read: number;
    try {
      read = qnum(parseNumber(item.labels[i]));
    } catch {
      note(`${tag}: label "${item.labels[i]}" is not a number`);
      return;
    }
    if (Math.abs(read - value) > 1e-9) note(`${tag}: label ${item.labels[i]} does not read as ${value}`);
    if (!(value > 0)) note(`${tag}: option ${value} is not positive`);
    if (item.format === "whole" && !Number.isInteger(value)) note(`${tag}: whole-number question offers ${value}`);
  });
  // The label of the right answer is the worked answer, exactly.
  try {
    if (!qeq(parseNumber(item.labels[item.answerIndex]), want)) {
      note(`${tag}: right answer prints as ${item.labels[item.answerIndex]}, should be ${want.n}/${want.d}`);
    }
  } catch {
    /* reported above */
  }
  if (item.options[item.answerIndex] !== item.exact) note(`${tag}: answerIndex is wrong`);
  if (!validate(item, item.answerIndex)) note(`${tag}: validate rejects its own answer`);
  for (let i = 0; i < 4; i++) if (i !== item.answerIndex && validate(item, i)) note(`${tag}: slot ${i} accepted`);

  // 3. Each named error is that error, rebuilt from the printed numbers.
  item.diagnoses.forEach((key, i) => {
    if (key === null) return;
    named++;
    mistakes.add(key);
    if (!MISTAKE_LABEL[key] || !MISTAKE_FIX[key]) note(`${tag}: ${key} has no copy`);
    if (i === item.answerIndex) note(`${tag}: the correct option is labelled ${key}`);
    const allowed = mistakeValues(item.kind, p, want, key).map(qnum);
    if (!allowed.some((v) => Math.abs(v - item.options[i]) <= 1e-9)) {
      note(`${tag}: "${item.text}" option ${item.labels[i]} is labelled ${key}, which gives ${allowed.join(" or ") || "nothing"}`);
    }
  });
}

for (let d = 1; d <= 10; d++) {
  for (let s = 0; s < SEEDS; s++) {
    const seed = `verify-${d}-${s}`;
    let item: SprintQuestion;
    try {
      item = generate(seed, d);
    } catch (err) {
      note(`d${d} ${seed}: threw ${(err as Error).message}`);
      continue;
    }
    questions++;
    kinds.set(item.kind, (kinds.get(item.kind) ?? 0) + 1);
    const tag = `d${d} ${seed} [${item.kind}]`;
    if (JSON.stringify(generate(seed, d)) !== JSON.stringify(item)) note(`${tag}: not deterministic`);
    check(item, tag);
    slots[item.answerIndex]++;
    ranks[item.options.filter((o) => o < item.exact).length]++;
    for (const ms of [0, 300, 4000, 30_000]) {
      const pts = score(item, ms, 6);
      if (!Number.isFinite(pts) || pts < 0) note(`${tag}: score ${pts}`);
    }
  }
}

// Whole papers, as a player meets them: eighty questions, difficulty never falling, few repeats.
const PAPERS = 40;
let repeats = 0;
let worstPaper = 0;
for (let paper = 0; paper < PAPERS; paper++) {
  const seen = new Set<string>();
  let dup = 0;
  let previous = 0;
  for (let i = 0; i < QUESTIONS; i++) {
    const item = questionAt(`paper-${paper}`, i);
    const d = difficultyForIndex(i);
    if (d < previous) note(`paper ${paper}: difficulty fell at question ${i + 1}`);
    previous = d;
    if (item.difficulty !== d) note(`paper ${paper} q${i + 1}: wrong difficulty`);
    check(item, `paper ${paper} q${i + 1} [${item.kind}]`);
    if (seen.has(item.text)) dup++;
    seen.add(item.text);
  }
  repeats += dup;
  worstPaper = Math.max(worstPaper, dup);
  if (dup > 0) note(`paper ${paper}: ${dup} repeated questions`);
}
// A question depends on the seed and the index only, not on the order of asking.
{
  const backwards: string[] = [];
  for (let i = QUESTIONS - 1; i >= 0; i--) backwards[i] = questionAt("order-a", i).text;
  // Push "order-a" out of the cache, then ask again from the front.
  for (let k = 0; k < 10; k++) questionAt(`flush-${k}`, 0);
  for (let i = 0; i < QUESTIONS; i++) {
    if (questionAt("order-a", i).text !== backwards[i]) note(`question ${i + 1} changes with the order it is asked for in`);
  }
}
if (difficultyForIndex(0) !== 1 || difficultyForIndex(QUESTIONS - 1) !== 10) note("the paper does not run from level 1 to level 10");
if (ROUND_MS !== 8 * 60 * 1000) note("the round is not eight minutes");
if (QUESTIONS !== 80) note("the paper is not eighty questions");

const ALL_KINDS = Object.keys(OP_OF) as Kind[];
const worstSlot = Math.max(...slots.map((c) => Math.abs(c / questions - 0.25)));
const worstRank = Math.max(...ranks.map((c) => Math.abs(c / questions - 0.25)));
const unreachable = (Object.keys(MISTAKE_LABEL) as MistakeKey[]).filter((k) => !mistakes.has(k));
const missingKinds = ALL_KINDS.filter((k) => !kinds.has(k));

console.log(`questions        ${questions.toLocaleString()} by seed, plus ${PAPERS} whole papers of ${QUESTIONS}`);
console.log(`kinds            ${kinds.size}/${ALL_KINDS.length}`);
console.log(`answer slot      ${slots.map((c) => `${((c / questions) * 100).toFixed(1)}%`).join("  ")}`);
console.log(`answer rank      ${ranks.map((c) => `${((c / questions) * 100).toFixed(1)}%`).join("  ")}`);
console.log(`named errors     ${(named / (questions + PAPERS * QUESTIONS)).toFixed(2)} per question`);
console.log(`errors reached   ${mistakes.size}/${Object.keys(MISTAKE_LABEL).length}`);
console.log(`repeats          ${repeats} across ${PAPERS} papers, worst paper ${worstPaper}`);
console.log(`failures         ${failures.length}`);

if (worstSlot > 0.08) console.log(`\nSLOT IS SKEWED: ${(worstSlot * 100).toFixed(1)} points off even.`);
if (worstRank > 0.08) console.log(`\nRANK IS SKEWED: ${(worstRank * 100).toFixed(1)} points off even.`);
if (unreachable.length) console.log(`\nERRORS NO QUESTION CAN PRODUCE: ${unreachable.join(", ")}`);
if (missingKinds.length) console.log(`\nKINDS NEVER GENERATED: ${missingKinds.join(", ")}`);

if (failures.length || unreachable.length || missingKinds.length || worstSlot > 0.08 || worstRank > 0.08) {
  console.log("\nfirst failures");
  for (const f of failures.slice(0, 15)) console.log(`  ${f}`);
  process.exit(1);
}
