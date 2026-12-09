// QUICK ODDS - mixed probability questions against the clock, in the style of a
// timed multiple-choice probability test.
//
// EIGHT KINDS OF QUESTION, each solved here by a closed form:
//   dice-total      the total of two or three dice clears, misses or hits a target
//   at-least-one    at least one success in a few independent tries
//   two-cards       two cards dealt without replacement
//   given-that      a chance after you are told something about the roll
//   which-coin      which coin you are holding, after seeing it land heads
//   committee       whether named people are picked for a group
//   series          winning a best-of-three or best-of-five
//   keep-or-reroll  the average score when you may roll again
//
// Every answer is kept as an exact fraction of integers. The verifier does not
// use these formulas: it lists every outcome (every roll, every pair of cards,
// every committee, every policy) and counts.
//
// THE NAMED ERRORS are the standard slips: an off-by-one boundary, treating the
// totals as equally likely, adding chances, multiplying when the question said
// "any", putting the card back, ignoring what you were told, ignoring how rare
// the special coin is, and taking the best roll when you must keep the last.

import { createRng, randInt, pick, clampDifficulty, type Rng } from "@/lib/rng";
import { buildOptions, type Candidate } from "@/lib/games/choice";

export type Kind =
  | "dice-total"
  | "at-least-one"
  | "two-cards"
  | "given-that"
  | "which-coin"
  | "committee"
  | "series"
  | "keep-or-reroll";

export type MistakeKey =
  | "boundary"
  | "equal-totals"
  | "one-ordering"
  | "added-chances"
  | "all-not-any"
  | "exactly-one"
  | "with-replacement"
  | "first-only"
  | "ignored-condition"
  | "named-die"
  | "ignored-evidence"
  | "ignored-prior"
  | "independent-picks"
  | "single-game"
  | "straight-wins"
  | "no-strategy"
  | "best-of-rolls";

export type CardGroup = "aces" | "hearts" | "red" | "faces";

export type Spec =
  | { kind: "dice-total"; dice: 2 | 3; cmp: "at-least" | "at-most" | "exactly"; target: number }
  | { kind: "at-least-one"; device: "die" | "coin" | "card"; trials: number }
  | { kind: "two-cards"; group: CardGroup; want: "both" | "at-least-one" }
  | { kind: "given-that"; variant: "shows"; face: number; target: number }
  | { kind: "given-that"; variant: "high-total"; atLeast: number }
  | { kind: "which-coin"; fair: number; twoHeaded: number; flips: number }
  | { kind: "committee"; people: number; seats: number; want: "both" | "one-not-other" }
  | { kind: "series"; num: number; den: number; games: 3 | 5 }
  | { kind: "keep-or-reroll"; sides: number; rerolls: 1 | 2 };

export type QuickOddsQuestion = {
  spec: Spec;
  text: string;
  /** Fractions print as "5/36"; averages print as decimals. */
  format: "fraction" | "decimal";
  /** The exact answer as a reduced fraction. */
  num: number;
  den: number;
  exact: number;
  options: number[];
  /** What each option reads as on screen. */
  labels: string[];
  answerIndex: number;
  diagnoses: (MistakeKey | null)[];
  difficulty: number;
};

export const MISTAKE_LABEL: Record<MistakeKey, string> = {
  boundary: "Left out, or added, the total on the boundary",
  "equal-totals": "Treated every total as equally likely",
  "one-ordering": "Counted each pair of numbers once, not once per die",
  "added-chances": "Added the chances together",
  "all-not-any": "Worked out the chance that every try succeeds",
  "exactly-one": "Worked out exactly one success, not at least one",
  "with-replacement": "Treated the second card as if the first had been put back",
  "first-only": "Stopped after the first one",
  "ignored-condition": "Ignored what you were told",
  "named-die": "Read 'at least one die' as 'this particular die'",
  "ignored-evidence": "Ignored the flips you saw",
  "ignored-prior": "Ignored how many coins of each kind were in the bag",
  "independent-picks": "Treated the picks as independent",
  "single-game": "Gave the chance of winning one game",
  "straight-wins": "Only counted winning without a loss",
  "no-strategy": "Gave the plain average of one roll",
  "best-of-rolls": "Took the best of the rolls, but you keep the last one",
};

