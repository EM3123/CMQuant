/**
 * Property test for Quick Odds.
 *
 * The generator answers every question with a closed form. The oracle here
 * uses none of them. It lists outcomes and counts: every roll of the dice,
 * every ordered pair of cards, every committee, every win-loss sequence, and,
 * for the reroll questions, every keep-or-roll policy with every roll it could
 * meet. A wrong formula cannot agree with a count by accident.
 *
 * The named wrong answers are recomputed the same way, from the question's
 * spec, so an option labelled "put the card back" really is what you get by
 * putting the card back.
 */

import {
  generate,
  questionAt,
  difficultyForIndex,
  validate,
  score,
  MISTAKE_LABEL,
  MISTAKE_FIX,
  type Kind,
  type MistakeKey,
  type QuickOddsQuestion,
  type Spec,
  type CardGroup,
} from "../lib/games/quickodds";

const failures: string[] = [];
const note = (why: string) => failures.push(why);

/* ------------------------------------------------------------------ enumerators */

function rolls(dice: number): number[][] {
  let out: number[][] = [[]];
  for (let i = 0; i < dice; i++) out = out.flatMap((r) => [1, 2, 3, 4, 5, 6].map((f) => [...r, f]));
  return out;
}
const sum = (r: number[]) => r.reduce((a, b) => a + b, 0);
const share = <T,>(all: T[], pred: (x: T) => boolean) => all.filter(pred).length / all.length;

// Cards 0..51: rank = c % 13 (0 ace, 10 jack, 11 queen, 12 king), suit = floor(c / 13) (0 hearts, 1 diamonds).
const inGroup = (c: number, g: CardGroup): boolean => {
  const rank = c % 13;
  const suit = Math.floor(c / 13);
  if (g === "aces") return rank === 0;
  if (g === "hearts") return suit === 0;
  if (g === "red") return suit <= 1;
  return rank >= 10;
};
function cardPairs(replace: boolean): [number, number][] {
  const out: [number, number][] = [];
  for (let i = 0; i < 52; i++) for (let j = 0; j < 52; j++) if (replace || i !== j) out.push([i, j]);
  return out;
}

/** Every sequence of `n` tries, each with `b` equally likely results; result 0 is the success. */
function tries(n: number, b: number): number[][] {
  let out: number[][] = [[]];
  for (let i = 0; i < n; i++) out = out.flatMap((r) => Array.from({ length: b }, (_, f) => [...r, f]));
  return out;
}
const perTry = (device: "die" | "coin" | "card") => (device === "die" ? 6 : device === "coin" ? 2 : 4);

function committees(people: number, seats: number): number[] {
  const out: number[] = [];
  for (let mask = 0; mask < 1 << people; mask++) {
    let bits = 0;
    for (let i = 0; i < people; i++) if (mask & (1 << i)) bits++;
    if (bits === seats) out.push(mask);
  }
  return out;
}

function seriesWin(p: number, games: number): number {
  const need = (games + 1) / 2;
  let prob = 0;
  for (let code = 0; code < 1 << games; code++) {
    let wins = 0;
    for (let i = 0; i < games; i++) if (code & (1 << i)) wins++;
    if (wins >= need) prob += p ** wins * (1 - p) ** (games - wins);
  }
  return prob;
}

