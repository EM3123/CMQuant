/**
 * Property test for Rank It.
 *
 * The generator finds each outcome's chance by listing every result of the
 * scenario and testing it. The oracle here never lists anything: every count
 * comes from a combinatorial formula worked out by hand (binomial
 * coefficients, products of card counts, complements). If a predicate in the
 * generator says something other than its words, the formula for the words
 * disagrees with it.
 *
 * A ranking question is only fair if the order is certain, so the test also
 * requires four different counts, a true order that strictly falls, and wrong
 * orders that are exactly the slips they are labelled as.
 */

import {
  generate,
  questionAt,
  difficultyForIndex,
  validate,
  score,
  pool,
  minGap,
  closestPair,
  orderLabel,
  MISTAKE_LABEL,
  MISTAKE_FIX,
  SETUP,
  type MistakeKey,
  type RankItQuestion,
  type Scenario,
} from "../lib/games/rankit";

const failures: string[] = [];
const note = (why: string) => failures.push(why);

const choose = (n: number, k: number): number => {
  let v = 1;
  for (let i = 1; i <= k; i++) v = (v * (n - k + i)) / i;
  return Math.round(v);
};
const ways2 = (s: number) => 6 - Math.abs(s - 7);

/** The number of results an outcome covers, by formula. */
function formula(scenario: Scenario, id: string): number {
  const param = Number(id.split("-").pop());

  if (scenario === "two-dice") {
    if (id.startsWith("total-eq-")) return ways2(param);
    if (id.startsWith("total-ge-")) return ((13 - param) * (14 - param)) / 2; // 1 + 2 + … + (13 − t), for t ≥ 7
    if (id.startsWith("total-le-")) return ((param - 1) * param) / 2; // 1 + 2 + … + (t − 1), for t ≤ 7
    const table: Record<string, number> = {
      doubles: 6,
      "both-even": 3 * 3,
      "any-six": 36 - 5 * 5,
      "no-six": 5 * 5,
      "one-six": 2 * 5,
      "first-greater": (36 - 6) / 2,
      "total-even": 3 * 3 + 3 * 3, // both even, or both odd
      "total-prime": ways2(2) + ways2(3) + ways2(5) + ways2(7) + ways2(11),
      "differ-by-one": 2 * 5,
      "product-even": 36 - 3 * 3,
      "both-high": 2 * 2,
    };
    return table[id] ?? NaN;
  }

  if (scenario === "three-dice") {
    const table: Record<string, number> = {
      "any-six": 216 - 125,
      "no-six": 125,
      "one-six": 3 * 25,
      "two-plus-sixes": 3 * 5 + 1,
      "all-same": 6,
      "all-different": 6 * 5 * 4,
      "one-pair": 216 - 6 - 120,
      // Totals of three dice: 3→1, 4→3, 5→6, 10→27, 15→10, 16→6, 17→3, 18→1.
      "total-eq-10": 27,
      "total-ge-15": 10 + 6 + 3 + 1,
      "total-le-5": 1 + 3 + 6,
      "all-even": 3 * 3 * 3,
    };
    return table[id] ?? NaN;
  }

  if (scenario === "coins-4" || scenario === "coins-5") {
    const n = scenario === "coins-4" ? 4 : 5;
    if (id.startsWith("exactly-")) return choose(n, param);
    if (id.startsWith("at-least-")) {
      let c = 0;
      for (let k = param; k <= n; k++) c += choose(n, k);
      return c;
    }
    let more = 0;
    for (let k = Math.floor(n / 2) + 1; k <= n; k++) more += choose(n, k);
    const table: Record<string, number> = {
      "all-same": 2,
      "first-two-heads": 2 ** (n - 2),
      alternating: 2,
      "more-heads": more,
      // Sequences with no two heads together: 2, 3, 5, 8, 13 for lengths 1 to 5.
      "no-adjacent-heads": n === 4 ? 8 : 13,
      "ends-match": 2 ** (n - 1),
    };
    return table[id] ?? NaN;
  }

  if (scenario === "one-card") {
    const table: Record<string, number> = {
      heart: 13,
      red: 26,
      face: 3 * 4,
      ace: 4,
      "king-of-hearts": 1,
      "heart-or-king": 13 + 4 - 1,
      "red-face": 3 * 2,
      "black-ace": 2,
      number: 9 * 4,
      "spade-or-face": 13 + 12 - 3,
      "not-heart": 52 - 13,
      "king-or-queen": 8,
      "red-not-face": 26 - 6,
    };
    return table[id] ?? NaN;
  }

  // Two cards, as ordered pairs: 52 × 51 of them.
  const table: Record<string, number> = {
    "both-red": 26 * 25,
    "same-suit": 52 * 12,
    pair: 52 * 3,
    "both-aces": 4 * 3,
    "any-ace": 52 * 51 - 48 * 47,
    "mixed-colours": 52 * 26,
    "any-heart": 52 * 51 - 39 * 38,
    "both-faces": 12 * 11,
    "no-face": 40 * 39,
  };
  return table[id] ?? NaN;
}

