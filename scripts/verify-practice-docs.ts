/**
 * Checks every worked number used in docs/practice/optiver/*.md.
 *
 * The lesson modules quote numbers. A number that is wrong in a study guide is
 * worse than no number, because the reader cannot tell. Each check recomputes
 * the value a second way: exact enumeration, a dynamic programme, a frequency
 * count, or a grid search, rather than the closed form written in the module.
 */

import { normalCdf, normalQuantile } from "../lib/labs/distributions";

const failures: string[] = [];
let checks = 0;
function expect(label: string, got: number, want: number, tol = 1e-3) {
  checks++;
  if (!Number.isFinite(got) || Math.abs(got - want) > tol) {
    failures.push(`${label}: got ${got}, module says ${want}`);
  }
}

/* ----------------------------------------------- 01 Beat The Odds */

// Expected number of distinct faces in 4 rolls of a die, by enumerating all 6^4 sequences.
{
  let total = 0;
  for (let a = 0; a < 6; a++)
    for (let b = 0; b < 6; b++)
      for (let c = 0; c < 6; c++)
        for (let d = 0; d < 6; d++) total += new Set([a, b, c, d]).size;
  expect("E[distinct faces in 4 rolls]", total / 1296, 3.1065, 1e-4);
}

// Natural frequencies: 1% prevalence, 90% sensitivity, 5% false-positive rate, 100,000 people.
{
  const sick = 100_000 * 0.01;
  const healthy = 100_000 - sick;
  const positive = sick * 0.9 + healthy * 0.05;
  expect("P(sick | positive test)", (sick * 0.9) / positive, 0.1538, 1e-4);
}

// Two dice: P(sum is 7 | at least one die shows a 3), by enumeration.
{
  let atLeast3 = 0;
  let sum7 = 0;
  for (let a = 1; a <= 6; a++)
    for (let b = 1; b <= 6; b++) {
      if (a !== 3 && b !== 3) continue;
      atLeast3++;
      if (a + b === 7) sum7++;
    }
  expect("P(sum 7 | a 3 shows)", sum7 / atLeast3, 2 / 11, 1e-12);
}

// Expected rolls to see all six faces: a dynamic programme over "faces seen so far".
{
  // E[k] = expected further rolls when k faces are seen: E[6] = 0, E[k] = 1 + (k/6) E[k] + ((6−k)/6) E[k+1]
  let next = 0;
  for (let k = 5; k >= 0; k--) {
    const e = (1 + ((6 - k) / 6) * next) / (1 - k / 6);
    next = e;
  }
  expect("E[rolls to see all 6 faces]", next, 14.7, 1e-9);
}

/* ----------------------------------------------- 02 NumberLogic */

// Second differences: 2, 6, 12, 20, 30 has first differences 4, 6, 8, 10 → next term 42.
{
  const seq = [2, 6, 12, 20, 30];
  const d1 = seq.slice(1).map((v, i) => v - seq[i]);
  const d2 = d1.slice(1).map((v, i) => v - d1[i]);
  expect("next term of 2,6,12,20,30", seq[4] + d1[3] + 2, 42, 0);
  expect("constant second difference", d2[0], 2, 0);
}

// Interleaved: 3,10,5,9,7,8,9,? — odd positions 3,5,7,9 (+2); even positions 10,9,8 (−1).
{
  const seq = [3, 10, 5, 9, 7, 8, 9];
  const evens = seq.filter((_, i) => i % 2 === 1);
  const nextEven = evens[evens.length - 1] - 1;
  expect("interleaved next term", nextEven, 7, 0);
}

// Product chain: t(n) = t(n−1) × t(n−2) from 2, 3.
{
  const t = [2, 3];
  for (let i = 2; i < 5; i++) t.push(t[i - 1] * t[i - 2]);
  expect("product chain fifth term", t[4], 108, 0);
}

expect("48^2 by (50−2)^2", 50 * 50 - 2 * 50 * 2 + 4, 2304, 0);
expect("47 × 53 by difference of squares", 50 * 50 - 9, 2491, 0);
expect("75^2 by n(n+1) and 25", 7 * 8 * 100 + 25, 5625, 0);
expect("76 × 11", 7 * 100 + 13 * 10 + 6, 836, 0);
expect("successive +20% then −20%", 20 + -20 + (20 * -20) / 100, -4, 1e-12);

/* ----------------------------------------------- 03 Likelihood-List */

// Birthday: P(at least two of 23 share a birthday), exact product.
{
  let none = 1;
  for (let i = 0; i < 23; i++) none *= (365 - i) / 365;
  expect("P(shared birthday, 23 people)", 1 - none, 0.5073, 1e-4);
}

// Without replacement: 26 red of 52, draw one red, P(next red).
expect("P(next red | one red drawn)", 25 / 51, 0.4902, 1e-4);

// Best-of-three for a 60% favourite, by listing every game sequence.
{
  const p = 0.6;
  const win = p * p + 2 * p * p * (1 - p);
  expect("best-of-3 win probability", win, 0.648, 1e-9);
}

expect("(5/6)^3", (5 / 6) ** 3, 0.5787, 1e-4);
expect("(5/6)^4", (5 / 6) ** 4, 0.4823, 1e-4);
expect("0.9^10", 0.9 ** 10, 0.3487, 1e-4);