/** Best average over every threshold policy, with every roll listed. */
const policyCache = new Map<string, number>();
function bestPolicy(sides: number, rerolls: number): number {
  const key = `${sides}:${rerolls}`;
  const hit = policyCache.get(key);
  if (hit !== undefined) return hit;
  let best = 0;
  const faces = Array.from({ length: sides }, (_, i) => i + 1);
  if (rerolls === 1) {
    for (let t = 1; t <= sides + 1; t++) {
      let total = 0;
      for (const a of faces) for (const b of faces) total += a >= t ? a : b;
      best = Math.max(best, total / sides ** 2);
    }
  } else {
    for (let t1 = 1; t1 <= sides + 1; t1++)
      for (let t2 = 1; t2 <= sides + 1; t2++) {
        let total = 0;
        for (const a of faces) for (const b of faces) for (const c of faces) total += a >= t1 ? a : b >= t2 ? b : c;
        best = Math.max(best, total / sides ** 3);
      }
  }
  policyCache.set(key, best);
  return best;
}
const bestCache = new Map<string, number>();
function bestOf(sides: number, count: number): number {
  const key = `${sides}:${count}`;
  const hit = bestCache.get(key);
  if (hit !== undefined) return hit;
  let all: number[][] = [[]];
  for (let i = 0; i < count; i++) all = all.flatMap((r) => Array.from({ length: sides }, (_, f) => [...r, f + 1]));
  const v = all.reduce((acc, r) => acc + Math.max(...r), 0) / all.length;
  bestCache.set(key, v);
  return v;
}

/* ------------------------------------------------------------------ the oracle */

function truth(spec: Spec): number {
  switch (spec.kind) {
    case "dice-total": {
      const all = rolls(spec.dice);
      if (spec.cmp === "at-least") return share(all, (r) => sum(r) >= spec.target);
      if (spec.cmp === "at-most") return share(all, (r) => sum(r) <= spec.target);
      return share(all, (r) => sum(r) === spec.target);
    }
    case "at-least-one":
      return share(tries(spec.trials, perTry(spec.device)), (r) => r.includes(0));
    case "two-cards": {
      const pairs = cardPairs(false);
      if (spec.want === "both") return share(pairs, ([a, b]) => inGroup(a, spec.group) && inGroup(b, spec.group));
      return share(pairs, ([a, b]) => inGroup(a, spec.group) || inGroup(b, spec.group));
    }
    case "given-that": {
      const all = rolls(2);
      if (spec.variant === "shows") {
        const told = all.filter((r) => r.includes(spec.face));
        return share(told, (r) => sum(r) === spec.target);
      }
      const told = all.filter((r) => sum(r) >= spec.atLeast);
      return share(told, (r) => r[0] === r[1]);
    }
    case "which-coin": {
      // Every (coin, flip sequence) pair is equally likely. Keep the pairs that show all heads.
      let allHeads = 0;
      let allHeadsTwoHeaded = 0;
      const sequences = 1 << spec.flips;
      for (let coin = 0; coin < spec.fair + spec.twoHeaded; coin++) {
        const special = coin >= spec.fair;
        for (let seq = 0; seq < sequences; seq++) {
          const heads = special || seq === sequences - 1; // a fair coin shows all heads in one sequence only
          if (!heads) continue;
          allHeads++;
          if (special) allHeadsTwoHeaded++;
        }
      }
      return allHeadsTwoHeaded / allHeads;
    }
    case "committee": {
      const all = committees(spec.people, spec.seats);
      if (spec.want === "both") return share(all, (m) => (m & 1) !== 0 && (m & 2) !== 0);
      return share(all, (m) => (m & 1) !== 0 && (m & 2) === 0);
    }
    case "series":
      return seriesWin(spec.num / spec.den, spec.games);
    case "keep-or-reroll":
      return bestPolicy(spec.sides, spec.rerolls);
  }
}

