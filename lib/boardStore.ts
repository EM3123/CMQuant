"use client";

import { useEffect, useMemo, useSyncExternalStore } from "react";
import {
  PARAM,
  cleanHandle,
  decodeBoard,
  encodeBoard,
  mergeBoards,
  type BoardEntry,
} from "@/lib/board";
import { isGameId, type GameId } from "@/lib/accounts/games";

/**
 * The player's handle and the boards they have seen, both in localStorage.
 *
 * Same shape as browserState.ts: neither exists on the server, so neither is
 * read during render. They are external stores that React subscribes to, with
 * snapshots that keep their reference until the content really changes.
 */

const HANDLE_KEY = "cmquant:handle";
const BOARD_PREFIX = "cmquant:board:";
const INDEX_KEY = "cmquant:board-index";
/** Names this player used before. A link shared under an old name still
 *  carries it, and opening one must not bring the old name back as a second
 *  player. Only a few are kept: this is a rename, not a history. */
const FORMER_KEY = "cmquant:handle-former";
const MAX_FORMER = 6;
/** Remembered boards. Each is a few hundred bytes, but they pile up one per
 *  challenge the player ever opens, so the oldest are let go. */
const MAX_REMEMBERED = 40;

const EMPTY: BoardEntry[] = [];

// The last board handed to React for each (challenge, score), kept outside the
// hook so the snapshot can be reused across renders.
const handed = new Map<string, { text: string; value: BoardEntry[] }>();

// One listener set for both stores: a new handle changes every board's merged
// result, so they cannot be told apart anyway.
const listeners = new Set<() => void>();

function subscribe(onChange: () => void): () => void {
  listeners.add(onChange);
  // Another tab changing the handle or a board should show up here too.
  const onStorage = (e: StorageEvent) => {
    if (e.key === null || e.key === HANDLE_KEY || e.key.startsWith(BOARD_PREFIX)) {
      handleCache = undefined;
      onChange();
    }
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(onChange);
    window.removeEventListener("storage", onStorage);
  };
}

function notify(): void {
  for (const listener of listeners) listener();
}

function readStorage(key: string): string | null {
  try {
    return window.localStorage.getItem(key);
  } catch {
    // Private mode or storage disabled: behave as if nothing was saved.
    return null;
  }
}

function writeStorage(key: string, value: string): void {
  try {
    window.localStorage.setItem(key, value);
  } catch {
    // Quota or private mode. The board still shows for this session.
  }
}

/* -------------------------------------------------------------------------- */
/* Handle                                                                     */
/* -------------------------------------------------------------------------- */

// undefined = not read yet, so a stored "no handle" is not re-read every call.
let handleCache: string | null | undefined;

function readHandle(): string | null {
  if (handleCache === undefined) handleCache = cleanHandle(readStorage(HANDLE_KEY));
  return handleCache;
}

function writeHandle(raw: string): boolean {
  const handle = cleanHandle(raw);
  if (handle === null) return false;
  // A rename is the same player, so their lines move to the new name.
  // Without this the old name stays on every remembered board, the new one
  // is added beside it, and each link this player shares lists them twice.
  const previous = readHandle();
  if (previous !== null && previous.toLowerCase() !== handle.toLowerCase()) {
    renameOnBoards(previous, handle);
    // Going back to an old name takes it off the list, or the player would
    // be hidden from their own boards.
    const former = [...readFormer(), previous.toLowerCase()].filter(
      (name, i, all) => name !== handle.toLowerCase() && all.indexOf(name) === i,
    );
    writeStorage(FORMER_KEY, JSON.stringify(former.slice(-MAX_FORMER)));
  }
  handleCache = handle;
  writeStorage(HANDLE_KEY, handle);
  notify();
  return true;
}

export function useHandle(): [string | null, (raw: string) => boolean] {
  const handle = useSyncExternalStore(subscribe, readHandle, () => null);
  return [handle, writeHandle];
}

/* -------------------------------------------------------------------------- */
/* Board for one challenge                                                    */
/* -------------------------------------------------------------------------- */

function readIndex(): string[] {
  try {
    const parsed: unknown = JSON.parse(readStorage(INDEX_KEY) ?? "[]");
    return Array.isArray(parsed) ? parsed.filter((k): k is string => typeof k === "string") : [];
  } catch {
    return [];
  }
}

// Newest last. Removing the front keeps the boards people are still passing
// around and drops the ones from last month.
function remember(key: string, encoded: string): void {
  writeStorage(key, encoded);
  const index = readIndex().filter((k) => k !== key);
  index.push(key);
  while (index.length > MAX_REMEMBERED) {
    const oldest = index.shift();
    if (oldest === undefined) break;
    try {
      window.localStorage.removeItem(oldest);
    } catch {
      // Same as above: nothing to do.
    }
  }
  writeStorage(INDEX_KEY, JSON.stringify(index));
}

