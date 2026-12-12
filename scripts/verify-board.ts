/**
 * Property test for the challenge board a link carries.
 *
 * The board lives in a URL that anybody can edit and every chat app can
 * mangle, so the two things that must hold are: whatever we write we can read
 * back exactly, and whatever we read never throws or lets junk through. Both
 * are checked on thousands of seeded random boards rather than a few
 * hand-picked ones, because the bugs here live in odd corners (a handle that
 * differs only by case, a score of 0, a name made of the separator).
 */

import { existsSync } from "node:fs";
import { join } from "node:path";
import { GAME_IDS, type GameId } from "../lib/accounts/games";
import { createRng, type Rng } from "../lib/rng";
import {
  HANDLE_PATTERN,
  MAX_BOARD,
  MAX_SCORE,
  PARAM,
  challengeHref,
  decodeBoard,
  encodeBoard,
  gameIdFromPath,
  gameName,
  gamePath,
  mergeBoards,
  normalise,
  parseShare,
  shareHref,
  type BoardEntry,
} from "../lib/board";

const failures: string[] = [];
function fail(msg: string): void {
  if (failures.length < 200) failures.push(msg);
}

const NAME_CHARS = "abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789_";
const NASTY_CHARS = "-. %&=?#/\\+:;,'\"<>()[]{}~!@$^*|é中\u{1F409}\n\t";

function int(rng: Rng, lo: number, hi: number): number {
  return lo + Math.floor(rng() * (hi - lo + 1));
}
function chars(rng: Rng, alphabet: string, len: number): string {
  const a = Array.from(alphabet);
  let s = "";
  for (let i = 0; i < len; i++) s += a[Math.floor(rng() * a.length)];
  return s;
}
// A small alphabet makes case-insensitive collisions common, which is the
// corner worth hitting.
function name(rng: Rng): string {
  return rng() < 0.5 ? chars(rng, "aAbB", int(rng, 1, 2)) : chars(rng, NAME_CHARS, int(rng, 1, 12));
}
function score(rng: Rng): number {
  const r = rng();
  if (r < 0.1) return 0;
  if (r < 0.2) return int(rng, 0, 5); // ties
  if (r < 0.25) return MAX_SCORE;
  return int(rng, 0, 100_000);
}
function entries(rng: Rng, max = 30): BoardEntry[] {
  const out: BoardEntry[] = [];
  const n = int(rng, 0, max);
  for (let i = 0; i < n; i++) out.push({ name: name(rng), score: score(rng) });
  return out;
}
function same(a: readonly BoardEntry[], b: readonly BoardEntry[]): boolean {
  return JSON.stringify(a) === JSON.stringify(b);
}
const show = (b: readonly BoardEntry[]) => JSON.stringify(b);

const ROUNDS = 4000;
let boards = 0;
let garbage = 0;