function mistake(spec: Spec, key: MistakeKey): number {
  switch (spec.kind) {
    case "dice-total": {
      const all = rolls(spec.dice);
      const totals = [...new Set(all.map(sum))];
      const hit = (s: number, strict: boolean) =>
        spec.cmp === "at-least" ? (strict ? s > spec.target : s >= spec.target) : spec.cmp === "at-most" ? (strict ? s < spec.target : s <= spec.target) : s === spec.target;
      if (key === "boundary") return share(all, (r) => hit(sum(r), true));
      if (key === "equal-totals") return share(totals, (s) => hit(s, false));
      if (key === "one-ordering") return all.filter((r) => sum(r) === spec.target && r[0] <= r[1]).length / all.length;
      break;
    }
    case "at-least-one": {
      const all = tries(spec.trials, perTry(spec.device));
      if (key === "added-chances") return spec.trials / perTry(spec.device);
      if (key === "all-not-any") return share(all, (r) => r.every((x) => x === 0));
      if (key === "exactly-one") return share(all, (r) => r.filter((x) => x === 0).length === 1);
      break;
    }
    case "two-cards": {
      const k = Array.from({ length: 52 }, (_, c) => c).filter((c) => inGroup(c, spec.group)).length;
      const back = cardPairs(true);
      if (key === "first-only") return k / 52;
      if (key === "added-chances") return (2 * k) / 52;
      if (key === "with-replacement") {
        if (spec.want === "both") return share(back, ([a, b]) => inGroup(a, spec.group) && inGroup(b, spec.group));
        return share(back, ([a, b]) => inGroup(a, spec.group) || inGroup(b, spec.group));
      }
      break;
    }
    case "given-that": {
      const all = rolls(2);
      if (key === "ignored-condition") {
        return spec.variant === "shows" ? share(all, (r) => sum(r) === spec.target) : share(all, (r) => r[0] === r[1]);
      }
      if (key === "named-die" && spec.variant === "shows") {
        return share(all.filter((r) => r[0] === spec.face), (r) => sum(r) === spec.target);
      }
      break;
    }
    case "which-coin":
      if (key === "ignored-evidence") return spec.twoHeaded / (spec.fair + spec.twoHeaded);
      if (key === "ignored-prior") return truth({ ...spec, fair: 1, twoHeaded: 1 });
      break;
    case "committee": {
      const all = committees(spec.people, spec.seats);
      const ana = share(all, (m) => (m & 1) !== 0);
      const ben = share(all, (m) => (m & 2) !== 0);
      if (key === "first-only") return ana;
      if (key === "independent-picks") return spec.want === "both" ? ana * ben : ana * (1 - ben);
      break;
    }
    case "series": {
      const p = spec.num / spec.den;
      if (key === "single-game") return p;
      if (key === "straight-wins") return p ** ((spec.games + 1) / 2);
      break;
    }
    case "keep-or-reroll":
      if (key === "no-strategy") return bestOf(spec.sides, 1);
      if (key === "best-of-rolls") return bestOf(spec.sides, spec.rerolls + 1);
      break;
  }
  return NaN;
}

/** Read a printed label back into a number. */
function parseLabel(text: string): number {
  const m = /^(\d+)\/(\d+)$/.exec(text);
  return m ? Number(m[1]) / Number(m[2]) : Number(text);
}
const gcd = (a: number, b: number): number => (b === 0 ? a : gcd(b, a % b));

/* ------------------------------------------------------------------ the run */

const SEEDS = 300;
const slots = [0, 0, 0, 0];
const ranks = [0, 0, 0, 0];
const mistakes = new Set<MistakeKey>();
const kinds = new Map<Kind, number>();
let questions = 0;
let named = 0;