const SPACE: Record<Scenario, number> = {
  "two-dice": 36,
  "three-dice": 216,
  "coins-4": 16,
  "coins-5": 32,
  "one-card": 52,
  "two-cards": 52 * 51,
};
const SCENARIOS = Object.keys(SPACE) as Scenario[];

/* ------------------------------------------------------------------ the whole pool, once */

let poolEvents = 0;
for (const scenario of SCENARIOS) {
  const { space, events } = pool(scenario);
  if (space !== SPACE[scenario]) note(`${scenario}: ${space} results, expected ${SPACE[scenario]}`);
  const ids = new Set<string>();
  const texts = new Set<string>();
  for (const e of events) {
    poolEvents++;
    const want = formula(scenario, e.id);
    if (!(want === e.count)) note(`${scenario} "${e.text}": listing gives ${e.count}, formula gives ${want}`);
    if (ids.has(e.id)) note(`${scenario}: id ${e.id} appears twice`);
    if (texts.has(e.text)) note(`${scenario}: text "${e.text}" appears twice`);
    ids.add(e.id);
    texts.add(e.text);
  }
}

/* ------------------------------------------------------------------ the questions */

const SEEDS = 300;
const slots = [0, 0, 0, 0];
const mistakes = new Set<MistakeKey>();
const scenarios = new Map<Scenario, number>();
const lettersFirst = [0, 0, 0, 0];
let questions = 0;

const isPermutation = (o: number[]) => o.length === 4 && [...o].sort().join() === "0,1,2,3";

