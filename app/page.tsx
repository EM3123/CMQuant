import Link from "next/link";
import { Wing } from "@/components/Wing";
import { SiteFooter } from "@/components/SiteFooter";
import { Founder } from "@/components/site/Founder";
import { PlaySection } from "@/components/site/PlaySection";
import { ChallengeJump } from "@/components/site/ChallengeJump";
import { ScrollProgress } from "@/components/site/ScrollProgress";
import { HeroDragon } from "@/components/site/HeroDragon";
import { BestCell } from "@/components/game/BestCell";
import { Wordmark } from "@/components/site/Wordmark";
import { AccountLink } from "@/components/account/AccountLink";

/**
 * Three screens: who built it, a game you can play without deciding to, and
 * everything else that exists.
 *
 * The hero is for people arriving at the front door. Anyone arriving on a
 * challenge link never sees it - ChallengeJump hides it before first paint,
 * because a shared link that opens on an introduction is a link nobody plays.
 */

const GAMES = [
  {
    id: "EQZ",
    name: "Equalize",
    skill: "Compare two expressions without computing either",
    href: "/g/equalize",
    storageKey: "cmquant:equalize:best",
    wing: "Comp",
  },
  {
    id: "FLS",
    name: "Flash",
    skill: "Sequential arithmetic, typed, against the clock",
    href: "/g/flash",
    storageKey: "cmquant:flash:best",
    wing: "Comp",
  },
  {
    id: "APX",
    name: "Approx",
    skill: "Estimation, when precision is wasted effort",
    href: "/g/approx",
    storageKey: "cmquant:approx:best",
    wing: "Comp",
  },
  {
    id: "DMD",
    name: "Doomsday",
    skill: "Name the weekday for any date",
    href: "/g/doomsday",
    storageKey: "cmquant:doomsday:best",
    wing: "Comp",
  },
  {
    id: "MTL",
    name: "Memory Tiles",
    skill: "Spatial recall, on a board that keeps growing",
    href: "/g/memory-tiles",
    storageKey: "cmquant:memorytiles:best",
    wing: "Comp",
  },
  {
    id: "POT",
    name: "Pot Odds",
    skill: "Price a call before the clock runs out",
    href: "/g/pot-odds",
    storageKey: "cmquant:potodds:best",
    wing: "Poker Lab",
  },
  {
    id: "OUT",
    name: "Outs",
    skill: "Count the cards that still save the hand",
    href: "/g/outs",
    storageKey: "cmquant:outs:best",
    wing: "Poker Lab",
  },
  {
    id: "CMB",
    name: "Combinatorics",
    skill: "How many ways a hand can still be dealt",
    href: "/g/combinatorics",
    storageKey: "cmquant:combinatorics:best",
    wing: "Poker Lab",
  },
  {
    id: "EQY",
    name: "Equity",
    skill: "Both hands face up, one card to come",
    href: "/g/equity",
    storageKey: "cmquant:equity:best",
    wing: "Poker Lab",
  },
  {
    id: "PKM",
    name: "Poker Minute",
    skill: "Fold or call, graded on the blinds it gave up",
    href: "/g/poker-minute",
    storageKey: "cmquant:pokerminute:best",
    wing: "Poker Lab",
  },
  {
    id: "DST",
    name: "Distribution",
    skill: "Read the shape, name the statistic",
    href: "/g/distribution",
    storageKey: "cmquant:distribution:best",
    wing: "Comp",
  },
  {
    id: "SIG",
    name: "Signal",
    skill: "Find the series that is drifting, not the one with a story",
    href: "/g/signal",
    storageKey: "cmquant:signal:best",
    wing: "Comp",
  },
  {
    id: "MKT",
    name: "Market Size",
    skill: "Chain a decomposition without dropping a line",
    href: "/g/market-size",
    storageKey: "cmquant:marketsize:best",
    wing: "Consulting",
  },
  {
    id: "BRK",
    name: "Breakeven",
    skill: "Cups a month before the losses stop",
    href: "/g/breakeven",
    storageKey: "cmquant:breakeven:best",
    wing: "Consulting",
  },
  {
    id: "CAP",
    name: "Cap Rate",
    skill: "Net operating income over the cap rate",
    href: "/g/cap-rate",
    storageKey: "cmquant:caprate:best",
    wing: "Consulting",
  },
  {
    id: "NXT",
    name: "Next Term",
    skill: "Find the rule in a number sequence and give the next term",
    href: "/g/next-term",
    storageKey: "cmquant:nextterm:best",
    wing: "Quant",
  },
  {
    id: "ODD",
    name: "Quick Odds",
    skill: "Mixed probability: dice, cards, coins, conditionals, best-of series",
    href: "/g/quick-odds",
    storageKey: "cmquant:quickodds:best",
    wing: "Quant",
  },
  {
    id: "RNK",
    name: "Rank It",
    skill: "Put four outcomes in order from most likely to least likely",
    href: "/g/rank-it",
    storageKey: "cmquant:rankit:best",
    wing: "Quant",
  },
  {
    id: "808",
    name: "80 In 8",
    skill: "Eighty mental-arithmetic questions in eight minutes, no calculator",
    href: "/g/80-in-8",
    storageKey: "cmquant:80in8:best",
    wing: "Quant",
  },
  {
    id: "ANY",
    name: "Any Of Them",
    skill: "The chance that at least one of several independent events happens",
    href: "/g/any-of-them",
    storageKey: "cmquant:anyofthem:best",
    wing: "Consulting",
  },
  {
    id: "BOK",
    name: "Order Book",
    skill: "What a market order actually pays as it walks the book",
    href: "/g/order-book",
    storageKey: "cmquant:orderbook:best",
    wing: "Consulting",
  },
];

