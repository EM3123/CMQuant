// Builds the list the search page filters. Server only: it reads the app
// folder and the lesson files, so a client component must never import it.
//
// Nothing here is a second copy of the catalogue. Games come from
// DAILY_ROTATION, assessment lessons from readModules(), and lesson and legal
// pages are read out of their own metadata, so a new page shows up in search
// the day it ships. The one hand-written list is the top-level pages, which
// have no metadata worth reading, and scripts/verify-search.ts checks every
// href in it against the real route files.

import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { DAILY_ROTATION } from "@/lib/daily";
import { readModules } from "@/lib/assessment";
import { parseMarkdown } from "@/lib/markdown";
import type { SearchItem } from "@/lib/search";

/** What a player might type that is not in the game's name. Keyed by route. */
const GAME_KEYWORDS: Record<string, string[]> = {
  "/g/equalize": ["compare", "expressions", "mental arithmetic", "numbers"],
  "/g/flash": ["mental arithmetic", "speed", "calculator", "numbers", "optiver", "zap-n"],
  "/g/approx": ["estimation", "estimate", "mental arithmetic", "numbers", "intervals"],
  "/g/doomsday": ["calendar", "weekday", "date", "day of the week", "conway"],
  "/g/memory-tiles": ["memory", "pattern", "grid", "attention", "optiver", "zap-n"],
  "/g/pot-odds": ["poker", "probability", "call", "odds", "equity"],
  "/g/outs": ["poker", "probability", "cards", "draw", "odds"],
  "/g/combinatorics": ["poker", "counting", "probability", "combinations", "hands"],
  "/g/equity": ["poker", "probability", "hands", "showdown"],
  "/g/poker-minute": ["poker", "fold", "call", "blinds", "decision"],
  "/g/distribution": ["statistics", "histogram", "shape", "skew", "mean", "median"],
  "/g/signal": ["drift", "statistics", "noise", "series", "chart"],
  "/g/market-size": ["consulting", "case", "estimation", "fermi", "guesstimate"],
  "/g/breakeven": ["consulting", "case", "profit", "costs", "fixed cost"],
  "/g/cap-rate": ["real estate", "finance", "valuation", "consulting", "case"],
  "/g/any-of-them": ["probability", "complement", "at least one", "optiver", "beat the odds"],
  "/g/next-term": ["sequence", "pattern", "numberlogic", "optiver", "series", "next number"],
  "/g/quick-odds": ["probability", "dice", "cards", "coins", "conditional", "optiver", "beat the odds"],
  "/g/rank-it": ["probability", "likelihood", "ordering", "ranking", "optiver", "likelihood-list"],
  "/g/80-in-8": ["mental arithmetic", "speed", "math", "optiver", "eighty", "eight minutes"],
  "/g/order-book": ["market making", "trading", "bid", "ask", "optiver", "spread", "orderbooks"],
};

/** Keywords by lesson route, same idea. */
const LESSON_KEYWORDS: Record<string, string[]> = {
  "/learn/pot-odds": ["poker", "lesson", "probability", "call"],
  "/learn/outs": ["poker", "lesson", "probability", "draw"],
  "/learn/combinatorics": ["poker", "lesson", "counting", "combinations"],
  "/learn/equity": ["poker", "lesson", "probability"],
  "/learn/risk-limit": ["lab", "value at risk", "var", "expected shortfall", "risk", "finance", "tail"],
  "/learn/tail-index": ["lab", "hill estimator", "heavy tail", "statistics", "risk", "finance"],
};

/** The top-level pages. Title and blurb are written here because most of these
 *  pages carry no metadata to read. */
const PAGES: SearchItem[] = [
  { title: "Home", href: "/", section: "Pages", blurb: "The landing page and every way into the site.", keywords: ["start", "landing"] },
  { title: "Daily", href: "/daily", section: "Pages", blurb: "One game, one seed, one attempt a day, the same for everyone.", keywords: ["daily challenge", "leaderboard", "today"] },
  { title: "My Firm", href: "/firm", section: "Pages", blurb: "Your rank, level, XP, streaks, personal bests and dragon.", keywords: ["profile", "stats", "rank", "xp", "streak", "progress"] },
  { title: "Friends", href: "/friends", section: "Pages", blurb: "Every challenge board you have been sent or started, and where you stand on each.", keywords: ["leaderboard", "board", "challenge", "scores", "rank"] },
  { title: "Comp", href: "/comp", section: "Pages", blurb: "Computational Thinking: the mental-arithmetic and estimation drills.", keywords: ["computational thinking", "mental arithmetic", "numbers", "games"] },
  { title: "Poker Lab", href: "/poker", section: "Pages", blurb: "Sixty-second drills on pot odds, outs, combinatorics and equity.", keywords: ["poker", "cards", "probability", "games"] },
  { title: "Consulting", href: "/consulting", section: "Pages", blurb: "Case-style estimation and business arithmetic drills.", keywords: ["case", "estimation", "market size", "breakeven", "games"] },
  { title: "Account", href: "/account", section: "Pages", blurb: "Sign in to save every finished run to your account.", keywords: ["sign in", "login", "profile"] },
];

