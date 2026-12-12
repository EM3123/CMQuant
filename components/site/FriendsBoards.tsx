"use client";

import Link from "next/link";
import { useId, useState, type FormEvent } from "react";
import { challengeHref, gameName, gamePath } from "@/lib/board";
import { useHandle, useRememberedBoards, type RememberedBoard } from "@/lib/boardStore";

const BUTTON =
  "inline-flex min-h-11 items-center justify-center rounded-control border border-hairline px-5 py-3 text-xs uppercase tracking-[0.18em] text-secondary transition-colors hover:border-accent-ink hover:text-accent-ink";

const SHOWN_ROWS = 5;

/** 1 -> "1st", 12 -> "12th", 22 -> "22nd". */
function ordinal(n: number): string {
  const lastTwo = n % 100;
  if (lastTwo >= 11 && lastTwo <= 13) return `${n}th`;
  const suffix = { 1: "st", 2: "nd", 3: "rd" }[n % 10] ?? "th";
  return `${n}${suffix}`;
}

/**
 * Every friends board this browser remembers, with the player's place on each
 * and a way back into the same questions. Still on purpose: it is a page you
 * read between games, so nothing here moves.
 */
export function FriendsBoards() {
  const boards = useRememberedBoards();
  const [handle, setHandle] = useHandle();
  const [changing, setChanging] = useState(false);

  const showForm = handle === null || changing;

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-2">
        {handle !== null && (
          <p className="flex flex-wrap items-center gap-x-4 text-sm text-primary">
            <span>
              Playing as <span className="text-rare">{handle}</span>
            </span>
            {!changing && (
              <button
                type="button"
                onClick={() => setChanging(true)}
                className="min-h-11 text-xs text-secondary underline underline-offset-4"
              >
                Change name
              </button>
            )}
          </p>
        )}
        {showForm && (
          <NameForm
            first={handle === null}
            onSave={(raw) => {
              const ok = setHandle(raw);
              if (ok) setChanging(false);
              return ok;
            }}
            onCancel={handle === null ? undefined : () => setChanging(false)}
          />
        )}
      </div>

      {boards.length === 0 ? (
        <section className="rounded-panel border border-hairline px-6 py-5">
          <p className="text-sm text-primary">
            A board appears here after you finish a game and send its challenge link to a friend.
          </p>
          <p className="mt-2 text-sm text-secondary">
            It also appears when you open a challenge link a friend sent you.
          </p>
          <Link href="/comp" className={`${BUTTON} mt-4`}>
            Pick a game
          </Link>
        </section>
      ) : (
        <ul className="flex flex-col gap-4">
          {boards.map((board) => (
            <li key={`${board.gameId}:${board.seed}`}>
              <BoardPanel board={board} handle={handle} />
            </li>
          ))}
        </ul>
      )}

      <p className="text-xs text-muted">
        Boards live in this browser and in the links you share. Scores are reported by each
        player&apos;s browser and are not verified.
      </p>
    </div>
  );
}

function BoardPanel({ board, handle }: { board: RememberedBoard; handle: string | null }) {
  const { gameId, seed, entries } = board;
  const mine = handle?.toLowerCase() ?? null;
  const place = mine === null ? -1 : entries.findIndex((e) => e.name.toLowerCase() === mine);
  const shown = entries.slice(0, SHOWN_ROWS);
  const hidden = entries.length - shown.length;
  // Entries arrive best first, so the score to beat is the first one that is
  // not the player's own: nobody needs a challenge to match themselves.
  const top = entries.find((e) => e.name.toLowerCase() !== mine)?.score ?? null;

  return (
    <section
      aria-label={`${gameName(gameId)} board`}
      className="rounded-panel border border-hairline px-6 py-5"
    >
      <h2 className="text-[10px] uppercase tracking-[0.18em] text-secondary">{gameName(gameId)}</h2>
      <p className={`mt-2 text-sm ${place >= 0 ? "text-rare" : "text-secondary"}`}>
        {place >= 0
          ? `You are ${ordinal(place + 1)} of ${entries.length}`
          : "You have not played this one"}
      </p>

      <ol className="mt-3 flex flex-col">
        {shown.map((entry, i) => (
          <li
            key={entry.name.toLowerCase()}
            className={`flex items-baseline gap-3 py-1.5 text-sm ${
              entry.name.toLowerCase() === mine ? "text-rare" : "text-primary"
            }`}
          >
            <span className="tabular w-5 text-right text-secondary">{i + 1}</span>
            <span className="min-w-0 flex-1 truncate">{entry.name}</span>
            <span className="tabular">{entry.score.toLocaleString()}</span>
          </li>
        ))}
      </ol>
      {hidden > 0 && <p className="mt-1 text-xs text-muted">and {hidden} more</p>}

      <Link
        href={challengeHref(gamePath(gameId), seed, { score: top, board: entries })}
        className={`${BUTTON} mt-4`}
      >
        Play these questions
      </Link>
    </section>
  );
}

function NameForm({
  first,
  onSave,
  onCancel,
}: {
  first: boolean;
  onSave: (raw: string) => boolean;
  onCancel?: () => void;
}) {
  const [draft, setDraft] = useState("");
  const [error, setError] = useState(false);
  const inputId = useId();
  const hintId = useId();

  function submit(e: FormEvent) {
    e.preventDefault();
    if (onSave(draft)) {
      setError(false);
      setDraft("");
    } else {
      setError(true);
    }
  }

  return (
    <form onSubmit={submit} className="flex flex-col gap-2">
      <label htmlFor={inputId} className="text-[10px] uppercase tracking-[0.18em] text-secondary">
        {first ? "Your name" : "New name"}
      </label>
      <div className="flex gap-2">
        <input
          id={inputId}
          value={draft}
          maxLength={12}
          autoComplete="nickname"
          autoCapitalize="none"
          spellCheck={false}
          aria-describedby={hintId}
          aria-invalid={error}
          onChange={(e) => {
            setDraft(e.target.value);
            setError(false);
          }}
          className="min-h-11 min-w-0 flex-1 rounded-control border border-hairline-strong bg-surface-sunken px-3 text-sm text-primary"
        />
        <button
          type="submit"
          className="min-h-11 rounded-control border border-hairline-strong px-4 text-sm text-accent-ink"
        >
          Save
        </button>
        {onCancel && (
          <button
            type="button"
            onClick={onCancel}
            className="min-h-11 px-2 text-xs text-secondary underline underline-offset-4"
          >
            Cancel
          </button>
        )}
      </div>
      <p id={hintId} className="text-xs text-muted">
        Letters, numbers and underscores, up to 12.
      </p>
      {error && (
        <p role="alert" className="text-xs text-data-neg">
          That name will not fit. Use letters, numbers or underscores, 1 to 12 long.
        </p>
      )}
    </form>
  );
}

export default FriendsBoards;