// Counted, never typed. The heading read "Seven games" over a table of
// seven while ten were live, because a number written in prose does not
// change when somebody appends to an array.
const COMP_COUNT = GAMES.filter((g) => g.wing === "Comp").length;
const POKER_COUNT = GAMES.filter((g) => g.wing === "Poker Lab").length;
const CASE_COUNT = GAMES.filter((g) => g.wing === "Consulting").length;
const QUANT_COUNT = GAMES.filter((g) => g.wing === "Quant").length;

export default function Home() {
  return (
    <Wing wing="comp" scroll sky="live">
      <ChallengeJump />
      <ScrollProgress />

      <nav className="sticky top-0 z-30 flex shrink-0 items-center justify-between gap-3 border-b border-hairline bg-surface/85 px-4 py-2 backdrop-blur-md">
        <Wordmark href={null} />
        <div className="flex items-center gap-3 whitespace-nowrap text-[10px] uppercase tracking-[0.12em] text-secondary sm:gap-5 sm:tracking-[0.18em]">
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
          <Link href="/assessment" className="transition-colors hover:text-primary">
            Quant
          </Link>
          <Link href="/consulting" className="transition-colors hover:text-primary">
            <span className="sm:hidden">Case</span>
            <span className="max-sm:hidden">Consulting</span>
          </Link>
          <Link href="/firm" className="transition-colors hover:text-primary">
            <span className="sm:hidden">Firm</span>
            <span className="max-sm:hidden">My Firm</span>
          </Link>
          {/* Wide screens only: the phone nav is already full, and the footer
              carries the same link on every page. */}
          <Link href="/search" className="transition-colors hover:text-primary max-sm:hidden">
            Search
          </Link>
          <AccountLink />
        </div>
      </nav>

      {/* ---------------------------------------------------------------- */}
      {/* 1. Who built it                                                   */}
      {/* ---------------------------------------------------------------- */}
      <section
        data-hero
        className="relative isolate flex min-h-[calc(100dvh-2.5rem)] flex-col items-center justify-center px-6 py-16 text-center"
      >
        <HeroDragon />
        <span className="text-[10px] uppercase tracking-[0.3em] text-secondary">
          Computational Mathematics
        </span>
        <h1 className="mt-6">
          <Wordmark size="xl" href={null} />
        </h1>
        <p className="mt-7 max-w-xl text-base leading-relaxed text-secondary">
          Sixty-second games for mental arithmetic, estimation and
          probability. Every run has a seed, so you can hand somebody the exact
          questions you played and find out who is faster.
        </p>

        <div className="mt-14 flex items-start justify-center">
          <Founder
            name="Edmund Michalski"
            role="Runtime, design system, daily"
            linkedin="https://www.linkedin.com/in/edmund-michalski-72b972411/"
            photo="/team/edmund.jpg"
          />
        </div>

        <a
          href="#play"
          className="mt-16 flex flex-col items-center gap-2 text-[10px] uppercase tracking-[0.3em] text-secondary transition-colors hover:text-accent-ink"
        >
          Play now
          <span aria-hidden className="text-base">
            ↓
          </span>
        </a>
      </section>

      {/* ---------------------------------------------------------------- */}
      {/* 2. The game, right there                                          */}
      {/* ---------------------------------------------------------------- */}
      <section id="play" className="border-t border-hairline">
        <PlaySection />
      </section>

      {/* ---------------------------------------------------------------- */}
      {/* 3. Everything else                                                */}
      {/* ---------------------------------------------------------------- */}
      <section id="games" className="border-t border-hairline px-4 py-20">
        <div className="mx-auto w-full max-w-3xl">
          <h2 className="font-display text-3xl font-semibold tracking-tight">
            {GAMES.length} games
          </h2>
          <p className="mt-4 max-w-xl text-sm leading-relaxed text-secondary">
            {COMP_COUNT} in Comp for arithmetic and recall. {POKER_COUNT} in Poker
            Lab, where the same probability is attached to a decision.{" "}
            {CASE_COUNT} in Consulting, where the question is too big to answer
            until you break it up. {QUANT_COUNT} in Quant, drilling the question
            formats of the Optiver online assessment.
          </p>

          <div className="mt-10 text-xs">
            <div className="grid grid-cols-[1fr_3.5rem_5rem] gap-x-3 border-b border-hairline py-2 text-secondary sm:grid-cols-[3.5rem_1fr_5rem_5.5rem]">
              <span className="hidden sm:block">ID</span>
              <span>Game</span>
              <span className="text-right">Best</span>
              <span className="text-right">Wing</span>
            </div>

            {GAMES.map((game) => (
              <Link key={game.id} href={game.href} className="block">
                    <div className="group grid grid-cols-[1fr_3.5rem_5rem] items-baseline gap-x-3 border-b border-hairline py-3 hover:bg-accent/10 sm:grid-cols-[3.5rem_1fr_5rem_5.5rem]">
                      <span className="tabular hidden text-muted sm:block">{game.id}</span>
                      <span>
                        <span className="text-primary transition-colors group-hover:text-accent-ink">
                          {game.name}
                        </span>
                        <span className="mt-0.5 block text-muted sm:ml-3 sm:mt-0 sm:inline">
                          {game.skill}
                        </span>
                      </span>
                      <span className="text-right text-primary">
                        <BestCell storageKey={game.storageKey} />
                      </span>
                      <span
                        className={`text-right ${
                          game.wing === "Poker Lab" ? "text-rare" : "text-muted"
                        }`}
                      >
                        {game.wing}
                      </span>
                    </div>
                  </Link>
              ))}
          </div>

          <div className="mt-10 flex flex-wrap gap-3">
            <Link
              href="/daily"
              className="border border-hairline-strong px-7 py-3 text-xs uppercase tracking-[0.18em] text-primary transition-colors hover:border-accent-ink hover:text-accent-ink"
            >
              Today&apos;s challenge
            </Link>
            <Link
              href="/poker"
              className="border border-hairline px-7 py-3 text-xs uppercase tracking-[0.18em] text-secondary transition-colors hover:border-rare hover:text-rare"
            >
              Poker Lab
            </Link>
            <Link
              href="/consulting"
              className="border border-hairline px-7 py-3 text-xs uppercase tracking-[0.18em] text-secondary transition-colors hover:border-rare hover:text-rare"
            >
              Consulting
            </Link>
          </div>
        </div>
      </section>

      <SiteFooter />
    </Wing>
  );
}
