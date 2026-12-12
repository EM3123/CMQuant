"use client";

import { useEffect, useRef, useState } from "react";
import type { GameId } from "@/lib/accounts/games";
import { challengeHref, shareHref, shareText, type BoardEntry } from "@/lib/board";

const BUTTON =
  "inline-flex min-h-11 items-center rounded-control border border-hairline px-7 py-3 text-xs uppercase tracking-[0.18em] text-secondary transition-colors hover:border-accent-ink hover:text-accent-ink";

export function ShareButtons({
  gameId,
  path,
  seed,
  score,
  handle,
  board,
  scoreless,
}: {
  gameId: GameId | null;
  path: string;
  seed: string;
  score: number;
  handle: string | null;
  board: BoardEntry[];
  /** An assisted run: the seed may be shared, the score never. */
  scoreless: boolean;
}) {
  const [status, setStatus] = useState("");
  const timer = useRef<number | undefined>(undefined);

  useEffect(() => () => window.clearTimeout(timer.current), []);

  function say(message: string) {
    setStatus(message);
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setStatus(""), 1800);
  }

  async function copy(url: string, prompt: string) {
    try {
      await navigator.clipboard.writeText(url);
      say("Link copied");
    } catch {
      // Clipboard is blocked outside a secure context. Show the URL so the
      // share is still possible by hand.
      window.prompt(prompt, url);
    }
  }

  const canShareScore = !scoreless && gameId !== null;

  function shareQuery(): string {
    // gameId is non-null wherever this is called.
    return shareHref({ game: gameId as GameId, seed, score, name: handle, board }).replace(
      "/share?",
      "",
    );
  }

  function copyChallenge() {
    const href = challengeHref(path, seed, scoreless ? {} : { score, board });
    return copy(`${window.location.origin}${href}`, "Copy this challenge link");
  }

  async function shareScore() {
    if (gameId === null) return;
    const url = `${window.location.origin}${shareHref({ game: gameId, seed, score, name: handle, board })}`;
    if (typeof navigator.share === "function") {
      try {
        await navigator.share({ text: shareText({ game: gameId, score, name: handle }), url });
      } catch (err) {
        // Closing the share sheet is not a failure.
        if (!(err instanceof DOMException && err.name === "AbortError")) await copy(url, "Copy this link");
      }
      return;
    }
    await copy(url, "Copy this link");
  }

  async function saveImage() {
    if (gameId === null) return;
    const src = `/api/og?${shareQuery()}`;
    try {
      const res = await fetch(src);
      if (!res.ok) throw new Error("image");
      const blob = await res.blob();
      const href = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = href;
      a.download = `cmquant-${gameId}-${score}.png`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.setTimeout(() => URL.revokeObjectURL(href), 1000);
      say("Image saved");
    } catch {
      window.open(src, "_blank", "noopener");
    }
  }

  return (
    <div className="flex flex-col items-center gap-3">
      <div className="flex flex-wrap items-center justify-center gap-3">
        <button type="button" onClick={copyChallenge} className={BUTTON}>
          Challenge a friend
        </button>
        {canShareScore && (
          <button type="button" onClick={shareScore} className={BUTTON}>
            Share score
          </button>
        )}
        {canShareScore && (
          <button type="button" onClick={saveImage} className={BUTTON}>
            Save image
          </button>
        )}
      </div>
      <p
        aria-live="polite"
        className="h-4 text-[10px] uppercase tracking-[0.18em] text-accent-ink"
      >
        {status}
      </p>
    </div>
  );
}
