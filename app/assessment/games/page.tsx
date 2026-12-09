import type { Metadata } from "next";
import Link from "next/link";
import { Label } from "@/components/Wing";
import { AssessmentShell } from "@/components/assessment/AssessmentShell";

export const metadata: Metadata = {
  title: "Practice games — Quant Assessment — CMQuant",
  description: "The site's timed games, grouped by the part of the Optiver online assessment they help with.",
};

/**
 * The site's own timed games, grouped by the test part they help with. Every
 * game here is original and seeded; none copies a question from the real test.
 * Where the site has nothing close, the group says so instead of stretching.
 * A game with a `length` is a longer drill in the style of that part.
 */
type Game = { name: string; href: string; why: string; length?: string };

const GROUPS: { part: string; lesson: string; note?: string; games: Game[] }[] = [
  {
    part: "Beat The Odds",
    lesson: "/assessment/01-beat-the-odds",
    games: [
      {
        name: "Quick Odds",
        href: "/g/quick-odds",
        why: "Mixed probability multiple choice: dice, cards, at least one, given that, which coin, best-of series",
        length: "3 min",
      },
      { name: "Any Of Them", href: "/g/any-of-them", why: "The chance that at least one thing happens: the complement trick" },
      { name: "Combinatorics", href: "/g/combinatorics", why: "Counting how many ways something can happen" },
      { name: "Pot Odds", href: "/g/pot-odds", why: "Turning a payout into the win chance that makes a bet fair" },
    ],
  },
  {
    part: "NumberLogic",
    lesson: "/assessment/02-numberlogic",
    games: [
      {
        name: "Next Term",
        href: "/g/next-term",
        why: "Find the rule in a sequence and give the next number: eight rule families",
        length: "3 min",
      },
      {
        name: "80 In 8",
        href: "/g/80-in-8",
        why: "Arithmetic speed: eighty questions in eight minutes on whole numbers, decimals, fractions, percentages",
        length: "8 min",
      },
      { name: "Flash", href: "/g/flash", why: "Fast mental arithmetic with no calculator" },
      { name: "Equalize", href: "/g/equalize", why: "Comparing two expressions without working both out" },
    ],
  },
  {
    part: "Likelihood-List",
    lesson: "/assessment/03-likelihood-list",
    games: [
      {
        name: "Rank It",
        href: "/g/rank-it",
        why: "Four outcomes, pick the order from most likely to least likely",
        length: "3 min",
      },
      { name: "Any Of Them", href: "/g/any-of-them", why: "Rough chances of combined events, fast" },
      { name: "Distribution", href: "/g/distribution", why: "Reading how spread out a result is" },
    ],
  },
  {
    part: "Intervals",
    lesson: "/assessment/04-intervals",
    note: "No site game asks for a low and a high number yet. Use the practice questions in the lesson for that; these train the estimating underneath it.",
    games: [
      { name: "Approx", href: "/g/approx", why: "Estimating quickly when an exact answer is not needed" },
      { name: "Market Size", href: "/g/market-size", why: "Building an estimate from a chain of factors" },
    ],
  },
  {
    part: "Order Books",
    lesson: "/assessment/05-orderbooks",
    games: [{ name: "Order Book", href: "/g/order-book", why: "What a market order actually pays as it walks the book" }],
  },
  {
    part: "ZAP-N",
    lesson: "/assessment/06-zap-n",
    note: "The real games are not public, so nothing here copies them. These are general warm-ups for memory and speed.",
    games: [
      { name: "Memory Tiles", href: "/g/memory-tiles", why: "Holding a growing pattern in memory" },
      { name: "Flash", href: "/g/flash", why: "Staying accurate at speed" },
    ],
  },
];

export default function AssessmentGamesPage() {
  return (
    <AssessmentShell active="games">
      <div className="flex items-baseline justify-between border-b border-hairline-strong pb-2 pt-8">
        <h1 className="font-display text-2xl font-medium uppercase tracking-wing text-primary">Practice games</h1>
        <Label>Timed, original questions</Label>
      </div>

      <p className="pt-4 text-[13px] leading-relaxed text-secondary">
        Read a lesson, try its practice questions, then use these for timed reps. The three-minute games are built in
        the question style of that test part. 80 In 8 is a separate arithmetic sprint, not one of the six parts. The
        rest are sixty-second rounds. Every question is original, so you are practising the skill, not memorising
        answers.
      </p>

      <div className="space-y-10 pb-16 pt-8">
        {GROUPS.map((g) => (
          <section key={g.part}>
            <div className="flex items-baseline justify-between border-b border-hairline-strong pb-2">
              <h2 className="font-display text-xl font-medium uppercase tracking-wing text-primary">{g.part}</h2>
              <Link
                href={g.lesson}
                className="text-[10px] uppercase tracking-[0.16em] text-secondary transition-colors hover:text-primary"
              >
                Lesson
              </Link>
            </div>
            {g.note ? <p className="pt-3 text-[12px] leading-relaxed text-muted">{g.note}</p> : null}
            <ul className="mt-2 divide-y divide-hairline">
              {g.games.map((game) => (
                <li key={game.href}>
                  <Link href={game.href} className="group block px-3 py-4 hover:bg-accent/10">
                    <span className="flex items-baseline justify-between gap-3">
                      <span className="text-primary transition-colors group-hover:text-accent-ink">{game.name}</span>
                      <span className="tabular shrink-0 text-[10px] uppercase tracking-[0.16em] text-muted">
                        {game.length ?? "60 sec"}
                      </span>
                    </span>
                    <span className="mt-0.5 block text-[12px] text-muted">{game.why}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
    </AssessmentShell>
  );
}