for (let d = 1; d <= 10; d++) {
  for (let s = 0; s < SEEDS; s++) {
    const seed = `verify-${d}-${s}`;
    let q: RankItQuestion;
    try {
      q = generate(seed, d);
    } catch (err) {
      note(`d${d} ${seed}: threw ${(err as Error).message}`);
      continue;
    }
    questions++;
    scenarios.set(q.scenario, (scenarios.get(q.scenario) ?? 0) + 1);
    const tag = `d${d} ${seed} [${q.scenario}]`;

    if (JSON.stringify(generate(seed, d)) !== JSON.stringify(q)) note(`${tag}: not deterministic`);
    if (q.setup !== SETUP[q.scenario]) note(`${tag}: wrong setup sentence`);
    if (q.space !== SPACE[q.scenario]) note(`${tag}: wrong number of results`);

    // 1. Four outcomes, each with the count its words imply, and no certainties.
    if (q.events.length !== 4) note(`${tag}: ${q.events.length} outcomes`);
    for (const e of q.events) {
      if (formula(q.scenario, e.id) !== e.count) note(`${tag}: "${e.text}" has ${e.count}, formula ${formula(q.scenario, e.id)}`);
      if (e.count <= 0 || e.count >= q.space) note(`${tag}: "${e.text}" is impossible or certain`);
    }
    if (new Set(q.events.map((e) => e.text)).size !== 4) note(`${tag}: two outcomes read the same`);

    // 2. No ties, and the gap the difficulty promises.
    const counts = q.events.map((e) => e.count);
    if (new Set(counts).size !== 4) note(`${tag}: a tie: ${counts.join(", ")}`);
    const sorted = [...counts].sort((a, b) => b - a);
    for (let i = 0; i < 3; i++) {
      const gap = (sorted[i] - sorted[i + 1]) / sorted[i];
      if (!(gap > minGap(d))) note(`${tag}: gap ${gap.toFixed(3)} is under the ${minGap(d)} promised at d${d}`);
    }

    // 3. The true order strictly falls, and is the option marked correct.
    if (!isPermutation(q.order)) note(`${tag}: order is not a permutation`);
    for (let i = 0; i < 3; i++) {
      if (!(q.events[q.order[i]].count > q.events[q.order[i + 1]].count)) note(`${tag}: order does not strictly fall`);
    }
    if (q.options.length !== 4) note(`${tag}: ${q.options.length} options`);
    if (q.options.some((o) => !isPermutation(o))) note(`${tag}: an option is not a permutation`);
    if (new Set(q.options.map(orderLabel)).size !== 4) note(`${tag}: two options read the same`);
    if (orderLabel(q.options[q.answerIndex]) !== orderLabel(q.order)) note(`${tag}: answerIndex is wrong`);
    if (!validate(q, q.answerIndex)) note(`${tag}: validate rejects its own answer`);
    for (let i = 0; i < 4; i++) if (i !== q.answerIndex && validate(q, i)) note(`${tag}: slot ${i} accepted`);
    slots[q.answerIndex]++;
    lettersFirst[q.order[0]]++;

    // 4. Each wrong order is the slip it is labelled as.
    const close = closestPair(q.events, q.order);
    let closeSeen = 0;
    q.diagnoses.forEach((key, i) => {
      const option = q.options[i];
      if (i === q.answerIndex) {
        if (key !== null) note(`${tag}: the correct option is labelled ${key}`);
        return;
      }
      if (key === null) {
        note(`${tag}: a wrong option carries no diagnosis`);
        return;
      }
      mistakes.add(key);
      if (!MISTAKE_LABEL[key] || !MISTAKE_FIX[key]) note(`${tag}: ${key} has no copy`);
      // Positions where this option differs from the truth.
      const differs = [0, 1, 2, 3].filter((j) => option[j] !== q.order[j]);
      const adjacentSwap =
        differs.length === 2 && differs[1] === differs[0] + 1 && option[differs[0]] === q.order[differs[1]] && option[differs[1]] === q.order[differs[0]];
      if (key === "reversed") {
        if (orderLabel(option) !== orderLabel([...q.order].reverse())) note(`${tag}: "reversed" is not the reverse`);
      } else if (!adjacentSwap) {
        note(`${tag}: ${key} is not a swap of two neighbours`);
      } else if (key === "close-pair") {
        closeSeen++;
        if (differs[0] !== close) note(`${tag}: close-pair swaps position ${differs[0]}, the closest is ${close}`);
      } else if (differs[0] === close) {
        note(`${tag}: a swap of the closest pair is labelled ${key}`);
      }
    });
    if (closeSeen !== 1) note(`${tag}: ${closeSeen} close-pair options, expected 1`);

    for (const ms of [0, 500, 8000, 120_000]) {
      const pts = score(q, ms, 6);
      if (!Number.isFinite(pts) || pts < 0) note(`${tag}: score ${pts}`);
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
// Which letter is most likely should not be predictable either.
const worstLetter = Math.max(...lettersFirst.map((c) => Math.abs(c / questions - 0.25)));
const unreachable = (Object.keys(MISTAKE_LABEL) as MistakeKey[]).filter((k) => !mistakes.has(k));
const missing = SCENARIOS.filter((sc) => !scenarios.has(sc));

console.log(`pool             ${poolEvents} outcomes across ${SCENARIOS.length} scenarios, all matching their formulas: ${failures.length === 0}`);
console.log(`questions        ${questions.toLocaleString()}`);
console.log(`scenarios        ${[...scenarios.entries()].map(([k, c]) => `${k} ${c}`).join(", ")}`);
console.log(`answer slot      ${slots.map((c) => `${((c / questions) * 100).toFixed(1)}%`).join("  ")}`);
console.log(`top letter       ${lettersFirst.map((c) => `${((c / questions) * 100).toFixed(1)}%`).join("  ")}`);
console.log(`errors reached   ${mistakes.size}/${Object.keys(MISTAKE_LABEL).length}`);
console.log(`failures         ${failures.length}`);

if (worstSlot > 0.08) console.log(`\nSLOT IS SKEWED: ${(worstSlot * 100).toFixed(1)} points off even.`);
if (worstLetter > 0.08) console.log(`\nTOP LETTER IS SKEWED: ${(worstLetter * 100).toFixed(1)} points off even.`);
if (unreachable.length) console.log(`\nERRORS NO QUESTION CAN PRODUCE: ${unreachable.join(", ")}`);
if (missing.length) console.log(`\nSCENARIOS NEVER GENERATED: ${missing.join(", ")}`);

if (failures.length || unreachable.length || missing.length || worstSlot > 0.08 || worstLetter > 0.08) {
  console.log("\nfirst failures");
  for (const f of failures.slice(0, 15)) console.log(`  ${f}`);
  process.exit(1);
}
