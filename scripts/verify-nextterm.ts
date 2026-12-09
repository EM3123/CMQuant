/**
 * Property test for Next Term.
 *
 * The generator builds each list one step at a time. The oracle here does not:
 * it computes term i directly from a closed form (a + k·i, a·rⁱ, a triangular
 * sum, a Fibonacci table, a factorial ratio), so a wrong step in the generator
 * cannot agree with it by accident.
 *
 * A sequence question has a second way to be wrong that arithmetic games do
 * not: the list on screen can fit a SIMPLER rule that gives a different next
 * term. Then the "correct" answer is an opinion. So every question is also
 * tested against the three rules a solver tries first (constant gap, constant
 * ratio, constant second gap). If one of them fits every term shown, it must
 * predict the same answer.
 */

import {
  generate,
  questionAt,
  difficultyForIndex,
  validate,
  score,
  label,
  series,
  MISTAKE_LABEL,
  MISTAKE_FIX,
  FAMILY_LABEL,
  type Family,
  type MistakeKey,
  type NextTermQuestion,
  type Params,
} from "../lib/games/nextterm";

const failures: string[] = [];
const note = (why: string) => failures.push(why);

const FIB = [0, 1];
for (let i = 2; i < 40; i++) FIB.push(FIB[i - 1] + FIB[i - 2]);

/** Term i (from 0) by closed form. */
function closedForm(p: Params, i: number): number {
  switch (p.family) {
    case "arithmetic":
      return p.start + p.step * i;
    case "geometric":
      return p.falling ? p.start / p.ratio ** i : p.start * p.ratio ** i;
    case "growing-gap":
      // start + Σ(gap + grow·j) for j < i
      return p.start + p.gap * i + (p.grow * i * (i - 1)) / 2;
    case "square-shift": {
      // Built from odd-number sums rather than a power: n² = Σ(2j − 1), n³ = Σ(3j² − 3j + 1).
      const n = p.from + i;
      let v = 0;
      for (let j = 1; j <= n; j++) v += p.power === 2 ? 2 * j - 1 : 3 * j * j - 3 * j + 1;
      return v + p.shift;
    }
    case "interleaved":
      return i % 2 === 0 ? p.a + p.stepA * (i / 2) : p.b + p.stepB * ((i - 1) / 2);
    case "double-plus":
      // t_i = mⁱ·t₀ + add·(mⁱ − 1)/(m − 1)
      return p.mult ** i * p.start + (p.add * (p.mult ** i - 1)) / (p.mult - 1);
    case "sum-of-two":
      // t_i = first·F(i − 1) + second·F(i), with F(−1) = 1
      return i === 0 ? p.first : p.first * FIB[i - 1] + p.second * FIB[i];
    case "ratio-ladder": {
      // start × (firstMult + i − 1)! / (firstMult − 1)!
      let v = p.start;
      for (let m = p.firstMult; m < p.firstMult + i; m++) v *= m;
      return v;
    }
  }
}

/** If a simple rule fits every shown term, the next term it predicts; otherwise null. */
function simplePredictions(shown: number[]): { rule: string; next: number }[] {
  const out: { rule: string; next: number }[] = [];
  const n = shown.length;
  const d1 = shown.slice(1).map((v, i) => v - shown[i]);
  if (d1.every((g) => g === d1[0])) out.push({ rule: "constant gap", next: shown[n - 1] + d1[0] });
  const ratios = shown.slice(1).map((v, i) => v / shown[i]);
  if (ratios.every((r) => Math.abs(r - ratios[0]) < 1e-12)) out.push({ rule: "constant ratio", next: shown[n - 1] * ratios[0] });
  const d2 = d1.slice(1).map((v, i) => v - d1[i]);
  if (d2.length >= 2 && d2.every((g) => g === d2[0])) {
    out.push({ rule: "constant second gap", next: shown[n - 1] + d1[d1.length - 1] + d2[0] });
  }
  return out;
}

const SEEDS = 300;
const slots = [0, 0, 0, 0];
const ranks = [0, 0, 0, 0];
const mistakes = new Set<MistakeKey>();
const families = new Map<Family, number>();
let questions = 0;
let named = 0;