export const MISTAKE_FIX: Record<MistakeKey, string> = {
  boundary: "Read whether the words say 'more than' or 'at least'. Then list the totals that count before adding their ways.",
  "equal-totals":
    "Totals are not equally likely. Two dice make 7 in six ways and 12 in one. Count the ways out of 36, not the number of totals.",
  "one-ordering": "The dice are different dice: 3 then 4 and 4 then 3 are two outcomes. Only doubles count once.",
  "added-chances": "Adding double counts the cases where two things both happen. Use one minus the chance that none happens.",
  "all-not-any": "A product of the chances is 'all of them'. For 'at least one', multiply the misses and subtract from one.",
  "exactly-one": "'At least one' includes two, three and more. One minus the chance of none covers them all.",
  "with-replacement": "After one card is dealt there are 51 left, and one fewer of the kind you took. Change both numbers for the second card.",
  "first-only": "The question asks about more than one of them. Multiply in the chance for the next, given the first.",
  "ignored-condition": "Being told something removes outcomes. Cross those out first, then count only what is left.",
  "named-die":
    "'At least one die shows it' covers eleven outcomes, not six. List them: the first die, the second die, minus the double counted twice.",
  "ignored-evidence": "The flips change the answer. Count how often each kind of coin would give what you saw.",
  "ignored-prior":
    "Start from how many coins of each kind there are. A rare coin stays fairly unlikely even after evidence that favours it.",
  "independent-picks": "Once one person is picked there is one fewer seat and one fewer person. Multiply the changed fractions.",
  "single-game": "A series lets the stronger side lose a game and still win. Add up every way of reaching the wins needed.",
  "straight-wins": "The series can also be won after a loss. Add the sequences with one loss (and, in a best-of-five, two).",
  "no-strategy": "You get to choose. Keep any roll above the average of rolling again; that lifts the overall average.",
  "best-of-rolls": "If you roll again you must take the new number, even if it is worse. That is lower than the best of the rolls.",
};

/* ------------------------------------------------------------------ fractions */

type Fr = { n: number; d: number };
const gcd = (a: number, b: number): number => (b === 0 ? Math.abs(a) : gcd(b, a % b));
const fr = (n: number, d: number): Fr => {
  const g = gcd(n, d) || 1;
  return { n: n / g, d: d / g };
};
const valueOf = (f: Fr): number => f.n / f.d;
const fracLabel = (f: Fr): string => `${f.n}/${f.d}`;

/** Ways to make each total with two dice, and with three. */
const ways2 = (s: number): number => (s < 2 || s > 12 ? 0 : 6 - Math.abs(s - 7));
function ways3(s: number): number {
  let count = 0;
  for (let first = 1; first <= 6; first++) count += ways2(s - first);
  return count;
}

const GROUP_SIZE: Record<CardGroup, number> = { aces: 4, hearts: 13, red: 26, faces: 12 };
const GROUP_BOTH: Record<CardGroup, string> = {
  aces: "both are aces",
  hearts: "both are hearts",
  red: "both are red",
  faces: "both are face cards (jack, queen or king)",
};
const GROUP_ANY: Record<CardGroup, string> = {
  aces: "at least one is an ace",
  hearts: "at least one is a heart",
  red: "at least one is red",
  faces: "at least one is a face card (jack, queen or king)",
};

