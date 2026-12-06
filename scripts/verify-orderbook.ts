/**
 * Property test for Order Book.
 *
 * The oracle walks the book with cumulative depth instead of the generator's
 * remaining-lots loop: for each lot number 1..N it asks which level that lot
 * fills at, and averages those prices. A different route to the same number.
 */

import {
  generate,
  questionAt,
  difficultyForIndex,
  validate,
  score,
  MISTAKE_LABEL,
  MISTAKE_FIX,
  type BookQuestion,
  type MistakeKey,
} from "../lib/games/orderbook";

const failures: string[] = [];
const note = (why: string) => failures.push(why);

/** The price each of the N lots fills at, by walking cumulative depth. */
function lotPrices(levels: { price: number; size: number }[], lots: number): number[] | null {
  const out: number[] = [];
  let depth = 0;
  let idx = 0;
  for (let lot = 1; lot <= lots; lot++) {
    while (idx < levels.length && lot > depth + levels[idx].size) {
      depth += levels[idx].size;
      idx++;
    }
    if (idx >= levels.length) return null;
    out.push(levels[idx].price);
  }
  return out;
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
    let q: BookQuestion;
    try {
      q = generate(seed, d);
    } catch (err) {
      note(`d${d} ${seed}: threw ${(err as Error).message}`);
      continue;
    }
    questions++;

    if (JSON.stringify(generate(seed, d)) !== JSON.stringify(q)) note(`d${d} ${seed}: not deterministic`);

    // 1. The book is well formed: asks ascend, bids descend, and the bid is below the ask.
    for (let i = 1; i < q.asks.length; i++) {
      if (q.asks[i].price <= q.asks[i - 1].price) note(`d${d} ${seed}: asks do not ascend`);
    }
    for (let i = 1; i < q.bids.length; i++) {
      if (q.bids[i].price >= q.bids[i - 1].price) note(`d${d} ${seed}: bids do not descend`);
    }
    if (q.bids[0].price >= q.asks[0].price) note(`d${d} ${seed}: the book is crossed`);

    // 2. The average price matches the cumulative-depth walk.
    const prices = lotPrices(q.asks, q.lots);
    if (!prices) note(`d${d} ${seed}: the order cannot be filled from the displayed book`);
    else {
      const avg = prices.reduce((a, b) => a + b, 0) / q.lots;
      if (Math.abs(avg - q.exact) > 1e-9) note(`d${d} ${seed}: exact ${q.exact}, walk ${avg}`);
      // The order must reach past the top level, or best-only is not a mistake.
      if (q.lots <= q.asks[0].size) note(`d${d} ${seed}: the order fits the top level`);
    }

    // 3. Screen labels, answer position, distinct options.
    const labels = q.options.map((o) => o.toFixed(2));
    if (new Set(labels).size !== 4) note(`d${d} ${seed}: two options read the same: ${labels.join(", ")}`);
    if (labels[q.answerIndex] !== q.exact.toFixed(2)) note(`d${d} ${seed}: answer label mismatch`);
    if (q.options[q.answerIndex] !== q.exact) note(`d${d} ${seed}: answerIndex is wrong`);
    if (!validate(q, q.answerIndex)) note(`d${d} ${seed}: validate rejects its own answer`);
    for (let i = 0; i < 4; i++) if (i !== q.answerIndex && validate(q, i)) note(`d${d} ${seed}: slot ${i} accepted`);
    slots[q.answerIndex]++;
    ranks[q.options.filter((o) => o < q.exact).length]++;

    // 4. Each named error recomputes to its option from the printed book.
    const bestAsk = q.asks[0].price;
    const bestBid = q.bids[0].price;
    const touched = q.fills.map((f) => f.price);
    let remaining = q.lots;
    let bidTotal = 0;
    for (const level of q.bids) {
      if (remaining <= 0) break;
      const take = Math.min(level.size, remaining);
      bidTotal += level.price * take;
      remaining -= take;
    }
    const expect: Partial<Record<MistakeKey, number>> = {
      "best-only": bestAsk,
      "simple-mean": touched.reduce((a, b) => a + b, 0) / touched.length,
      "mid-price": (bestAsk + bestBid) / 2,
    };
    if (remaining <= 0) expect["sell-side"] = bidTotal / q.lots;

    q.diagnoses.forEach((key, i) => {
      if (key === null) return;
      named++;
      mistakes.add(key);
      if (!MISTAKE_LABEL[key] || !MISTAKE_FIX[key]) note(`d${d} ${seed}: ${key} has no copy`);
      if (i === q.answerIndex) note(`d${d} ${seed}: the correct option is labelled ${key}`);
      const want = expect[key];
      if (want === undefined) note(`d${d} ${seed}: ${key} named but not computable here`);
      else if (Math.abs(want - q.options[i]) > 1e-9) note(`d${d} ${seed}: ${key} is ${q.options[i]}, recomputes to ${want}`);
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