for (let d = 1; d <= 10; d++) {
  for (let s = 0; s < SEEDS; s++) {
    const seed = `verify-${d}-${s}`;
    let q: QuickOddsQuestion;
    try {
      q = generate(seed, d);
    } catch (err) {
      note(`d${d} ${seed}: threw ${(err as Error).message}`);
      continue;
    }
    questions++;
    kinds.set(q.spec.kind, (kinds.get(q.spec.kind) ?? 0) + 1);
    const tag = `d${d} ${seed} [${q.spec.kind}]`;

    if (JSON.stringify(generate(seed, d)) !== JSON.stringify(q)) note(`${tag}: not deterministic`);

    // 1. The answer equals the count.
    const want = truth(q.spec);
    if (Math.abs(want - q.exact) > 1e-9) note(`${tag}: answer ${q.exact}, counting gives ${want}. ${q.text}`);
    if (Math.abs(q.num / q.den - q.exact) > 1e-12) note(`${tag}: fraction does not match the value`);
    if (gcd(q.num, q.den) !== 1) note(`${tag}: ${q.num}/${q.den} is not reduced`);
    if (q.format === "fraction" && !(q.exact > 0 && q.exact < 1)) note(`${tag}: ${q.exact} is not a probability`);

    // 2. The prompt is a question, with no leftover template text.
    if (!q.text.trim().endsWith("?")) note(`${tag}: prompt does not end in a question mark`);
    if (/undefined|NaN|\$\{/.test(q.text)) note(`${tag}: prompt has template debris: ${q.text}`);

    // 3. Four distinct labels, each reading back to its own value.
    if (q.options.length !== 4 || q.labels.length !== 4) note(`${tag}: not four options`);
    if (new Set(q.labels).size !== 4) note(`${tag}: two options read the same: ${q.labels.join(" | ")}`);
    q.options.forEach((value, i) => {
      const read = parseLabel(q.labels[i]);
      const tol = q.format === "decimal" ? 0.005 + 1e-9 : 1e-9;
      if (!(Math.abs(read - value) <= tol)) note(`${tag}: label ${q.labels[i]} does not read as ${value}`);
      if (q.format === "fraction" && !(value > 0 && value < 1)) note(`${tag}: option ${q.labels[i]} is not a probability`);
      if (!(value > 0)) note(`${tag}: option ${value} is not positive`);
    });
    if (q.options[q.answerIndex] !== q.exact) note(`${tag}: answerIndex is wrong`);
    if (!validate(q, q.answerIndex)) note(`${tag}: validate rejects its own answer`);
    for (let i = 0; i < 4; i++) if (i !== q.answerIndex && validate(q, i)) note(`${tag}: slot ${i} accepted`);
    slots[q.answerIndex]++;
    ranks[q.options.filter((o) => o < q.exact).length]++;

    // 4. Each named error is what that error actually produces.
    q.diagnoses.forEach((key, i) => {
      if (key === null) return;
      named++;
      mistakes.add(key);
      if (!MISTAKE_LABEL[key] || !MISTAKE_FIX[key]) note(`${tag}: ${key} has no copy`);
      if (i === q.answerIndex) note(`${tag}: the correct option is labelled ${key}`);
      const expected = mistake(q.spec, key);
      if (!(Math.abs(expected - q.options[i]) <= 1e-9)) {
        note(`${tag}: ${key} is ${q.options[i]}, recomputes to ${expected}. ${q.text}`);
      }
    });

    for (const ms of [0, 500, 8000, 90_000]) {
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

const ALL_KINDS: Kind[] = ["dice-total", "at-least-one", "two-cards", "given-that", "which-coin", "committee", "series", "keep-or-reroll"];
const worstSlot = Math.max(...slots.map((c) => Math.abs(c / questions - 0.25)));
const worstRank = Math.max(...ranks.map((c) => Math.abs(c / questions - 0.25)));
const unreachable = (Object.keys(MISTAKE_LABEL) as MistakeKey[]).filter((k) => !mistakes.has(k));
const missingKinds = ALL_KINDS.filter((k) => !kinds.has(k));

console.log(`questions        ${questions.toLocaleString()}`);
console.log(`kinds            ${[...kinds.entries()].map(([k, c]) => `${k} ${c}`).join(", ")}`);
console.log(`answer slot      ${slots.map((c) => `${((c / questions) * 100).toFixed(1)}%`).join("  ")}`);
console.log(`answer rank      ${ranks.map((c) => `${((c / questions) * 100).toFixed(1)}%`).join("  ")}`);
console.log(`named errors     ${(named / questions).toFixed(2)} per question`);
console.log(`errors reached   ${mistakes.size}/${Object.keys(MISTAKE_LABEL).length}`);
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
