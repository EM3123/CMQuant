"use client";

import { useEffect, useId, useRef, useState, useSyncExternalStore, type FormEvent } from "react";
import { EMAIL_REMINDERS } from "@/lib/email/flag";

/**
 * The daily email: ask for it, or finish asking for it.
 *
 * Two states share the box. Normally it is a one-field form that sends a
 * confirmation link. Arriving from that link (`/daily?confirm=...`) it is a
 * single button instead, because subscribing takes a deliberate press - the
 * link alone must not do it, or a mail scanner opening it would.
 *
 * Draws nothing when the email is switched off and there is no link to
 * finish, so the page is unchanged until the keys exist.
 */

const BUTTON =
  "min-h-11 rounded-control border border-hairline px-5 py-3 text-xs uppercase tracking-[0.18em] text-secondary transition-colors hover:border-accent-ink hover:text-accent-ink disabled:opacity-50";

type State = "idle" | "busy" | "done" | "error";

// The token a confirmation link arrived with. Read as an external value so
// the server HTML and the first client render agree.
function readConfirmToken(): string | null {
  return new URLSearchParams(window.location.search).get("confirm");
}
function subscribeNothing(): () => void {
  return () => {};
}

async function post(path: string, body: unknown): Promise<boolean> {
  try {
    const res = await fetch(path, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    return res.ok;
  } catch {
    return false;
  }
}

export function DailyEmail() {
  const token = useSyncExternalStore(subscribeNothing, readConfirmToken, () => null);
  if (token !== null) return <Confirm token={token} />;
  if (!EMAIL_REMINDERS) return null;
  return <Ask />;
}

function Ask() {
  const id = useId();
  const [email, setEmail] = useState("");
  const [website, setWebsite] = useState("");
  const [state, setState] = useState<State>("idle");

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (state === "busy") return;
    setState("busy");
    setState((await post("/api/email/subscribe", { email, website })) ? "done" : "error");
  }

  return (
    <form onSubmit={submit} className="mt-6 border-t border-hairline pt-5">
      <div className="flex flex-wrap items-end gap-3">
        <div className="flex min-w-0 flex-1 flex-col gap-1">
          <label htmlFor={id} className="text-[10px] uppercase tracking-[0.18em] text-secondary">
            Or email me the daily
          </label>
          <input
            id={id}
            type="email"
            required
            maxLength={254}
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@example.com"
            className="min-h-11 w-full rounded-control border border-hairline-strong bg-surface-sunken px-3 text-sm text-primary placeholder:text-muted focus:border-accent-ink focus:outline-none"
          />
        </div>
        {/* A trap for bots that fill in every field. Hidden from people and
            from screen readers; the server ignores any request that fills it. */}
        <input
          type="text"
          name="website"
          tabIndex={-1}
          aria-hidden
          autoComplete="off"
          value={website}
          onChange={(e) => setWebsite(e.target.value)}
          className="hidden"
        />
        <button type="submit" disabled={state === "busy"} className={BUTTON}>
          Email me
        </button>
      </div>
      <p aria-live="polite" className="mt-3 text-xs text-muted">
        {state === "done"
          ? "Check your inbox, and your spam folder, for a confirmation link. No reminders are sent until you use it."
          : state === "error"
            ? "That did not go through. Check the address and try again."
            : "One email a day with a link to the daily. Your address is used for nothing else, and every email has an unsubscribe link."}
      </p>
    </form>
  );
}

function Confirm({ token }: { token: string }) {
  const [state, setState] = useState<State>("idle");
  const box = useRef<HTMLDivElement>(null);

  // The box sits low on the page and the reader came here for it.
  useEffect(() => {
    box.current?.scrollIntoView({ block: "center" });
  }, []);

  async function confirm() {
    if (state === "busy") return;
    setState("busy");
    setState((await post("/api/email/confirm", { token })) ? "done" : "error");
  }

  return (
    <div ref={box} className="mt-6 border-t border-hairline pt-5">
      <p className="text-[10px] uppercase tracking-[0.18em] text-secondary">Daily email</p>
      {state === "done" ? (
        <p aria-live="polite" className="mt-3 text-sm text-primary">
          You are on the list. The first reminder arrives with the next daily.
        </p>
      ) : (
        <>
          <button
            type="button"
            onClick={confirm}
            disabled={state === "busy"}
            className={`${BUTTON} mt-3`}
          >
            Confirm the daily email
          </button>
          <p aria-live="polite" className="mt-3 text-xs text-muted">
            {state === "error"
              ? "This link has expired or did not go through. Ask for a new one below."
              : "One press and you are subscribed. Every email has an unsubscribe link."}
          </p>
          {/* A dead link is a dead end unless the way to get a fresh one is
              right here. */}
          {state === "error" && EMAIL_REMINDERS && <Ask />}
        </>
      )}
    </div>
  );
}