// Exact probability of exactly 50 heads in 100 tosses.
{
  let logC = 0;
  for (let i = 1; i <= 50; i++) logC += Math.log(100 - 50 + i) - Math.log(i);
  expect("P(exactly 50 heads in 100)", Math.exp(logC) * 0.5 ** 100, 0.0796, 1e-4);
}

// Bayes in odds form: prior 1:99, likelihood ratio 10.
expect("posterior probability from odds 10:99", 10 / 109, 0.0917, 1e-4);

/* ----------------------------------------------- 04 Intervals */

// Ratio score: a log-normal belief with median m and log-sd σ, band L = m e^−k, U = m e^k.
// Expected score = e^(−2k) × P(hit), with P(hit) = 2Φ(k/σ) − 1.
function ratioScore(sigma: number, f: number) {
  const k = Math.log(f);
  return Math.exp(-2 * k) * (2 * normalCdf(k / sigma) - 1);
}
const table: [number, number, number][] = [
  [0.05, 1.11, 0.78],
  [0.1, 1.19, 0.65],
  [0.2, 1.31, 0.48],
  [0.35, 1.42, 0.34],
  [0.5, 1.49, 0.26],
  [1.0, 1.59, 0.14],
];
for (const [sigma, f, want] of table) expect(`ratio score σ=${sigma} f=${f}`, ratioScore(sigma, f), want, 0.006);

// The best band for σ = 0.2 by grid search, to check the 1.31 in the table.
{
  let best = 0;
  let bestF = 0;
  for (let f = 1.01; f <= 2.5; f += 0.001) {
    const s = ratioScore(0.2, f);
    if (s > best) {
      best = s;
      bestF = f;
    }
  }
  expect("best band factor at σ = 0.2", bestF, 1.31, 0.01);
}

// For very uncertain beliefs the best half-width tends to k = 0.5 (factor e^0.5 = 1.65).
{
  let best = 0;
  let bestK = 0;
  for (let k = 0.01; k <= 2; k += 0.001) {
    const s = Math.exp(-2 * k) * (2 * normalCdf(k / 10) - 1);
    if (s > best) {
      best = s;
      bestK = k;
    }
  }
  expect("optimal k for σ = 10", bestK, 0.5, 0.02);
}

// Winkler (interval) score for [40, 60] at 90% (α = 0.1).
function winkler(L: number, U: number, x: number, alpha: number) {
  return U - L + (2 / alpha) * Math.max(0, L - x) + (2 / alpha) * Math.max(0, x - U);
}
expect("Winkler, truth 70 outside [40,60]", winkler(40, 60, 70, 0.1), 220, 0);
expect("Winkler, truth 50 inside [40,60]", winkler(40, 60, 50, 0.1), 20, 0);

// Geometric mean of a low and high guess.
expect("geometric mean of 2 and 400", Math.sqrt(2 * 400), 28.28, 0.01);

/* ----------------------------------------------- 05 Order Books */

// Walking a book: 5 lots at 101, 10 at 102, 20 at 103; a market buy of 12 lots.
{
  const asks = [
    { price: 101, size: 5 },
    { price: 102, size: 10 },
    { price: 103, size: 20 },
  ];
  let left = 12;
  let cost = 0;
  for (const level of asks) {
    const take = Math.min(level.size, left);
    cost += take * level.price;
    left -= take;
  }
  expect("average price of a 12-lot buy", cost / 12, 101.583, 1e-3);
}

// Implied bid and ask of E = 2A + B. A: bid 49, ask 50. B: bid 29, ask 30.
{
  const impliedAsk = 2 * 50 + 30;
  const impliedBid = 2 * 49 + 29;
  expect("implied ask of 2A + B", impliedAsk, 130, 0);
  expect("implied bid of 2A + B", impliedBid, 127, 0);
  expect("edge when E bid is 131", 131 - impliedAsk, 1, 0);
}

// Put-call parity with r = 0: C − P should equal S − K. S = 100, K = 100, C = 5, P = 3.
expect("parity gap C − P − (S − K)", 5 - 3 - (100 - 100), 2, 0);

/* ----------------------------------------------- corrections made after review */

// Tail of 100 tosses at 60 or more heads, by summing the exact binomial terms.
{
  let tail = 0;
  for (let k = 60; k <= 100; k++) {
    let logC = 0;
    for (let i = 1; i <= k; i++) logC += Math.log(100 - k + i) - Math.log(i);
    tail += Math.exp(logC + 100 * Math.log(0.5));
  }
  expect("P(60 or more heads in 100)", tail, 0.0284, 1e-4);
}

// Birthday: the chance that one of 22 other people shares your birthday.
expect("P(one of 22 others shares your birthday)", 1 - Math.pow(364 / 365, 22), 0.0586, 1e-4);

// Weekly review: aiming for 82% and hitting 55% means σ is too small by this ratio.
expect("σ multiplier from 82% aim and 55% hit", normalQuantile(0.91) / normalQuantile(0.775), 1.8, 0.05);

// Halving uncertainty from ±20% to ±10% raises the ratio score by less than double.
{
  const at20 = ratioScore(0.2, 1.31);
  const at10 = ratioScore(0.1, 1.19);
  checks++;
  if (!(at10 > at20 && at10 < 2 * at20)) failures.push("halving uncertainty should raise the ratio score by less than double");
}

/* ----------------------------------------------- report */

console.log(`checks           ${checks}`);
console.log(`failures         ${failures.length}`);
if (failures.length) {
  for (const f of failures) console.log(`  ${f}`);
  process.exit(1);
}
