// The Quant Assessment section reads its study modules from docs/practice/optiver at
// build time. This file is server-only: it touches the filesystem, so client
// components must never import it.

import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { titleOf } from "@/lib/markdown";

const MODULE_DIR = join(process.cwd(), "docs", "practice", "optiver");

export type StudyModule = { slug: string; title: string; src: string };

/** Module files are numbered 01 to 06. The README is the index, not a module. */
const FILE = /^(\d\d)-[\w-]+\.md$/;

export function readModules(): StudyModule[] {
  return readdirSync(MODULE_DIR)
    .filter((f) => FILE.test(f))
    .sort()
    .map((file) => {
      const src = readFileSync(join(MODULE_DIR, file), "utf8");
      return { slug: file.replace(/\.md$/, ""), title: titleOf(src, file), src };
    });
}

export function readIndex(): string {
  return readFileSync(join(MODULE_DIR, "README.md"), "utf8");
}

/**
 * Links between the documents are written as relative .md paths. On the site they
 * become routes, so `01-beat-the-odds.md` points at /assessment/01-beat-the-odds.
 */
export function siteLinks(src: string): string {
  return src.replace(/\]\((\d\d-[\w-]+)\.md\)/g, "](/assessment/$1)");
}

/** A document without its first heading, for pages that print their own title. */
export function withoutTitle(src: string): string {
  return siteLinks(src).replace(/^#[^\n]*\n/, "");
}
