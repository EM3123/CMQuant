/**
 * Checks every worked number used in docs/practice/optiver/*.md.
 *
 * The lesson modules quote numbers. A number that is wrong in a study guide is
 * worse than no number, because the reader cannot tell. Each check recomputes
 * the value a second way: exact enumeration, a dynamic programme, a frequency
 * count, or a grid search, rather than the closed form written in the module.
 */

import { normalCdf } from "../lib/labs/distributions";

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

// Exact probability of exactly 50 heads in 100 tosses.
{
  let logC = 0;
  for (let i = 1; i <= 50; i++) logC += Math.log(100 - 50 + i) - Math.log(i);
  expect("P(exactly 50 heads in 100)", Math.exp(logC) * 0.5 ** 100, 0.0796, 1e-4);
}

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


/* ----------------------------------------------- practice questions in the lessons */

// Enumerators: every outcome of n dice, n coin flips, and the 52-card deck.
function diceCount(n: number, pred: (r: number[]) => boolean): number {
  let count = 0;
  for (let code = 0; code < 6 ** n; code++) {
    const r: number[] = [];
    let c = code;
    for (let i = 0; i < n; i++) {
      r.push((c % 6) + 1);
      c = Math.floor(c / 6);
    }
    if (pred(r)) count++;
  }
  return count;
}
function coinCount(n: number, pred: (s: string) => boolean): number {
  let count = 0;
  for (let code = 0; code < 2 ** n; code++) {
    let s = "";
    for (let i = 0; i < n; i++) s += (code >> i) & 1 ? "H" : "T";
    if (pred(s)) count++;
  }
  return count;
}
const total = (r: number[]) => r.reduce((a, b) => a + b, 0);
// Cards 0..51: rank = c % 13 (0 is the ace, 12 the king), suit = floor(c / 13) (0 is hearts).
const cardCount = (pred: (rank: number, suit: number) => boolean) => {
  let count = 0;
  for (let c = 0; c < 52; c++) if (pred(c % 13, Math.floor(c / 13))) count++;
  return count;
};
// Chance that a player who wins each game with p wins at least `need` of `games`, by listing sequences.
function seriesWin(p: number, games: number, need: number): number {
  let prob = 0;
  for (let code = 0; code < 2 ** games; code++) {
    let wins = 0;
    for (let i = 0; i < games; i++) if ((code >> i) & 1) wins++;
    if (wins >= need) prob += p ** wins * (1 - p) ** (games - wins);
  }
  return prob;
}

// 01 Beat The Odds
expect("two dice, total 10 or more", diceCount(2, (r) => total(r) >= 10) / 36, 1 / 6, 1e-12);
{
  const ways = [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].map((s) => diceCount(2, (r) => total(r) === s));
  expect("two-dice totals 1,2,3,4,5,6,5,4,3,2,1", ways.join() === "1,2,3,4,5,6,5,4,3,2,1" ? 1 : 0, 1, 0);
}
expect("Q1 at least one six in four rolls", diceCount(4, (r) => r.includes(6)) / 1296, 0.518, 5e-4);
{
  let both = 0;
  let pairs = 0;
  for (let i = 0; i < 52; i++)
    for (let j = 0; j < 52; j++) {
      if (i === j) continue;
      pairs++;
      if (i % 13 === 0 && j % 13 === 0) both++;
    }
  expect("Q2 two aces without replacement", both / pairs, 1 / 221, 1e-12);
}
{
  // Keep the first roll if it reaches threshold t, else take a fresh roll. Search every t.
  const reroll = [1, 2, 3, 4, 5, 6].reduce((a, b) => a + b, 0) / 6;
  let best = 0;
  let bestT = 0;
  for (let t = 1; t <= 7; t++) {
    const ev = [1, 2, 3, 4, 5, 6].reduce((acc, r) => acc + (r >= t ? r : reroll), 0) / 6;
    if (ev > best) {
      best = ev;
      bestT = t;
    }
  }
  expect("Q3 keep-or-reroll value", best, 4.25, 1e-12);
  expect("Q3 keep from 4 upwards", bestT, 4, 0);
}
{
  // Four equally likely (coin, face) pairs: fair H, fair T, double H, double H.
  const faces = [
    { double: false, heads: true },
    { double: false, heads: false },
    { double: true, heads: true },
    { double: true, heads: true },
  ];
  const heads = faces.filter((f) => f.heads);
  expect("Q4 two-headed coin given heads", heads.filter((f) => f.double).length / heads.length, 2 / 3, 1e-12);
}
{
  let committees = 0;
  let withBoth = 0;
  for (let a = 0; a < 7; a++)
    for (let b = a + 1; b < 7; b++)
      for (let c = b + 1; c < 7; c++) {
        committees++;
        const m = [a, b, c];
        if (m.includes(0) && m.includes(1)) withBoth++;
      }
  expect("Q5 committees of 3 from 7", committees, 35, 0);
  expect("Q5 both Ana and Ben", withBoth / committees, 1 / 7, 1e-12);
}
expect("Q6 a 4-to-1 bet breaks even at 1/5", 4 * 0.2 - 1 * 0.8, 0, 1e-12);
expect("blind guess among five, −1 for wrong", 0.2 - 0.8, -0.6, 1e-12);
expect("guess between two, −1 for wrong", 0.5 - 0.5, 0, 1e-12);
expect("one exact sequence of five flips", coinCount(5, (s) => s === "HTHTH") / 32, 1 / 32, 1e-12);
expect("1/6", 1 / 6, 0.167, 5e-4);
expect("1/12", 1 / 12, 0.083, 5e-4);
expect("e^-1", Math.exp(-1), 0.37, 5e-3);

