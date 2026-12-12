"use client";

import { useId, useState, type FormEvent } from "react";
import Link from "next/link";
import type { BoardEntry } from "@/lib/board";

/**
 * The friends board a challenge link carries. It only reports what the link
 * said, so the copy never calls it a ranking and the last line says why.
 * Deliberately still: it sits beside a finished run, never inside a live one.
 */
export function ChallengeBoard({
  entries,
  handle,
  onHandle,
  myScore,
}: {
  entries: BoardEntry[];
  handle: string | null;
  onHandle: (raw: string) => boolean;
  myScore: number | null;
}) {
  const [changing, setChanging] = useState(false);
  const [draft, setDraft] = useState("");
  const [error, setError] = useState(false);
  const inputId = useId();
  const hintId = useId();

  if (entries.length === 0 && myScore === null) return null;

  const showForm = myScore !== null && (handle === null || changing);
  const mine = handle?.toLowerCase() ?? null;

  function submit(e: FormEvent) {
    e.preventDefault();
    if (onHandle(draft)) {
      setError(false);
      setChanging(false);
      setDraft("");
    } else {
      setError(true);
    }
  }

  return (
    <section
      aria-label="Friends board"
      className="w-full max-w-md rounded-panel border border-hairline px-6 py-5"
    >
      <h2 className="text-[10px] uppercase tracking-[0.18em] text-secondary">Friends board</h2>

      {entries.length > 0 && (
        <ol className="mt-3 flex flex-col">
          {entries.map((entry, i) => (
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
      )}

      {showForm && (
        <form onSubmit={submit} className="mt-3 flex flex-col gap-2">
          <label htmlFor={inputId} className="text-xs text-secondary">
            Add your name to the board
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
              Add
            </button>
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
      )}

      {handle !== null && myScore !== null && !changing && (
        <button
          type="button"
          onClick={() => setChanging(true)}
          className="mt-2 min-h-11 text-xs text-secondary underline underline-offset-4"
        >
          Not you? Change name
        </button>
      )}

      <p className="mt-3 text-xs text-muted">
        This board travels in the link. Scores are reported by each player&apos;s browser and are
        not verified.
      </p>
      <Link
        href="/friends"
        className="mt-1 inline-flex min-h-11 items-center text-xs text-secondary underline underline-offset-4 transition-colors hover:text-accent-ink"
      >
        All your boards
      </Link>
    </section>
  );
}

export default ChallengeBoard;
