// Site search ranking. Pure and free of fs, so the same function runs in the
// browser while someone types and in scripts/verify-search.ts.

export type SearchItem = {
  title: string;
  href: string;
  section: string;
  blurb: string;
  keywords: string[];
};

/** Lowercase words, letters and digits only. Punctuation and dashes never
 *  matter to someone typing into a box. */
export function tokenize(text: string): string[] {
  return text
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter((t) => t.length > 0);
}

// Tiers are spaced wide on purpose: a title hit must beat any number of weaker
// hits on other tokens, so the order reads title prefix, title word, keyword,
// blurb, whatever else the query says.
const TITLE_PREFIX = 400;
const TITLE_WORD = 300;
const TITLE_INSIDE = 200;
const KEYWORD_WORD = 150;
const KEYWORD_INSIDE = 100;
const BLURB = 50;
// Typing a whole title exactly has to put that item first, even when another
// title merely starts with the same letters ("Equity" and "Equity lesson").
const EXACT_TITLE = 100000;
const TITLE_STARTS_WITH_QUERY = 5000;

type Prepared = {
  title: string[];
  titleJoined: string;
  keywords: string[][];
  blurb: string;
};

function prepare(item: SearchItem): Prepared {
  const title = tokenize(item.title);
  return {
    title,
    titleJoined: title.join(" "),
    keywords: item.keywords.map(tokenize),
    blurb: tokenize(item.blurb).join(" "),
  };
}

/** Best score one token earns against one item, or 0 when it matches nothing. */
function scoreToken(token: string, p: Prepared): number {
  if (p.titleJoined.startsWith(token)) return TITLE_PREFIX;
  if (p.title.some((w) => w.startsWith(token))) return TITLE_WORD;
  if (p.titleJoined.includes(token)) return TITLE_INSIDE;
  if (p.keywords.some((k) => k.some((w) => w.startsWith(token)))) return KEYWORD_WORD;
  if (p.keywords.some((k) => k.join(" ").includes(token))) return KEYWORD_INSIDE;
  if (p.blurb.includes(token)) return BLURB;
  return 0;
}

export function searchItems(items: SearchItem[], query: string): SearchItem[] {
  const tokens = tokenize(query);
  if (tokens.length === 0) return items.slice();

  const joined = tokens.join(" ");
  const scored: { item: SearchItem; score: number; index: number }[] = [];

  items.forEach((item, index) => {
    const p = prepare(item);
    let score = 0;
    // AND across tokens: one miss drops the item.
    for (const token of tokens) {
      const s = scoreToken(token, p);
      if (s === 0) return;
      score += s;
    }
    if (p.titleJoined === joined) score += EXACT_TITLE;
    else if (p.titleJoined.startsWith(joined)) score += TITLE_STARTS_WITH_QUERY;
    scored.push({ item, score, index });
  });

  // Equal scores keep the order the index was written in.
  scored.sort((a, b) => b.score - a.score || a.index - b.index);
  return scored.map((s) => s.item);
}