function readFormer(): string[] {
  try {
    const parsed: unknown = JSON.parse(readStorage(FORMER_KEY) ?? "[]");
    return Array.isArray(parsed) ? parsed.filter((n): n is string => typeof n === "string") : [];
  } catch {
    return [];
  }
}

/** Lines under one of this player's old names, moved to the current name. */
function underCurrentName(entries: BoardEntry[], handle: string | null): BoardEntry[] {
  if (handle === null) return entries;
  const former = readFormer();
  if (former.length === 0) return entries;
  return entries.map((e) => (former.includes(e.name.toLowerCase()) ? { ...e, name: handle } : e));
}

/** Move one player's lines to their new name on every remembered board. */
function renameOnBoards(from: string, to: string): void {
  const old = from.toLowerCase();
  for (const key of readIndex()) {
    const entries = decodeBoard(readStorage(key));
    if (!entries.some((e) => e.name.toLowerCase() === old)) continue;
    // mergeBoards settles the case where the new name is already there.
    const moved = entries.map((e) => (e.name.toLowerCase() === old ? { ...e, name: to } : e));
    writeStorage(key, encodeBoard(mergeBoards(moved)));
  }
}

export function useChallengeBoard(
  gameId: GameId | null,
  seed: string,
  myScore: number | null,
): BoardEntry[] {
  const api = useMemo(() => {
    const key = gameId === null ? null : `${BOARD_PREFIX}${gameId}:${seed}`;
    const cacheKey = `${key}|${myScore}`;

    function merged(): BoardEntry[] {
      if (key === null) return EMPTY;
      // The board in the link belongs to the seed in the link. A link with a
      // board and no seed starts a run on a fresh random seed, and filing
      // those scores under it would compare runs on different questions.
      const params = new URLSearchParams(window.location.search);
      const handle = readHandle();
      const fromLink = underCurrentName(
        params.get(PARAM.seed) === seed ? decodeBoard(params.get(PARAM.board)) : EMPTY,
        handle,
      );
      const fromStore = decodeBoard(readStorage(key));
      const mine: BoardEntry[] =
        handle !== null && myScore !== null ? [{ name: handle, score: myScore }] : [];
      return mergeBoards(fromLink, fromStore, mine);
    }

    function getSnapshot(): BoardEntry[] {
      const value = merged();
      const text = encodeBoard(value);
      // getSnapshot has to return the same reference until the board really
      // changes, so a fresh merge is compared by content with the last one.
      const last = handed.get(cacheKey);
      if (last !== undefined && last.text === text) return last.value;
      handed.set(cacheKey, { text, value });
      return value;
    }

    // Writes only to localStorage and never notifies: the content a reader
    // sees is already the merged board, so nothing it renders can change.
    function persist(): void {
      if (key === null) return;
      const encoded = encodeBoard(merged());
      if (encoded === "" || encoded === readStorage(key)) return;
      remember(key, encoded);
    }

    return { getSnapshot, persist };
  }, [gameId, seed, myScore]);

  const board = useSyncExternalStore(subscribe, api.getSnapshot, () => EMPTY);

  // After commit, not during render. `board` is a dependency so a new handle
  // or a score arriving later is saved too.
  useEffect(() => {
    api.persist();
  }, [api, board]);

  return board;
}

/* -------------------------------------------------------------------------- */
/* Every board this browser remembers                                         */
/* -------------------------------------------------------------------------- */

export type RememberedBoard = { gameId: GameId; seed: string; entries: BoardEntry[] };

const NO_BOARDS: RememberedBoard[] = [];
let rememberedCache: { text: string; value: RememberedBoard[] } | undefined;

function readRemembered(): RememberedBoard[] {
  // Newest first: the index is written oldest first.
  const keys = readIndex().reverse();
  const raws = keys.map((key) => readStorage(key) ?? "");
  // Same rule as above: one reference until the stored text really changes.
  const text = keys.map((key, i) => `${key}=${raws[i]}`).join("|");
  if (rememberedCache !== undefined && rememberedCache.text === text) return rememberedCache.value;

  const value: RememberedBoard[] = [];
  keys.forEach((key, i) => {
    if (!key.startsWith(BOARD_PREFIX)) return;
    const rest = key.slice(BOARD_PREFIX.length);
    // Game ids never hold a colon, so the first one ends the id.
    const cut = rest.indexOf(":");
    if (cut < 1) return;
    const gameId = rest.slice(0, cut);
    const seed = rest.slice(cut + 1);
    const entries = decodeBoard(raws[i]);
    if (!isGameId(gameId) || seed === "" || entries.length === 0) return;
    value.push({ gameId, seed, entries });
  });
  rememberedCache = { text, value };
  return value;
}

/** The boards this browser has seen, newest first. Empty on the server. */
export function useRememberedBoards(): RememberedBoard[] {
  return useSyncExternalStore(subscribe, readRemembered, () => NO_BOARDS);
}