// 02 NumberLogic: each rule is checked against every shown term before its next term is taken.
function followsRule(seq: number[], step: (prev: number[], i: number) => number): boolean {
  for (let i = 1; i < seq.length; i++) if (step(seq.slice(0, i), i) !== seq[i]) return false;
  return true;
}
{
  const s = [4, 7, 12, 19, 28];
  const d = s.slice(1).map((v, i) => v - s[i]);
  checks++;
  if (d.join() !== "3,5,7,9") failures.push("sample sequence gaps should be 3,5,7,9");
  expect("sample sequence next term", s[4] + d[3] + 2, 39, 0);
}
{
  const s = [5, 11, 23, 47, 95];
  checks++;
  if (!followsRule(s, (prev) => 2 * prev[prev.length - 1] + 1)) failures.push("Q1 should follow double-plus-one");
  expect("Q1 next term", 2 * 95 + 1, 191, 0);
}
{
  const s = [2, 5, 10, 17, 26];
  checks++;
  if (!followsRule(s, (_, i) => (i + 1) ** 2 + 1)) failures.push("Q2 should be n² + 1");
  expect("Q2 next term", 6 ** 2 + 1, 37, 0);
}
{
  const s = [2, 12, 4, 10, 6, 8];
  const odd = s.filter((_, i) => i % 2 === 0);
  const even = s.filter((_, i) => i % 2 === 1);
  checks++;
  if (odd.join() !== "2,4,6" || even.join() !== "12,10,8") failures.push("Q3 split should be 2,4,6 and 12,10,8");
  expect("Q3 next term (7th, odd position)", odd[odd.length - 1] + 2, 8, 0);
}
{
  const s = [3, 4, 8, 17, 33];
  const d = s.slice(1).map((v, i) => v - s[i]);
  checks++;
  if (d.join() !== "1,4,9,16") failures.push("Q4 gaps should be squares");
  expect("Q4 next term", 33 + 25, 58, 0);
}
{
  const s = [1, 2, 6, 24, 120];
  checks++;
  if (!followsRule(s, (prev, i) => prev[prev.length - 1] * (i + 1))) failures.push("Q5 should multiply by 2, 3, 4, 5");
  expect("Q5 next term", 120 * 6, 720, 0);
}
{
  const bottoms = [2, 6, 12, 20];
  checks++;
  if (!followsRule(bottoms, (_, i) => (i + 1) * (i + 2))) failures.push("Q6 bottoms should be n(n + 1)");
  expect("Q6 next bottom", 5 * 6, 30, 0);
}
expect("Q7 47 × 38", 47 * 38, 1786, 0);
expect("Q7 last digit of 7 × 8", (7 * 8) % 10, 6, 0);
expect("product chain next term", 18 * 108, 1944, 0);
expect("up 20% then down 20%", 1.2 * 0.8, 0.96, 1e-12);