/** Reads `title` and `description` out of a page's metadata export. A regex
 *  rather than an import because these are route files, and importing a route
 *  from here would drag its whole component tree along. */
function readMeta(file: string): { title: string; description: string } | null {
  let src: string;
  try {
    src = readFileSync(join(process.cwd(), "app", file), "utf8");
  } catch {
    return null;
  }
  const title = /title:\s*"((?:[^"\\]|\\.)*)"/.exec(src);
  const description = /description:\s*"((?:[^"\\]|\\.)*)"/.exec(src);
  if (!title) return null;
  return {
    title: title[1].replace(/\s+—\s+CMQuant$/, ""),
    description: description ? description[1] : "",
  };
}

function routeFolders(parent: string): string[] {
  // Folder listing for learn/ and legal/, so a new lesson needs no edit here.
  return readdirSync(join(process.cwd(), "app", parent), { withFileTypes: true })
    .filter((e) => e.isDirectory())
    .map((e) => e.name)
    .sort();
}

function firstParagraph(src: string): string {
  const p = parseMarkdown(src).find((b) => b.t === "p");
  if (!p || p.t !== "p") return "";
  const text = p.text.replace(/[*`]/g, "");
  return text.length > 170 ? `${text.slice(0, 167).trimEnd()}...` : text;
}

export function buildSearchIndex(): SearchItem[] {
  const items: SearchItem[] = [];

  // Games first: they are what most people come looking for.
  for (const g of DAILY_ROTATION) {
    items.push({
      title: g.name,
      href: g.path,
      section: "Games",
      blurb: g.blurb,
      keywords: GAME_KEYWORDS[g.path] ?? [],
    });
  }
  const gameTitles = new Set(items.map((i) => i.title.toLowerCase()));

  // Lessons and labs. A lesson that shares a name with its game ("Outs") gets
  // " lesson" added so that typing the exact name finds one thing, not two.
  for (const dir of routeFolders("learn")) {
    const meta = readMeta(`learn/${dir}/page.tsx`);
    if (!meta) continue;
    const href = `/learn/${dir}`;
    const clash = gameTitles.has(meta.title.toLowerCase());
    items.push({
      title: clash ? `${meta.title} lesson` : meta.title,
      href,
      section: "Learn",
      blurb: meta.description,
      keywords: LESSON_KEYWORDS[href] ?? ["lesson"],
    });
  }

  const market = readMeta("market-making/page.tsx");
  items.push({
    title: market ? market.title : "Market-making practice",
    href: "/market-making",
    section: "Pages",
    blurb: market ? market.description : "",
    keywords: ["optiver", "trading", "probability", "order book", "interview", "games"],
  });

  // The Quant Assessment: the section's own pages, then one item per lesson.
  const assessment = readMeta("assessment/page.tsx");
  items.push({
    title: assessment ? assessment.title : "Quant Assessment",
    href: "/assessment",
    section: "Quant Assessment",
    blurb: assessment ? assessment.description : "",
    keywords: ["optiver", "online assessment", "lessons", "recruiting", "interview"],
  });
  const practice = readMeta("assessment/games/page.tsx");
  items.push({
    title: practice ? practice.title : "Practice games",
    href: "/assessment/games",
    section: "Quant Assessment",
    blurb: practice ? practice.description : "",
    keywords: ["optiver", "drills", "games", "timed"],
  });
  // Lesson headings carry no id attributes (app/assessment/[slug]/page.tsx),
  // so there are no #anchor links here: a link to a missing id goes nowhere.
  for (const m of readModules()) {
    items.push({
      title: m.title,
      href: `/assessment/${m.slug}`,
      section: "Quant Assessment",
      blurb: firstParagraph(m.src),
      keywords: ["optiver", "lesson", "assessment", "quant"],
    });
  }

  items.push(...PAGES);

  for (const dir of routeFolders("legal")) {
    const meta = readMeta(`legal/${dir}/page.tsx`);
    if (!meta) continue;
    items.push({
      title: meta.title,
      href: `/legal/${dir}`,
      section: "Legal",
      blurb: meta.description,
      keywords: ["policy", "legal"],
    });
  }

  return items;
}