const WORDS = ["zero", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten"];
const times = (n: number): string => (n === 1 ? "once" : n === 2 ? "twice" : `${WORDS[n]} times`);

/** Average score from an n-sided die with a number of optional rerolls, by working backwards. */
export function rerollValue(sides: number, rerolls: number): Fr {
  // value = p/q, the average when `left` rerolls remain; start with none left.
  let value = fr(sides + 1, 2);
  for (let left = 1; left <= rerolls; left++) {
    // Keep r when r beats the value of going on; otherwise take that value.
    let total = fr(0, 1);
    for (let r = 1; r <= sides; r++) {
      const keep = r * value.d > value.n;
      const add = keep ? fr(r, 1) : value;
      total = fr(total.n * add.d + add.n * total.d, total.d * add.d);
    }
    value = fr(total.n, total.d * sides);
  }
  return value;
}

/** Average of the best of `rolls` rolls of an n-sided die. */
function bestOfRolls(sides: number, rolls: number): Fr {
  let n = 0;
  for (let k = 1; k <= sides; k++) n += k * (k ** rolls - (k - 1) ** rolls);
  return fr(n, sides ** rolls);
}

/* ------------------------------------------------------------------ the kinds */

type Wrong = { f: Fr; key: MistakeKey };
type Draft = { spec: Spec; text: string; format: "fraction" | "decimal"; exact: Fr; wrong: Wrong[] };

function diceTotal(rng: Rng, d: number): Draft {
  const dice: 2 | 3 = d >= 7 && rng() < 0.6 ? 3 : 2;
  const all = dice === 2 ? 36 : 216;
  const ways = dice === 2 ? ways2 : ways3;
  const lo = dice;
  const hi = 6 * dice;
  const cmp = dice === 3 ? pick(rng, ["at-least", "at-most"] as const) : pick(rng, ["at-least", "at-most", "exactly"] as const);
  const sum = (from: number, to: number) => {
    let c = 0;
    for (let s = from; s <= to; s++) c += ways(s);
    return c;
  };
  const opening = dice === 2 ? "Two dice are rolled." : "Three dice are rolled.";
  const totals = hi - lo + 1;

  if (cmp === "at-least") {
    const target = dice === 2 ? randInt(rng, 8, 11) : randInt(rng, 14, 17);
    return {
      spec: { kind: "dice-total", dice, cmp, target },
      text: `${opening} What is the chance the total is ${target} or more?`,
      format: "fraction",
      exact: fr(sum(target, hi), all),
      wrong: [
        { f: fr(sum(target + 1, hi), all), key: "boundary" },
        { f: fr(hi - target + 1, totals), key: "equal-totals" },
      ],
    };
  }
  if (cmp === "at-most") {
    const target = dice === 2 ? randInt(rng, 3, 6) : randInt(rng, 4, 7);
    return {
      spec: { kind: "dice-total", dice, cmp, target },
      text: `${opening} What is the chance the total is ${target} or less?`,
      format: "fraction",
      exact: fr(sum(lo, target), all),
      wrong: [
        { f: fr(sum(lo, target - 1), all), key: "boundary" },
        { f: fr(target - lo + 1, totals), key: "equal-totals" },
      ],
    };
  }
  const target = randInt(rng, 3, 11);
  return {
    spec: { kind: "dice-total", dice, cmp, target },
    text: `${opening} What is the chance the total is exactly ${target}?`,
    format: "fraction",
    exact: fr(ways(target), all),
    wrong: [
      { f: fr(1, totals), key: "equal-totals" },
      { f: fr(Math.ceil(ways(target) / 2), all), key: "one-ordering" },
    ],
  };
}

function atLeastOne(rng: Rng, d: number): Draft {
  const device = d <= 1 ? pick(rng, ["die", "coin"] as const) : pick(rng, ["die", "coin", "card"] as const);
  const trials = randInt(rng, 2, d <= 2 ? 3 : 4);
  const [a, b] = device === "die" ? [1, 6] : device === "coin" ? [1, 2] : [1, 4];
  const text =
    device === "die"
      ? `A die is rolled ${times(trials)}. What is the chance of at least one six?`
      : device === "coin"
        ? `A coin is flipped ${times(trials)}. What is the chance of at least one head?`
        : `A card is drawn from a full deck and put back, ${times(trials)}. What is the chance at least one of the cards is a heart?`;
  return {
    spec: { kind: "at-least-one", device, trials },
    text,
    format: "fraction",
    exact: fr(b ** trials - (b - a) ** trials, b ** trials),
    wrong: [
      { f: fr(trials * a, b), key: "added-chances" },
      { f: fr(a ** trials, b ** trials), key: "all-not-any" },
      { f: fr(trials * a * (b - a) ** (trials - 1), b ** trials), key: "exactly-one" },
    ],
  };
}

function twoCards(rng: Rng, d: number): Draft {
  const group = pick(rng, ["aces", "hearts", "red", "faces"] as const);
  const want = d >= 6 && rng() < 0.5 ? "at-least-one" : "both";
  const k = GROUP_SIZE[group];
  const opening = "Two cards are dealt from a full deck, without putting the first back.";
  if (want === "both") {
    return {
      spec: { kind: "two-cards", group, want },
      text: `${opening} What is the chance ${GROUP_BOTH[group]}?`,
      format: "fraction",
      exact: fr(k * (k - 1), 52 * 51),
      wrong: [
        { f: fr(k * k, 52 * 52), key: "with-replacement" },
        { f: fr(k, 52), key: "first-only" },
      ],
    };
  }
  const miss = 52 - k;
  return {
    spec: { kind: "two-cards", group, want },
    text: `${opening} What is the chance ${GROUP_ANY[group]}?`,
    format: "fraction",
    exact: fr(52 * 51 - miss * (miss - 1), 52 * 51),
    wrong: [
      { f: fr(2 * k, 52), key: "added-chances" },
      { f: fr(52 * 52 - miss * miss, 52 * 52), key: "with-replacement" },
    ],
  };
}

function givenThat(rng: Rng): Draft {
  if (rng() < 0.6) {
    const face = randInt(rng, 1, 6);
    const other = randInt(rng, 1, 6);
    const target = face + other;
    return {
      spec: { kind: "given-that", variant: "shows", face, target },
      text: `Two dice are rolled. You are told at least one of them shows a ${face}. What is the chance the total is ${target}?`,
      format: "fraction",
      exact: fr(other === face ? 1 : 2, 11),
      wrong: [
        { f: fr(ways2(target), 36), key: "ignored-condition" },
        { f: fr(1, 6), key: "named-die" },
      ],
    };
  }
  const atLeast = randInt(rng, 8, 10);
  let outcomes = 0;
  for (let s = atLeast; s <= 12; s++) outcomes += ways2(s);
  const doubles = 6 - Math.ceil(atLeast / 2) + 1;
  return {
    spec: { kind: "given-that", variant: "high-total", atLeast },
    text: `Two dice are rolled. You are told the total is ${atLeast} or more. What is the chance both dice show the same number?`,
    format: "fraction",
    exact: fr(doubles, outcomes),
    wrong: [{ f: fr(6, 36), key: "ignored-condition" }],
  };
}

function whichCoin(rng: Rng, d: number): Draft {
  const fair = randInt(rng, 1, d >= 7 ? 5 : 3);
  const twoHeaded = d >= 7 ? randInt(rng, 1, 2) : 1;
  const flips = randInt(rng, 1, 3);
  const power = 2 ** flips;
  const coins = (n: number, name: string) => `${WORDS[n]} ${name}${n === 1 ? "" : "s"}`;
  const saw = flips === 1 ? "It lands heads." : flips === 2 ? "It lands heads both times." : "It lands heads every time.";
  return {
    spec: { kind: "which-coin", fair, twoHeaded, flips },
    text: `A bag holds ${coins(fair, "fair coin")} and ${coins(twoHeaded, "coin")} with heads on both sides. You pick one at random and flip it ${times(flips)}. ${saw} What is the chance it has heads on both sides?`,
    format: "fraction",
    exact: fr(twoHeaded * power, twoHeaded * power + fair),
    wrong: [
      { f: fr(twoHeaded, fair + twoHeaded), key: "ignored-evidence" },
      { f: fr(power, power + 1), key: "ignored-prior" },
    ],
  };
}

function committee(rng: Rng, d: number): Draft {
  const people = randInt(rng, 5, d >= 7 ? 12 : 9);
  const seats = randInt(rng, 2, Math.min(5, people - 2));
  const want = d >= 6 && rng() < 0.5 ? "one-not-other" : "both";
  const opening = `${seats} people are picked at random from a group of ${people} that includes Ana and Ben.`;
  if (want === "both") {
    return {
      spec: { kind: "committee", people, seats, want },
      text: `${opening} What is the chance both of them are picked?`,
      format: "fraction",
      exact: fr(seats * (seats - 1), people * (people - 1)),
      wrong: [
        { f: fr(seats * seats, people * people), key: "independent-picks" },
        { f: fr(seats, people), key: "first-only" },
      ],
    };
  }
  return {
    spec: { kind: "committee", people, seats, want },
    text: `${opening} What is the chance Ana is picked and Ben is not?`,
    format: "fraction",
    exact: fr(seats * (people - seats), people * (people - 1)),
    wrong: [
      { f: fr(seats * (people - seats), people * people), key: "independent-picks" },
      { f: fr(seats, people), key: "first-only" },
    ],
  };
}

function series(rng: Rng, d: number): Draft {
  const [a, b] = pick(rng, [
    [3, 5],
    [2, 3],
    [3, 4],
    [7, 10],
    [4, 5],
  ] as const);
  const games: 3 | 5 = d >= 8 && rng() < 0.5 ? 5 : 3;
  const opening = `A team wins each game with chance ${a}/${b}, whatever happened before.`;
  if (games === 3) {
    return {
      spec: { kind: "series", num: a, den: b, games },
      text: `${opening} What is the chance it wins a best-of-three series?`,
      format: "fraction",
      exact: fr(a * a * (3 * b - 2 * a), b ** 3),
      wrong: [
        { f: fr(a, b), key: "single-game" },
        { f: fr(a * a, b * b), key: "straight-wins" },
      ],
    };
  }
  return {
    spec: { kind: "series", num: a, den: b, games },
    text: `${opening} What is the chance it wins a best-of-five series?`,
    format: "fraction",
    exact: fr(a ** 3 * (10 * b * b - 15 * a * b + 6 * a * a), b ** 5),
    wrong: [
      { f: fr(a, b), key: "single-game" },
      { f: fr(a ** 3, b ** 3), key: "straight-wins" },
    ],
  };
}

function keepOrReroll(rng: Rng, d: number): Draft {
  const sides = pick(rng, [4, 6, 8, 10, 12, 20] as const);
  const rerolls: 1 | 2 = d >= 8 && rng() < 0.5 ? 2 : 1;
  const again =
    rerolls === 1
      ? "You may keep the number, or roll once more and take the new number whatever it is."
      : "You may keep the number or roll again, up to two more times. Each time you roll again you give up the old number.";
  return {
    spec: { kind: "keep-or-reroll", sides, rerolls },
    text: `You roll a fair ${sides}-sided die, numbered 1 to ${sides}. ${again} Playing as well as possible, what is your average score?`,
    format: "decimal",
    exact: rerollValue(sides, rerolls),
    wrong: [
      { f: fr(sides + 1, 2), key: "no-strategy" },
      { f: bestOfRolls(sides, rerolls + 1), key: "best-of-rolls" },
    ],
  };
}

function kindsFor(d: number): readonly Kind[] {
  if (d <= 2) return ["dice-total", "at-least-one"];
  if (d <= 4) return ["dice-total", "at-least-one", "two-cards", "committee", "given-that"];
  if (d <= 6) return ["two-cards", "committee", "given-that", "which-coin", "series", "keep-or-reroll"];
  return ["dice-total", "two-cards", "committee", "given-that", "which-coin", "series", "keep-or-reroll"];
}

function draft(rng: Rng, kind: Kind, d: number): Draft {
  switch (kind) {
    case "dice-total":
      return diceTotal(rng, d);
    case "at-least-one":
      return atLeastOne(rng, d);
    case "two-cards":
      return twoCards(rng, d);
    case "given-that":
      return givenThat(rng);
    case "which-coin":
      return whichCoin(rng, d);
    case "committee":
      return committee(rng, d);
    case "series":
      return series(rng, d);
    case "keep-or-reroll":
      return keepOrReroll(rng, d);
  }
}

const MAX_ATTEMPTS = 300;

export function generate(seed: string, difficulty: number): QuickOddsQuestion {
  const d = clampDifficulty(difficulty);
  const rng = createRng(`quickodds:${seed}:${d}`);

  for (let attempt = 0; attempt < MAX_ATTEMPTS; attempt++) {
    const q = draft(rng, pick(rng, kindsFor(d)), d);
    const exact = valueOf(q.exact);
    if (!(exact > 0)) continue;
    if (q.format === "fraction" && !(exact < 1)) continue;

    // What each value reads as. Fractions are registered as they are made, so a
    // value always prints as the fraction it was built from.
    const printed = new Map<number, string>();
    const register = (f: Fr): number => {
      const v = valueOf(f);
      if (!printed.has(v)) printed.set(v, fracLabel(f));
      return v;
    };
    const label = (v: number): string => (q.format === "decimal" ? v.toFixed(2) : printed.get(v) ?? v.toFixed(4));
    register(q.exact);

    const wrong: Candidate<MistakeKey>[] = [];
    for (const w of q.wrong) {
      const v = valueOf(w.f);
      if (!(v > 0)) continue;
      if (q.format === "fraction" && !(v < 1)) continue;
      wrong.push({ value: register(w.f), key: w.key });
    }

    // Near misses. For a fraction: halve it, third it, double it, or do the same
    // to its complement, which is how a factor-of-two slip looks in a real answer.
    const near = (k: number, dir: -1 | 1): number => {
      if (q.format === "decimal") return exact + dir * 0.25 * k;
      const { n, d: den } = q.exact;
      const scale = k + 1;
      let f: Fr;
      if (dir < 0) f = exact <= 0.5 ? fr(n, den * scale) : fr(den - (den - n) * scale, den);
      else f = exact < 0.5 ? fr(n * scale, den) : fr(den * scale - (den - n), den * scale);
      const v = valueOf(f);
      if (!(v > 0 && v < 1)) return NaN;
      return register(f);
    };

    const built = buildOptions<MistakeKey>(rng, exact, wrong, label, near);
    if (!built) continue;

    return {
      spec: q.spec,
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

  throw new Error(`quickodds: no valid question for seed ${seed} at difficulty ${d}`);
}

export function difficultyForIndex(index: number): number {
  return clampDifficulty(1 + index);
}

export function questionAt(runSeed: string, index: number): QuickOddsQuestion {
  return generate(`${runSeed}#${index}`, difficultyForIndex(index));
}

export function validate(question: QuickOddsQuestion, chosen: number): boolean {
  return chosen === question.answerIndex;
}

export const ROUND_MS = 180_000;
export const WRONG_PENALTY_MS = 5_000;
export const GUESS_FLOOR_MS = 1_500;

export function score(question: QuickOddsQuestion, msElapsed: number, streak: number): number {
  const base = 100;
  const speed = msElapsed < GUESS_FLOOR_MS ? 0 : Math.max(0, Math.min(1, (60_000 - msElapsed) / 45_000));
  const multiplier = Math.min(2, 1 + streak * 0.05);
  const difficultyBonus = 1 + (question.difficulty - 1) * 0.05;
  return Math.round((base + speed * 100) * multiplier * difficultyBonus);
}