// 03 Likelihood-List
expect("sample: total 7", diceCount(2, (r) => total(r) === 7), 6, 0);
expect("sample: total 2", diceCount(2, (r) => total(r) === 2), 1, 0);
expect("sample: doubles", diceCount(2, (r) => r[0] === r[1]), 6, 0);
expect("sample: total at least 4", diceCount(2, (r) => total(r) >= 4), 33, 0);
expect("pairs among 23 people", (23 * 22) / 2, 253, 0);
expect("best-of-three by listing sequences", seriesWin(0.6, 3, 2), 0.648, 1e-12);
expect("best-of-three, first two won", 0.6 * 0.6, 0.36, 1e-12);
expect("best-of-three, won in three", 2 * 0.6 * 0.4 * 0.6, 0.288, 1e-12);
expect("Q1 exactly 2 heads in 4", coinCount(4, (s) => s.split("H").length - 1 === 2), 6, 0);
expect("Q1 at least 1 head in 4", coinCount(4, (s) => s.includes("H")), 15, 0);
expect("Q1 all four the same", coinCount(4, (s) => s === "HHHH" || s === "TTTT"), 2, 0);
expect("Q1 exactly HTHT", coinCount(4, (s) => s === "HTHT"), 1, 0);
expect("Q2 hearts", cardCount((_, suit) => suit === 0), 13, 0);
expect("Q2 kings", cardCount((rank) => rank === 12), 4, 0);
expect("Q2 king of hearts", cardCount((rank, suit) => rank === 12 && suit === 0), 1, 0);
expect("Q2 heart or king", cardCount((rank, suit) => rank === 12 || suit === 0), 16, 0);
expect("Q3 no sixes in three rolls", diceCount(3, (r) => !r.includes(6)), 125, 0);
expect("Q3 at least one six", diceCount(3, (r) => r.includes(6)), 91, 0);
expect("Q3 all three the same", diceCount(3, (r) => r[0] === r[1] && r[1] === r[2]), 6, 0);
expect("Q3 all three different", diceCount(3, (r) => new Set(r).size === 3), 120, 0);
expect("Q4 best-of-five", seriesWin(0.6, 5, 3), 0.683, 5e-4);
expect("Q5 total 7", diceCount(2, (r) => total(r) === 7), 6, 0);
expect("Q5 total 6 or 8", diceCount(2, (r) => total(r) === 6 || total(r) === 8), 10, 0);
expect("Q5 both even", diceCount(2, (r) => r[0] % 2 === 0 && r[1] % 2 === 0), 9, 0);
expect("Q5 at least one six", diceCount(2, (r) => r.includes(6)), 11, 0);

