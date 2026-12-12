/**
 * Property test for site search.
 *
 * The index is built from the real catalogue, so these checks are about the
 * index and the ranker staying honest as the site grows: a game added without
 * a search entry, a link that points at a route that is gone, two entries
 * fighting for the same address, or a title that cannot find itself.
 */

import { existsSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { readModules } from "../lib/assessment";
import { buildSearchIndex } from "../lib/searchIndex";
import { searchItems, tokenize } from "../lib/search";

const failures: string[] = [];
let checks = 0;
function check(ok: boolean, message: string) {
  checks++;
  if (!ok) failures.push(message);
}

const items = buildSearchIndex();
const hrefs = items.map((i) => i.href);

/* Every game and every lesson has an item ---------------------------------- */

const gameDirs = readdirSync(join(process.cwd(), "app", "g"), { withFileTypes: true })
  .filter((e) => e.isDirectory())
  .map((e) => e.name);
for (const dir of gameDirs) {
  check(hrefs.includes(`/g/${dir}`), `/g/${dir} is a live game with no search item`);
}
for (const m of readModules()) {
  check(hrefs.includes(`/assessment/${m.slug}`), `/assessment/${m.slug} has no search item`);
}

/* Every href is a real route, once ------------------------------------------ */

/** Walks app/ one segment at a time, taking a literal folder or else a [param]. */
function routeExists(path: string): boolean {
  let dir = join(process.cwd(), "app");
  for (const seg of path.split("/").filter(Boolean)) {
    const entries = readdirSync(dir, { withFileTypes: true }).filter((e) => e.isDirectory());
    const next =
      entries.find((e) => e.name === seg) ?? entries.find((e) => /^\[[^\]]+\]$/.test(e.name));
    if (!next) return false;
    dir = join(dir, next.name);
  }
  return existsSync(join(dir, "page.tsx"));
}

const seen = new Set<string>();
for (const item of items) {
  const path = item.href.split("#")[0];
  check(routeExists(path), `${item.href} (${item.title}) has no route file under app/`);
  check(!seen.has(item.href), `duplicate href ${item.href}`);
  seen.add(item.href);
}

/* The ranker ---------------------------------------------------------------- */

check(searchItems(items, "").length === items.length, "empty query must return every item");
check(searchItems(items, "   ").length === items.length, "blank query must return every item");
check(searchItems(items, "zzqxjv wombat").length === 0, "a nonsense query must return nothing");

for (const item of items) {
  const first = searchItems(items, item.title)[0];
  check(
    first?.href === item.href,
    `searching "${item.title}" put ${first?.href ?? "nothing"} first, not ${item.href}`,
  );
  for (const word of tokenize(item.title)) {
    check(
      searchItems(items, word).some((r) => r.href === item.href),
      `"${item.title}" is not found by its own word "${word}"`,
    );
  }
}

// Ranking tiers, on a tiny hand-made list so the answer is known.
const tiny = [
  { title: "Alpha", href: "/a", section: "S", blurb: "mentions zebra here", keywords: [] },
  { title: "Beta", href: "/b", section: "S", blurb: "", keywords: ["zebra"] },
  { title: "Big Zebra", href: "/c", section: "S", blurb: "", keywords: [] },
  { title: "Zebra Club", href: "/d", section: "S", blurb: "", keywords: [] },
];
const order = searchItems(tiny, "zebra").map((i) => i.href);
check(
  order.join() === "/d,/c,/b,/a",
  `tier order should be prefix, word, keyword, blurb; got ${order.join()}`,
);
check(searchItems(tiny, "big zebra").length === 1, "multi-word queries must AND their tokens");
check(searchItems(tiny, "ZEBRA").length === 4, "matching must ignore case");

console.log(`${checks - failures.length}/${checks} checks passed over ${items.length} items`);
if (failures.length > 0) {
  for (const f of failures) console.log(`FAIL ${f}`);
  process.exit(1);
}
console.log("verify-search: ok");
