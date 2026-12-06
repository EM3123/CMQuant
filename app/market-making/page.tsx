import type { Metadata } from "next";
import Link from "next/link";
import { Wing, Label } from "@/components/Wing";
import { SiteFooter } from "@/components/SiteFooter";
import { Wordmark } from "@/components/site/Wordmark";

export const metadata: Metadata = {
  title: "Market-making practice — CMQuant",
  description:
    "Sixty-second practice on the probability and order-book arithmetic that market-making interviews lean on. Original items, not any firm's test.",
};

/**
 * Practice for the arithmetic behind market-making questions. The items here
 * are original, generated from seeds, and checked by tests that work the
 * answer out a second way. Nothing on this page is an assessment, a leaked
 * question, or a statement from any firm.
 */
const ZONE = [
  {
    href: "/g/any-of-them",
    name: "Any Of Them",
    skill: "The chance that at least one of several independent events happens",
  },
  {
    href: "/g/order-book",
    name: "Order Book",
    skill: "What a market order actually pays as it walks the book",
  },
];

export default function MarketMakingPage() {
  return (
    <Wing wing="consult" scroll>
      <header className="flex shrink-0 items-center justify-between gap-3 border-b border-hairline-strong px-3 py-2">
        <div className="flex items-baseline gap-4">
          <Wordmark />
          <Label className="max-sm:hidden">Practice / Market-making</Label>
        </div>
        <div className="flex items-center gap-5 whitespace-nowrap text-[10px] uppercase tracking-[0.18em] text-secondary">
          <Link href="/consulting" className="transition-colors hover:text-primary">
            Consulting
          </Link>
          <Link href="/daily" className="text-rare transition-colors hover:text-primary">
            Daily
          </Link>
        </div>
      </header>

      <main className="mx-auto w-full max-w-3xl px-3">
        <div className="flex items-baseline justify-between border-b border-hairline-strong pb-2 pt-8">
          <h1 className="font-display text-2xl font-medium uppercase tracking-wing text-primary">
            Market-making practice
          </h1>
          <Label>{ZONE.length} drills</Label>
        </div>

        <p className="px-0 pt-4 text-[13px] leading-relaxed text-secondary">
          Quick arithmetic on the ideas market-making questions lean on: independent chances, and the price an order
          actually fills at. Every item is generated from a seed, and its answer is checked by a second method in the
          test suite. Nothing here is a firm&apos;s assessment, and nothing here is a statement from any firm.
        </p>

        <ul className="mt-6 divide-y divide-hairline border-y border-hairline">
          {ZONE.map((z) => (
            <li key={z.href}>
              <Link href={z.href} className="group block px-3 py-5 hover:bg-accent/10">
                <span className="text-primary transition-colors group-hover:text-accent-ink">{z.name}</span>
                <span className="mt-0.5 block text-[12px] text-muted">{z.skill}</span>
              </Link>
            </li>
          ))}
        </ul>

        <p className="px-0 py-6 text-[11px] leading-relaxed text-muted">
          Practice only. Bests are stored in this browser unless you are signed in.
        </p>
      </main>

      <SiteFooter />
    </Wing>
  );
}
