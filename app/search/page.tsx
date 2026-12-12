import type { Metadata } from "next";
import Link from "next/link";
import { Wing } from "@/components/Wing";
import { SiteFooter } from "@/components/SiteFooter";
import { Wordmark } from "@/components/site/Wordmark";
import { SiteSearch } from "@/components/site/SiteSearch";
import { buildSearchIndex } from "@/lib/searchIndex";

export const metadata: Metadata = {
  title: "Search — CMQuant",
  description: "Find any game, lesson, lab or page on CMQuant.",
};

// Static on purpose. The index is built from files in the repo, and those are
// only guaranteed to exist while the site is being built. Reading
// `searchParams` here would make this page render on every request, on a
// server that may not have the source files at all. So the page is built once
// with the whole index in it, and the browser reads `?q=` itself.
export default function SearchPage() {
  const items = buildSearchIndex();

  return (
    <Wing wing="comp" scroll sky="live">
      <nav className="flex shrink-0 items-center justify-between gap-3 border-b border-hairline px-4 py-2">
        <Wordmark />
        <div className="flex items-center gap-3 whitespace-nowrap text-[10px] uppercase tracking-[0.12em] text-secondary sm:gap-5 sm:tracking-[0.18em]">
          <Link href="/firm" className="transition-colors hover:text-primary">
            <span className="sm:hidden">Firm</span>
            <span className="max-sm:hidden">My Firm</span>
          </Link>
          <Link href="/daily" className="text-rare transition-colors hover:text-primary">
            Daily
          </Link>
          <Link href="/comp" className="transition-colors hover:text-primary">
            Comp
          </Link>
          <Link href="/poker" className="transition-colors hover:text-primary">
            <span className="sm:hidden">Poker</span>
            <span className="max-sm:hidden">Poker Lab</span>
          </Link>
          <Link href="/consulting" className="transition-colors hover:text-primary">
            <span className="sm:hidden">Case</span>
            <span className="max-sm:hidden">Consulting</span>
          </Link>
        </div>
      </nav>

      <div className="mx-auto w-full max-w-2xl flex-1 px-5 py-10">
        <h1 className="mb-6 font-display text-2xl font-medium uppercase tracking-wing text-primary">
          Search
        </h1>
        <SiteSearch items={items} />
      </div>

      <SiteFooter />
    </Wing>
  );
}