for (let i = 0; i < ROUNDS; i++) {
  const rng = createRng(`board-${i}`);
  const raw = entries(rng);
  const n = normalise(raw);
  boards++;

  // normalise: idempotent, bounded, sorted, unique, keeps the best.
  if (!same(normalise(n), n)) fail(`#${i} normalise not idempotent: ${show(raw)}`);
  if (n.length > MAX_BOARD) fail(`#${i} normalise exceeded MAX_BOARD (${n.length})`);
  const seen = new Set<string>();
  for (let k = 0; k < n.length; k++) {
    const e = n[k];
    if (!HANDLE_PATTERN.test(e.name)) fail(`#${i} bad handle ${e.name}`);
    if (!Number.isInteger(e.score) || e.score < 0 || e.score > MAX_SCORE) fail(`#${i} bad score ${e.score}`);
    const key = e.name.toLowerCase();
    if (seen.has(key)) fail(`#${i} duplicate handle ${key}`);
    seen.add(key);
    if (k > 0) {
      const p = n[k - 1];
      const ok =
        p.score > e.score ||
        (p.score === e.score && p.name.toLowerCase().localeCompare(e.name.toLowerCase()) <= 0);
      if (!ok) fail(`#${i} unsorted: ${show(n)}`);
    }
  }
  // Best score per handle, checked against a brute-force pass. Only handles
  // that made the cut are compared: the cap may drop low ones.
  const best = new Map<string, number>();
  for (const e of raw) best.set(e.name.toLowerCase(), Math.max(best.get(e.name.toLowerCase()) ?? -1, e.score));
  for (const e of n) {
    if (best.get(e.name.toLowerCase()) !== e.score) fail(`#${i} ${e.name} did not keep best score`);
  }
  // Anything dropped by the cap must not outrank what was kept.
  if (n.length === MAX_BOARD) {
    const floor = n[n.length - 1].score;
    for (const [k, s] of best) if (!seen.has(k) && s > floor) fail(`#${i} cap dropped ${k}=${s} above floor ${floor}`);
  }

  // Round trip.
  const enc = encodeBoard(n);
  if (!same(decodeBoard(enc), n)) fail(`#${i} round trip: ${show(n)} -> ${enc} -> ${show(decodeBoard(enc))}`);
  if (enc.length > 600) fail(`#${i} encoded board is ${enc.length} chars, decoder limit is 600`);

  // URL-safe: URLSearchParams must leave it alone.
  const q = new URLSearchParams({ b: enc }).toString();
  if (q !== `b=${enc}`) fail(`#${i} encoded board is escaped in a URL: ${enc} -> ${q}`);

  // merge: commutative, associative, idempotent.
  const a = entries(rng, 15);
  const b = entries(rng, 15);
  const c = entries(rng, 15);
  if (!same(mergeBoards(a, b), mergeBoards(b, a))) fail(`#${i} merge not commutative: a=${show(a)} b=${show(b)} -> ${show(mergeBoards(a, b))} vs ${show(mergeBoards(b, a))}`);
  if (!same(mergeBoards(mergeBoards(a, b), c), mergeBoards(a, mergeBoards(b, c)))) {
    fail(`#${i} merge not associative: a=${show(a)} b=${show(b)} c=${show(c)}`);
  }
  if (!same(mergeBoards(n, n), n)) fail(`#${i} merge not idempotent`);

  // Links.
  const ids = Object.values(GAME_IDS) as GameId[];
  const game = ids[int(rng, 0, ids.length - 1)];
  const seed = rng() < 0.5 ? `${chars(rng, "abcdef", 5)}-${chars(rng, "0123456789", 4)}` : chars(rng, NAME_CHARS + NASTY_CHARS, int(rng, 1, 30));
  const my = int(rng, 1, 5000);
  const me = name(rng);

  const ch = new URL(challengeHref(gamePath(game), seed, { score: my, board: n }), "http://x");
  if (ch.searchParams.get(PARAM.seed) !== seed) fail(`#${i} challenge seed lost: ${JSON.stringify(seed)}`);
  if (ch.searchParams.get(PARAM.score) !== String(my)) fail(`#${i} challenge score lost`);
  const chBoard = ch.searchParams.get(PARAM.board);
  if (!same(decodeBoard(chBoard), n)) fail(`#${i} challenge board changed`);
  if (n.length === 0 && chBoard !== null) fail(`#${i} empty board still wrote a b param`);

  const sh = new URL(shareHref({ game, seed, score: my, name: me, board: n }), "http://x");
  const parsed = parseShare((k) => sh.searchParams.get(k));
  if (!parsed) {
    fail(`#${i} share link did not parse back: ${sh.href}`);
  } else {
    if (parsed.game !== game || parsed.seed !== seed || parsed.score !== my) fail(`#${i} share lost game/seed/score`);
    if (parsed.name !== me) fail(`#${i} share lost the name`);
    const mine = parsed.board.find((e) => e.name.toLowerCase() === me.toLowerCase());
    const prior = n.find((e) => e.name.toLowerCase() === me.toLowerCase());
    // The sharer is on the board unless the cap pushed them off below a full board.
    const expected = mergeBoards(n, [{ name: me, score: my }]);
    if (!same(parsed.board, expected)) fail(`#${i} share board differs from board + sharer`);
    if (!mine && expected.some((e) => e.name.toLowerCase() === me.toLowerCase())) fail(`#${i} sharer missing`);
    if (mine && mine.score < my && !prior) fail(`#${i} sharer score lowered`);
  }
}

