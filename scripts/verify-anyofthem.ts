/**
 * Property test for Any Of Them.
 *
 * The oracle does not use the complement formula. It enumerates every
 * combination of outcomes for the events (2^n of them), adds up the
 * probability of each combination in which at least one event happens, and
 * compares that with the generator's exact fraction. A complement error in the
 * generator cannot survive that.
 */

import {
  generate,
  questionAt,
  difficultyForIndex,
  validate,
  score,
  MISTAKE_LABEL,
  MISTAKE_FIX,
  type AnyQuestion,
  type MistakeKey,
} from "../lib/games/anyofthem";

const failures: string[] = [];
const note = (why: string) => failures.push(why);

/** P(at least one event happens), by enumerating every outcome. */
function enumerate(q: AnyQuestion): number {
  const n = q.events.length;
  let total = 0;
  for (let mask = 0; mask < 1 << n; mask++) {
    let p = 1;
    let anyHappens = false;
    for (let i = 0; i < n; i++) {
      const pi = q.events[i].num / q.events[i].den;
      if (mask & (1 << i)) {
        p *= pi;
        anyHappens = true;
      } else {
        p *= 1 - pi;
      }
    }
    if (anyHappens) total += p;
  }
  return total;
}

const SEEDS = 300;
const slots = [0, 0, 0, 0];
const ranks = [0, 0, 0, 0];
const mistakes = new Set<MistakeKey>();
let questions = 0;
let named = 0;

for (let d = 1; d <= 10; d++) {
  for (let s = 0; s < SEEDS; s++) {
    const seed = `verify-${d}-${s}`;
    let q: AnyQuestion;
    try {
      q = generate(seed, d);
    } catch (err) {
      note(`d${d} ${seed}: threw ${(err as Error).message}`);
      continue;
    }
    questions++;

    if (JSON.stringify(generate(seed, d)) !== JSON.stringify(q)) note(`d${d} ${seed}: not deterministic`);

    // 1. The answer equals the enumerated probability, and the fraction is exact.
    const truth = enumerate(q);
    if (Math.abs(truth - q.exact) > 1e-12) note(`d${d} ${seed}: exact ${q.exact}, enumeration ${truth}`);
    const fracValue = q.numerator / q.denominator;
    if (Math.abs(fracValue - q.exact) > 1e-15) note(`d${d} ${seed}: fraction does not match the value`);

    // 2. The screen label is three decimals, and the four labels are distinct.
    const labels = q.options.map((o) => o.toFixed(3));
    if (new Set(labels).size !== 4) note(`d${d} ${seed}: two options read the same: ${labels.join(", ")}`);
    if (labels[q.answerIndex] !== q.exact.toFixed(3)) note(`d${d} ${seed}: answer label mismatch`);
    if (q.options.some((o) => !(o > 0 && o < 1))) note(`d${d} ${seed}: an option is not a probability`);
    if (q.options[q.answerIndex] !== q.exact) note(`d${d} ${seed}: answerIndex is wrong`);
    if (!validate(q, q.answerIndex)) note(`d${d} ${seed}: validate rejects its own answer`);
    for (let i = 0; i < 4; i++) if (i !== q.answerIndex && validate(q, i)) note(`d${d} ${seed}: slot ${i} accepted`);
    slots[q.answerIndex]++;
    ranks[q.options.filter((o) => o < q.exact).length]++;

    // 3. Each named error recomputes to its option from the printed events.
    const ps = q.events.map((e) => e.num / e.den);
    const expect: Record<MistakeKey, number> = {
      summed: ps.reduce((a, b) => a + b, 0),
      "all-not-any": ps.reduce((a, b) => a * b, 1),
      "first-only": ps[0],
      "complements-summed": 1 - ps.reduce((a, p) => a + (1 - p), 0),
    };
    q.diagnoses.forEach((key, i) => {
      if (key === null) return;
      named++;
      mistakes.add(key);
      if (!MISTAKE_LABEL[key] || !MISTAKE_FIX[key]) note(`d${d} ${seed}: ${key} has no copy`);
      if (i === q.answerIndex) note(`d${d} ${seed}: the correct option is labelled ${key}`);
      if (Math.abs(expect[key] - q.options[i]) > 1e-9) {
        note(`d${d} ${seed}: ${key} is ${q.options[i]}, recomputes to ${expect[key]}`);
      }
    });

    for (const ms of [0, 500, 8000, 40_000]) {
      const p = score(q, ms, 6);
      if (!Number.isFinite(p) || p < 0) note(`d${d} ${seed}: score ${p}`);
    }
  }
}

let previous = 0;
for (let i = 0; i < 60; i++) {
  const d = difficultyForIndex(i);
  if (d < previous) note(`difficulty fell at index ${i}`);
  previous = d;
  if (questionAt("run", i).difficulty !== d) note(`index ${i}: wrong difficulty`);
}

const worstSlot = Math.max(...slots.map((c) => Math.abs(c / questions - 0.25)));
const worstRank = Math.max(...ranks.map((c) => Math.abs(c / questions - 0.25)));
const unreachable = (Object.keys(MISTAKE_LABEL) as MistakeKey[]).filter((k) => !mistakes.has(k));

console.log(`questions        ${questions.toLocaleString()}`);
console.log(`answer slot      ${slots.map((c) => `${((c / questions) * 100).toFixed(1)}%`).join("  ")}`);
console.log(`answer rank      ${ranks.map((c) => `${((c / questions) * 100).toFixed(1)}%`).join("  ")}`);
console.log(`named errors     ${(named / questions).toFixed(2)} per question`);
console.log(`errors reached   ${mistakes.size}/${Object.keys(MISTAKE_LABEL).length}`);
console.log(`failures         ${failures.length}`);

if (worstSlot > 0.08) console.log(`\nSLOT IS SKEWED: ${(worstSlot * 100).toFixed(1)} points off even.`);
if (worstRank > 0.08) console.log(`\nRANK IS SKEWED: ${(worstRank * 100).toFixed(1)} points off even.`);
if (unreachable.length) console.log(`\nERRORS NO QUESTION CAN PRODUCE: ${unreachable.join(", ")}`);

if (failures.length || unreachable.length || worstSlot > 0.08 || worstRank > 0.08) {
  console.log("\nfirst failures");
  for (const f of failures.slice(0, 12)) console.log(`  ${f}`);
  process.exit(1);
}