// 04 Intervals
{
  // The miss rate at each row's best band, from the same log-normal model as the score table.
  const rows: [number, number, number][] = [
    [0.05, 1.11, 0.04],
    [0.1, 1.19, 0.08],
    [0.2, 1.31, 0.18],
    [0.5, 1.49, 0.43],
  ];
  for (const [sigma, f, want] of rows) {
    const miss = 2 - 2 * normalCdf(Math.log(f) / sigma);
    expect(`miss rate σ=${sigma}`, miss, want, 0.006);
  }
  // With no real idea (σ = 1), both the best band (1.59) and the cap (1.65) miss over 60% of the time.
  for (const f of [1.59, 1.65]) {
    checks++;
    if (!(2 - 2 * normalCdf(Math.log(f)) > 0.6)) failures.push(`with no idea, ×/÷${f} should miss over 60% of the time`);
  }

  const factors = [1.11, 1.19, 1.31, 1.49, 1.65];
  const lows = factors.map((f) => Math.round(1000 / f / 10) * 10);
  const highs = factors.map((f) => Math.round(1000 * f));
  checks++;
  if (lows.join() !== "900,840,760,670,610") failures.push(`range lows around 1,000: ${lows.join()}`);
  checks++;
  if (highs.join() !== "1110,1190,1310,1490,1650") failures.push(`range highs around 1,000: ${highs.join()}`);
}
expect("widest useful factor e^0.5", Math.exp(0.5), 1.65, 0.01);
expect("2^20 by repeated doubling", Array.from({ length: 20 }).reduce<number>((acc) => acc * 2, 1), 1_048_576, 0);
expect("plain average of 2 and 400", (2 + 400) / 2, 201, 0);
expect("1/8", 1 / 8, 0.125, 1e-12);
expect("1/9", 1 / 9, 0.111, 5e-4);
expect("walk: 5 at 101", 5 * 101, 505, 0);
expect("walk: 7 at 102", 7 * 102, 714, 0);
expect("walk: total for 12", 505 + 714, 1219, 0);
expect("÷1.3 around 1,000", Math.round(1000 / 1.3 / 10) * 10, 770, 0);
expect("pool depth middle √(1.5 × 2.5)", Math.sqrt(1.5 * 2.5), 1.94, 0.005);
expect("pool guess in litres", 10 * 5 * 1.94 * 1000, 97000, 0.5);
expect("pool range low", Math.round((97000 / 1.31) / 1000) * 1000, 74000, 0);
expect("pool range high", Math.round((97000 * 1.31) / 1000) * 1000, 127000, 0);
expect("pool at 2 m deep", 10 * 5 * 2 * 1000, 100000, 0);
expect("Q1 seconds in a day", 24 * 60 * 60, 86400, 0);
expect("Q2 seconds in a year", 365 * 86400, 31_536_000, 0);
expect("Q2 π × 10^7 is within 1% of a year", Math.abs(Math.PI * 1e7 - 31_536_000) / 31_536_000 < 0.01 ? 1 : 0, 1, 0);
expect("Q3 heartbeats in a day", 70 * 60 * 24, 100800, 0);
expect("Q4 middle of 20 and 500", Math.sqrt(20 * 500), 100, 1e-12);
expect("Q4 plain average", (20 + 500) / 2, 260, 0);
expect("Q5 low", Math.round(400 / 1.31), 305, 0);
expect("Q5 high", Math.round(400 * 1.31), 524, 0);
expect("Q6 pool litres", 50 * 25 * 2 * 1000, 2_500_000, 0);
expect("three 25% errors combined", Math.sqrt(3) * 25, 43, 0.5);

// 05 Order Books: walk each book level by level.
function walk(levels: { price: number; size: number }[], qty: number): number {
  let left = qty;
  let money = 0;
  for (const level of levels) {
    const take = Math.min(level.size, left);
    money += take * level.price;
    left -= take;
  }
  return left > 0 ? NaN : money;
}
{
  const proceeds = walk(
    [
      { price: 99, size: 10 },
      { price: 98, size: 15 },
      { price: 97, size: 25 },
    ],
    20,
  );
  expect("Q1 proceeds of a 20-lot sell", proceeds, 1970, 0);
  expect("Q1 average sell price", proceeds / 20, 98.5, 1e-12);
}
expect("Q2 cross-venue edge", 100.6 - 100.4, 0.2, 1e-9);
{
  const buildS = 21 - 9; // buy A at its ask, sell B at its bid
  expect("Q3 cost to build A − B", buildS, 12, 0);
  expect("Q3 edge against a 12.5 bid", 12.5 - buildS, 0.5, 1e-12);
}
{
  const build = 31 + 2 * 16;
  const apart = 30 + 2 * 15;
  expect("Q4 cost to build A + 2B", build, 63, 0);
  expect("Q4 money from parts", apart, 60, 0);
  checks++;
  if (61 > build || 62 < apart) failures.push("Q4 should have no profit");
}
{
  const size = Math.min(10, Math.floor(50 / 1), Math.floor(12 / 2));
  expect("Q5 size", size, 6, 0);
  expect("Q5 profit", size * (66 - (31 + 2 * 16)), 18, 0);
}
{
  // Sell the call, buy the put, buy the share: check the profit at every final price.
  let worst = Infinity;
  let best = -Infinity;
  for (let st = 0; st <= 300; st += 0.5) {
    const payoff = st + Math.max(95 - st, 0) - Math.max(st - 95, 0);
    const profit = payoff - (100 + 2 - 8);
    worst = Math.min(worst, profit);
    best = Math.max(best, profit);
  }
  expect("Q6 conversion profit, worst case", worst, 1, 1e-9);
  expect("Q6 conversion profit, best case", best, 1, 1e-9);
}

/* ----------------------------------------------- report */

console.log(`checks           ${checks}`);
console.log(`failures         ${failures.length}`);
if (failures.length) {
  for (const f of failures) console.log(`  ${f}`);
  process.exit(1);
}