for (let d = 1; d <= 10; d++) {
  for (let s = 0; s < SEEDS; s++) {
    const seed = `verify-${d}-${s}`;
    let q: NextTermQuestion;
    try {
      q = generate(seed, d);
    } catch (err) {
      note(`d${d} ${seed}: threw ${(err as Error).message}`);
      continue;
    }
    questions++;
    families.set(q.params.family, (families.get(q.params.family) ?? 0) + 1);

    if (JSON.stringify(generate(seed, d)) !== JSON.stringify(q)) note(`d${d} ${seed}: not deterministic`);

    // 1. Every shown term, and the answer, match the closed form.
    const n = q.shown.length;
    for (let i = 0; i < n; i++) {
      const want = closedForm(q.params, i);
      if (Math.abs(want - q.shown[i]) > 1e-6) note(`d${d} ${seed}: term ${i} is ${q.shown[i]}, closed form ${want}`);
    }
    const truth = closedForm(q.params, n);
    if (Math.abs(truth - q.answer) > 1e-6) note(`d${d} ${seed}: answer ${q.answer}, closed form ${truth}`);

    // 2. What is on screen is whole, positive and free of repeats.
    for (const v of [...q.shown, q.answer]) {
      if (!Number.isInteger(v) || v <= 0) note(`d${d} ${seed}: ${v} is not a positive whole number`);
    }
    if (new Set([...q.shown, q.answer]).size !== n + 1) note(`d${d} ${seed}: a value repeats`);

    // 3. No simpler rule fits the shown terms and disagrees.
    for (const guess of simplePredictions(q.shown)) {
      if (Math.abs(guess.next - q.answer) > 1e-9) {
        note(`d${d} ${seed}: ${q.shown.join(", ")} also fits "${guess.rule}", which gives ${guess.next}, not ${q.answer}`);
      }
    }

    // 4. Four distinct labels, the answer among them exactly once.
    const labels = q.options.map(label);
    if (q.options.length !== 4) note(`d${d} ${seed}: ${q.options.length} options`);
    if (new Set(labels).size !== 4) note(`d${d} ${seed}: two options read the same: ${labels.join(" | ")}`);
    if (q.options[q.answerIndex] !== q.answer) note(`d${d} ${seed}: answerIndex is wrong`);
    if (q.options.some((o) => !Number.isInteger(o) || o <= 0)) note(`d${d} ${seed}: an option is not a positive whole number`);
    if (!validate(q, q.answerIndex)) note(`d${d} ${seed}: validate rejects its own answer`);
    for (let i = 0; i < 4; i++) if (i !== q.answerIndex && validate(q, i)) note(`d${d} ${seed}: slot ${i} accepted`);
    slots[q.answerIndex]++;
    ranks[q.options.filter((o) => o < q.answer).length]++;

    // 5. Each named error recomputes, from the closed form, to the option that carries it.
    const last = q.shown[n - 1];
    const p = q.params;
    const expected: Partial<Record<MistakeKey, number>> = {
      "repeated-gap": last + (last - q.shown[n - 2]),
      "two-steps": closedForm(p, n + 1),
      "wrong-strand": closedForm(p, n + 1),
      "dropped-constant":
        p.family === "square-shift" ? closedForm(p, n) - p.shift : p.family === "double-plus" ? last * p.mult : NaN,
      "repeated-ratio": p.family === "ratio-ladder" ? last * (last / q.shown[n - 2]) : NaN,
    };
    q.diagnoses.forEach((key, i) => {
      if (key === null) return;
      named++;
      mistakes.add(key);
      if (!MISTAKE_LABEL[key] || !MISTAKE_FIX[key]) note(`d${d} ${seed}: ${key} has no copy`);
      if (i === q.answerIndex) note(`d${d} ${seed}: the correct option is labelled ${key}`);
      const want = expected[key];
      if (want === undefined || Math.abs(want - q.options[i]) > 1e-6) {
        note(`d${d} ${seed}: ${key} is ${q.options[i]}, recomputes to ${want}`);
      }
      if (key === "wrong-strand" && p.family !== "interleaved") note(`d${d} ${seed}: wrong-strand on a ${p.family} list`);
      if (key === "two-steps" && p.family === "interleaved") note(`d${d} ${seed}: two-steps on a zig-zag`);
    });

    // 6. The step-by-step series agrees with itself at any length.
    const longer = series(p, n + 2);
    if (longer.slice(0, n).join() !== q.shown.join()) note(`d${d} ${seed}: series is not stable in its length`);

    for (const ms of [0, 500, 8000, 60_000]) {
      const pts = score(q, ms, 6);
      if (!Number.isFinite(pts) || pts < 0) note(`d${d} ${seed}: score ${pts}`);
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
const missingFamilies = (Object.keys(FAMILY_LABEL) as Family[]).filter((f) => !families.has(f));

console.log(`questions        ${questions.toLocaleString()}`);
console.log(`families         ${[...families.entries()].map(([f, c]) => `${f} ${c}`).join(", ")}`);
console.log(`answer slot      ${slots.map((c) => `${((c / questions) * 100).toFixed(1)}%`).join("  ")}`);
console.log(`answer rank      ${ranks.map((c) => `${((c / questions) * 100).toFixed(1)}%`).join("  ")}`);
console.log(`named errors     ${(named / questions).toFixed(2)} per question`);
console.log(`errors reached   ${mistakes.size}/${Object.keys(MISTAKE_LABEL).length}`);
console.log(`failures         ${failures.length}`);

if (worstSlot > 0.08) console.log(`\nSLOT IS SKEWED: ${(worstSlot * 100).toFixed(1)} points off even.`);
if (worstRank > 0.08) console.log(`\nRANK IS SKEWED: ${(worstRank * 100).toFixed(1)} points off even.`);
if (unreachable.length) console.log(`\nERRORS NO QUESTION CAN PRODUCE: ${unreachable.join(", ")}`);
if (missingFamilies.length) console.log(`\nFAMILIES NEVER GENERATED: ${missingFamilies.join(", ")}`);

if (failures.length || unreachable.length || missingFamilies.length || worstSlot > 0.08 || worstRank > 0.08) {
  console.log("\nfirst failures");
  for (const f of failures.slice(0, 12)) console.log(`  ${f}`);
  process.exit(1);
}