/* -------------------------------------------------------------------------- */
/* decodeBoard on garbage                                                     */
/* -------------------------------------------------------------------------- */

const fixed: (string | null | undefined)[] = [
  null, undefined, "", ".", "..", "-", "-5", "sam-", "sam", "sam-1.5", "sam--5", "sam--1", "sam-1e3",
  "sam-0x10", "sam- 5", "sam-99999999999999999999", "sam-10000001", "sam-10000000", "-.-.-", "a-1.a-2.a-3",
  "A-1.a-2", "sam-1240.alex-1310", "s%20m-5", "sa-m-5", "sam-1-2", "x".repeat(601), `${"a-1.".repeat(300)}`,
  "sam-Infinity", "sam-NaN", "sam-+5", "sam-05", "\u0000-5",
];
const decodeInputs: string[] = [];
for (const f of fixed) {
  garbage++;
  try {
    const out = decodeBoard(f);
    check(out, `fixed ${JSON.stringify(f)?.slice(0, 40)}`);
  } catch (e) {
    fail(`decodeBoard threw on ${JSON.stringify(f)?.slice(0, 40)}: ${e}`);
  }
}
for (let i = 0; i < 4000; i++) {
  const rng = createRng(`garbage-${i}`);
  const len = rng() < 0.05 ? int(rng, 500, 3000) : int(rng, 0, 80);
  const alphabet = rng() < 0.5 ? NAME_CHARS + "-.-.-." : NAME_CHARS + NASTY_CHARS + "0123456789";
  const s = chars(rng, alphabet, len);
  decodeInputs.push(s);
  garbage++;
  try {
    check(decodeBoard(s), `random ${i}`);
  } catch (e) {
    fail(`decodeBoard threw on random ${i}: ${e}`);
  }
}

function check(out: BoardEntry[], label: string): void {
  if (!Array.isArray(out)) return fail(`${label}: not an array`);
  if (out.length > MAX_BOARD) fail(`${label}: ${out.length} entries`);
  for (const e of out) {
    if (!HANDLE_PATTERN.test(e.name) || !Number.isInteger(e.score) || e.score < 0 || e.score > MAX_SCORE) {
      fail(`${label}: invalid entry ${JSON.stringify(e)}`);
    }
  }
  if (!same(normalise(out), out)) fail(`${label}: decode result is not normalised`);
}

/* -------------------------------------------------------------------------- */
/* Every game has a name, a path and a route                                  */
/* -------------------------------------------------------------------------- */

for (const id of Object.values(GAME_IDS) as GameId[]) {
  if (!gameName(id)) fail(`${id} has no gameName`);
  if (GAME_IDS[gameName(id) as keyof typeof GAME_IDS] !== id) fail(`${id} gameName does not map back`);
  const path = gamePath(id);
  if (!existsSync(join(process.cwd(), "app", path.slice(1), "page.tsx"))) {
    fail(`${id}: ${path} has no page.tsx under app/g/`);
  }
  if (gameIdFromPath(path) !== id) fail(`${id}: gameIdFromPath(${path}) does not return it`);
}
if (gameIdFromPath("/") !== GAME_IDS.Equalize) fail("/ is not Equalize");
if (gameIdFromPath("/g/nope") !== null) fail("unknown path returned a game");

/* -------------------------------------------------------------------------- */

console.log(`random boards   ${boards}`);
console.log(`garbage inputs  ${garbage}`);
console.log(`games checked   ${Object.keys(GAME_IDS).length}`);
console.log(`failures        ${failures.length}`);

if (failures.length) {
  console.log("\nfirst failures");
  for (const f of failures.slice(0, 12)) console.log(`  ${f.slice(0, 300)}`);
  process.exit(1);
}
