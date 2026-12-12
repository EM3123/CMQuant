// The challenge board a link carries.
//
// A friends leaderboard with no server: the board is in the URL. Whoever
// finishes a challenge adds their own line and passes the link on, so the
// group chat is the database. It needs no account, which is the point - the
// accounts-backed boards wait on verified scores (docs/next-brief.md), and
// this works today.
//
// The price is honesty about what it is. Every number here was reported by
// somebody's browser and travels in a link anyone can edit, so the UI calls
// it a friends board and never a ranking. Nothing here is saved anywhere.
//
// Pure, no DOM: the share page, the image route and the property test all
// import it.

import { GAME_IDS, isGameId, type GameId } from "@/lib/accounts/games";

export type BoardEntry = { name: string; score: number };

/** Query parameters a challenge or share link can carry. */
export const PARAM = {
  seed: "seed",
  /** The sharer's score: the number to beat. */
  score: "s",
  /** The board: every score this link has collected. */
  board: "b",
  /** Share page only: which game, as a stable id. */
  game: "g",
  /** Share page only: the sharer's handle. */
  name: "n",
} as const;

export const MAX_BOARD = 12;
export const MAX_SCORE = 10_000_000;
export const MAX_SEED = 64;

/** A handle: letters, digits and underscores, 1 to 12 long. Nothing that
 *  needs escaping in a URL, and short enough to fit a phone-width row. */
export const HANDLE_PATTERN = /^[A-Za-z0-9_]{1,12}$/;

export function cleanHandle(raw: unknown): string | null {
  if (typeof raw !== "string") return null;
  const trimmed = raw.trim();
  return HANDLE_PATTERN.test(trimmed) ? trimmed : null;
}

export function cleanScore(raw: unknown): number | null {
  const n = typeof raw === "string" && raw.trim() !== "" ? Number(raw) : raw;
  return typeof n === "number" && Number.isInteger(n) && n >= 0 && n <= MAX_SCORE ? n : null;
}

export function cleanSeed(raw: unknown): string | null {
  return typeof raw === "string" && raw.length >= 1 && raw.length <= MAX_SEED ? raw : null;
}

/**
 * Best score per handle (case-insensitive), highest first, ties by name so
 * the order never depends on who merged what first. Capped: a link is a
 * group chat, not a ladder, and URLs have length limits.
 */
export function normalise(entries: readonly BoardEntry[]): BoardEntry[] {
  const best = new Map<string, BoardEntry>();
  for (const e of entries) {
    const name = cleanHandle(e.name);
    const score = cleanScore(e.score);
    if (name === null || score === null) continue;
    const key = name.toLowerCase();
    const held = best.get(key);
    // On an equal score the spelling is chosen by comparison, not by arrival:
    // "Sam" and "sam" are one player, and which casing survives must not
    // depend on which board was merged first.
    if (!held || score > held.score || (score === held.score && name < held.name)) {
      best.set(key, { name, score });
    }
  }
  return [...best.values()]
    .sort((a, b) => b.score - a.score || a.name.toLowerCase().localeCompare(b.name.toLowerCase()))
    .slice(0, MAX_BOARD);
}

export function mergeBoards(...boards: readonly (readonly BoardEntry[])[]): BoardEntry[] {
  return normalise(boards.flat());
}

/**
 * `sam-1240.alex-1310`. Handles cannot contain `-` or `.`, and both are
 * unreserved in a URL, so the board needs no percent-encoding and survives
 * being pasted through a chat app.
 */
export function encodeBoard(entries: readonly BoardEntry[]): string {
  return normalise(entries)
    .map((e) => `${e.name}-${e.score}`)
    .join(".");
}

/** Anything malformed is dropped, never thrown on: this reads a URL. */
export function decodeBoard(raw: string | null | undefined): BoardEntry[] {
  if (!raw || raw.length > 600) return [];
  const entries: BoardEntry[] = [];
  for (const part of raw.split(".")) {
    const cut = part.lastIndexOf("-");
    if (cut < 1) continue;
    const name = cleanHandle(part.slice(0, cut));
    const score = cleanScore(part.slice(cut + 1));
    if (name !== null && score !== null) entries.push({ name, score });
  }
  return normalise(entries);
}

/** Where a game is played, from its stable id. */
export function gamePath(id: GameId): string {
  return `/g/${id}`;
}

const NAMES = Object.fromEntries(
  Object.entries(GAME_IDS).map(([name, id]) => [id, name]),
) as Record<GameId, string>;

export function gameName(id: GameId): string {
  return NAMES[id];
}

export function gameIdFromPath(path: string): GameId | null {
  if (path === "/") return GAME_IDS.Equalize;
  const id = path.replace(/^\/g\//, "");
  return isGameId(id) ? id : null;
}

/**
 * The link that opens the game on these questions. `path` is the route the
 * game is being played on (Equalize lives at "/" as well as its own route).
 */
export function challengeHref(
  path: string,
  seed: string,
  opts: { score?: number | null; board?: readonly BoardEntry[] } = {},
): string {
  const q = new URLSearchParams({ [PARAM.seed]: seed });
  if (opts.score != null && opts.score > 0) q.set(PARAM.score, String(opts.score));
  const board = opts.board?.length ? encodeBoard(opts.board) : "";
  if (board) q.set(PARAM.board, board);
  return `${path}?${q.toString()}`;
}

export type Share = {
  game: GameId;
  seed: string;
  score: number;
  name: string | null;
  board: BoardEntry[];
};

/**
 * The link that shows the score first: a page with the result as a card (and
 * as the preview image a chat app unfurls), and a button through to the
 * challenge itself.
 */
export function shareHref(share: {
  game: GameId;
  seed: string;
  score: number;
  name?: string | null;
  board?: readonly BoardEntry[];
}): string {
  const q = new URLSearchParams({
    [PARAM.game]: share.game,
    [PARAM.seed]: share.seed,
    [PARAM.score]: String(share.score),
  });
  const name = cleanHandle(share.name);
  if (name) q.set(PARAM.name, name);
  const board = share.board?.length ? encodeBoard(share.board) : "";
  if (board) q.set(PARAM.board, board);
  return `/share?${q.toString()}`;
}

/** Read a share link's query. Null unless game, seed and score are all valid. */
export function parseShare(
  get: (key: string) => string | null | undefined,
): Share | null {
  const game = get(PARAM.game);
  const seed = cleanSeed(get(PARAM.seed));
  const score = cleanScore(get(PARAM.score) ?? null);
  if (!isGameId(game) || seed === null || score === null) return null;
  const name = cleanHandle(get(PARAM.name));
  const board = decodeBoard(get(PARAM.board));
  // The sharer belongs on their own board whether or not the link said so.
  return {
    game,
    seed,
    score,
    name,
    board: name ? mergeBoards(board, [{ name, score }]) : board,
  };
}

/** One line for a message or a native share sheet. No URL: callers add it. */
export function shareText(share: { game: GameId; score: number; name?: string | null }): string {
  const who = cleanHandle(share.name);
  const points = share.score.toLocaleString("en-US");
  return who
    ? `${who} scored ${points} on ${gameName(share.game)}. Same questions, same order - beat it.`
    : `${points} on ${gameName(share.game)}. Same questions, same order - beat it.`;
}
