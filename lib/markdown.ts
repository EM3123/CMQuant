// A small markdown reader for the study modules. It covers the subset those files
// use: headings, paragraphs, bullet and numbered lists, blockquotes, pipe tables,
// horizontal rules, fenced code, and inline bold, italic, code and links. A fence
// whose info string is `answer` becomes a hidden answer the reader can reveal.
//
// It returns plain data. The page renders that data as React elements, so the text
// of a document never becomes raw HTML in the browser. Links are limited to http,
// https, and site-relative paths, so a document cannot smuggle in a javascript: URL.

export type Block =
  | { t: "h"; level: number; text: string }
  | { t: "p"; text: string }
  | { t: "ul"; items: string[] }
  | { t: "ol"; items: string[] }
  | { t: "quote"; text: string }
  | { t: "table"; head: string[]; rows: string[][] }
  | { t: "hr" }
  | { t: "code"; text: string }
  | { t: "answer"; blocks: Block[] };

const splitRow = (line: string): string[] =>
  line
    .trim()
    .replace(/^\|/, "")
    .replace(/\|$/, "")
    .split("|")
    .map((c) => c.trim());

const isTableSeparator = (line: string): boolean =>
  /^\s*\|?\s*:?-{3,}:?\s*(\|\s*:?-{3,}:?\s*)*\|?\s*$/.test(line);

export function parseMarkdown(src: string): Block[] {
  const lines = src.replace(/\r\n/g, "\n").split("\n");
  const out: Block[] = [];
  let i = 0;

  while (i < lines.length) {
    const line = lines[i];

    if (line.trim() === "") {
      i++;
      continue;
    }

    if (line.startsWith("```")) {
      const info = line.slice(3).trim();
      const body: string[] = [];
      i++;
      while (i < lines.length && !lines[i].startsWith("```")) body.push(lines[i++]);
      i++; // closing fence
      // A fence marked `answer` holds markdown that stays hidden until the reader opens it.
      if (info === "answer") out.push({ t: "answer", blocks: parseMarkdown(body.join("\n")) });
      else out.push({ t: "code", text: body.join("\n") });
      continue;
    }

    const heading = /^(#{1,6})\s+(.*)$/.exec(line);
    if (heading) {
      out.push({ t: "h", level: heading[1].length, text: heading[2].trim() });
      i++;
      continue;
    }

    if (/^\s*(---|\*\*\*|___)\s*$/.test(line)) {
      out.push({ t: "hr" });
      i++;
      continue;
    }

    if (line.trimStart().startsWith("|") && i + 1 < lines.length && isTableSeparator(lines[i + 1])) {
      const head = splitRow(line);
      i += 2;
      const rows: string[][] = [];
      while (i < lines.length && lines[i].trimStart().startsWith("|")) {
        rows.push(splitRow(lines[i]));
        i++;
      }
      out.push({ t: "table", head, rows });
      continue;
    }

    if (line.startsWith(">")) {
      const body: string[] = [];
      while (i < lines.length && lines[i].startsWith(">")) {
        body.push(lines[i].replace(/^>\s?/, ""));
        i++;
      }
      out.push({ t: "quote", text: body.join(" ").trim() });
      continue;
    }

    if (/^\s*[-*]\s+/.test(line)) {
      const items: string[] = [];
      while (i < lines.length && /^\s*[-*]\s+/.test(lines[i])) {
        items.push(lines[i].replace(/^\s*[-*]\s+/, "").trim());
        i++;
        // Continuation lines are indented under the item.
        while (i < lines.length && /^\s{2,}\S/.test(lines[i]) && !/^\s*[-*]\s+/.test(lines[i])) {
          items[items.length - 1] += " " + lines[i].trim();
          i++;
        }
      }
      out.push({ t: "ul", items });
      continue;
    }

    if (/^\s*\d+\.\s+/.test(line)) {
      const items: string[] = [];
      while (i < lines.length && /^\s*\d+\.\s+/.test(lines[i])) {
        items.push(lines[i].replace(/^\s*\d+\.\s+/, "").trim());
        i++;
        while (i < lines.length && /^\s{2,}\S/.test(lines[i]) && !/^\s*\d+\.\s+/.test(lines[i])) {
          items[items.length - 1] += " " + lines[i].trim();
          i++;
        }
      }
      out.push({ t: "ol", items });
      continue;
    }

    // Paragraph: consecutive lines up to a blank line or another block.
    const body: string[] = [];
    while (
      i < lines.length &&
      lines[i].trim() !== "" &&
      !lines[i].startsWith("#") &&
      !lines[i].startsWith(">") &&
      !lines[i].startsWith("```") &&
      !/^\s*[-*]\s+/.test(lines[i]) &&
      !/^\s*\d+\.\s+/.test(lines[i]) &&
      !/^\s*(---|\*\*\*|___)\s*$/.test(lines[i]) &&
      !(lines[i].trimStart().startsWith("|") && i + 1 < lines.length && isTableSeparator(lines[i + 1]))
    ) {
      body.push(lines[i].trim());
      i++;
    }
    out.push({ t: "p", text: body.join(" ") });
  }

  return out;
}

export type Inline =
  | { t: "text"; text: string }
  | { t: "strong"; text: string }
  | { t: "em"; text: string }
  | { t: "code"; text: string }
  | { t: "link"; text: string; href: string };

const SAFE_HREF = /^(https?:\/\/|\/|#)/;

/** Inline spans: code, bold, italic, links. Anything else is plain text. */
export function parseInline(text: string): Inline[] {
  const out: Inline[] = [];
  const pattern = /(`[^`]+`)|(\*\*[^*]+\*\*)|(\*[^*\s][^*]*\*)|(\[[^\]]+\]\([^)\s]+\))/g;
  let last = 0;
  let m: RegExpExecArray | null;
  while ((m = pattern.exec(text)) !== null) {
    if (m.index > last) out.push({ t: "text", text: text.slice(last, m.index) });
    const token = m[0];
    if (token.startsWith("`")) out.push({ t: "code", text: token.slice(1, -1) });
    else if (token.startsWith("**")) out.push({ t: "strong", text: token.slice(2, -2) });
    else if (token.startsWith("[")) {
      const link = /^\[([^\]]+)\]\(([^)\s]+)\)$/.exec(token);
      if (link && SAFE_HREF.test(link[2])) out.push({ t: "link", text: link[1], href: link[2] });
      else out.push({ t: "text", text: link ? link[1] : token });
    } else out.push({ t: "em", text: token.slice(1, -1) });
    last = m.index + token.length;
  }
  if (last < text.length) out.push({ t: "text", text: text.slice(last) });
  return out;
}

/** The first heading in a document, used as its title in an index. */
export function titleOf(src: string, fallback: string): string {
  const h = parseMarkdown(src).find((b) => b.t === "h");
  return h && h.t === "h" ? h.text : fallback;
}
