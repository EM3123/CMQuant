"use client";

import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import type { KeyboardEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { searchItems } from "@/lib/search";
import type { SearchItem } from "@/lib/search";

/**
 * The search box and its results. Filtering is a pure function over the list
 * the server hands in, so it runs on every keystroke with no request.
 *
 * Results are shown grouped by section, but the keyboard highlight walks them
 * in the order they are drawn, not in rank order, or the arrow keys would jump
 * around the screen.
 */
// The query a link arrived with. The page is static, so the server never
// sees `?q=`; the browser reads it once, as an external value, which keeps the
// server HTML and the first client render in agreement.
function readUrlQuery(): string {
  return new URLSearchParams(window.location.search).get("q") ?? "";
}
function subscribeNothing(): () => void {
  return () => {};
}

export function SiteSearch({ items }: { items: SearchItem[] }) {
  const router = useRouter();
  const urlQuery = useSyncExternalStore(subscribeNothing, readUrlQuery, () => "");
  // Null until the player types; until then the box shows the link's query.
  const [typed, setQuery] = useState<string | null>(null);
  const query = typed ?? urlQuery;
  // Set only by the arrow keys, so a screen reader hears which result Enter
  // will open without hearing every hover.
  const [announced, setAnnounced] = useState("");
  const [active, setActive] = useState(0);
  const activeRef = useRef<HTMLAnchorElement | null>(null);

  const { groups, flat } = useMemo(() => {
    const found = searchItems(items, query);
    // A section sits where its best result sits; inside it, rank order holds.
    const order: string[] = [];
    const bySection = new Map<string, SearchItem[]>();
    for (const item of found) {
      if (!bySection.has(item.section)) {
        bySection.set(item.section, []);
        order.push(item.section);
      }
      bySection.get(item.section)!.push(item);
    }
    const groups = order.map((section) => ({ section, items: bySection.get(section)! }));
    return { groups, flat: groups.flatMap((g) => g.items) };
  }, [items, query]);

  // Keep the highlighted row on screen when the arrow keys walk past the fold.
  useEffect(() => {
    activeRef.current?.scrollIntoView({ block: "nearest" });
  }, [active, query]);

  function update(next: string) {
    setQuery(next);
    setActive(0);
    // replaceState, not router.replace: a navigation per keystroke would
    // re-render the server page for nothing. The URL only has to be shareable.
    const url = next.trim() ? `?q=${encodeURIComponent(next)}` : window.location.pathname;
    window.history.replaceState(null, "", url);
  }

  function move(to: number) {
    setActive(to);
    const hit = flat[to];
    if (hit) setAnnounced(`${hit.title}, ${hit.section}, result ${to + 1} of ${flat.length}`);
  }

  function onKeyDown(e: KeyboardEvent<HTMLInputElement>) {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      if (flat.length > 0) move(Math.min(active + 1, flat.length - 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      if (flat.length > 0) move(Math.max(active - 1, 0));
    } else if (e.key === "Enter") {
      const hit = flat[active];
      if (hit) {
        e.preventDefault();
        router.push(hit.href);
      }
    } else if (e.key === "Escape") {
      e.preventDefault();
      update("");
    }
  }

  const count = flat.length;
  const trimmed = query.trim();

  return (
    <div>
      <label
        htmlFor="site-search"
        className="text-[10px] uppercase tracking-[0.18em] text-secondary"
      >
        Search games, lessons and pages
      </label>
      <input
        id="site-search"
        type="search"
        autoFocus
        autoComplete="off"
        spellCheck={false}
        value={query}
        onChange={(e) => update(e.target.value)}
        onKeyDown={onKeyDown}
        placeholder="Try poker, sequence or odds"
        className="mt-2 min-h-11 w-full rounded-control border border-hairline-strong bg-surface-sunken px-3 py-2.5 text-sm text-primary placeholder:text-muted focus:border-accent-ink focus:outline-none"
      />

      <p aria-live="polite" className="sr-only">
        {announced}
      </p>

      <p aria-live="polite" className="tabular mt-3 text-[10px] uppercase tracking-[0.18em] text-muted">
        {trimmed
          ? count === 0
            ? "No results"
            : `${count} ${count === 1 ? "result" : "results"}`
          : `${count} pages and games`}
      </p>

      {count === 0 ? (
        <p className="mt-6 rounded-panel border border-hairline bg-surface-raised px-4 py-6 text-sm text-secondary">
          Nothing matches &ldquo;{trimmed}&rdquo;. Try a single word, like a game name or a topic
          such as probability.
        </p>
      ) : (
        <div className="mt-4 space-y-6">
          {groups.map((g) => (
            <section key={g.section} aria-label={g.section}>
              <h2 className="text-[10px] uppercase tracking-[0.18em] text-secondary">
                {g.section}
              </h2>
              <ul className="mt-2 divide-y divide-hairline rounded-panel border border-hairline bg-surface-raised">
                {g.items.map((item) => {
                  // Position in the flat list the arrow keys walk, which is the
                  // groups laid end to end.
                  const index = flat.indexOf(item);
                  const isActive = index === active;
                  return (
                    <li key={item.href}>
                      <Link
                        href={item.href}
                        ref={isActive ? activeRef : undefined}
                        aria-current={isActive ? "true" : undefined}
                        onMouseEnter={() => setActive(index)}
                        className={`block px-3 py-3 transition-colors hover:bg-surface-sunken ${
                          isActive ? "bg-surface-sunken" : ""
                        }`}
                      >
                        <span
                          className={`block text-sm ${isActive ? "text-accent-ink" : "text-primary"}`}
                        >
                          {item.title}
                        </span>
                        {item.blurb ? (
                          <span className="mt-0.5 block text-xs text-secondary">{item.blurb}</span>
                        ) : null}
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </section>
          ))}
        </div>
      )}
    </div>
  );
}
