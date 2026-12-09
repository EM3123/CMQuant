import type { Metadata } from "next";
import Link from "next/link";
import { Wing, Label } from "@/components/Wing";
import { SiteFooter } from "@/components/SiteFooter";
import { Wordmark } from "@/components/site/Wordmark";
import { MarkdownView } from "@/components/assessment/MarkdownView";
import { readIndex, readModules, withoutTitle } from "@/lib/assessment";

export const metadata: Metadata = {
  title: "Quant Assessment — CMQuant",
  description:
    "Study modules for the Optiver practice set: probability, number sequences, intervals and order books. Written for study, with the sources graded.",
};

export default function AssessmentPage() {
  const modules = readModules();
  const index = withoutTitle(readIndex());

  return (
    <Wing wing="consult" scroll>
      <header className="flex shrink-0 items-center justify-between gap-3 border-b border-hairline-strong px-3 py-2">
        <div className="flex items-baseline gap-4">
          <Wordmark />
          <Label className="max-sm:hidden">Consulting / Quant Assessment</Label>
        </div>
        <div className="flex items-center gap-5 whitespace-nowrap text-[10px] uppercase tracking-[0.18em] text-secondary">
          <Link href="/consulting" className="transition-colors hover:text-primary">
            Consulting
          </Link>
          <Link href="/market-making" className="transition-colors hover:text-primary">
            Practice
          </Link>
        </div>
      </header>

      <main className="mx-auto w-full max-w-3xl px-3">
        <div className="flex items-baseline justify-between border-b border-hairline-strong pb-2 pt-8">
          <h1 className="font-display text-2xl font-medium uppercase tracking-wing text-primary">Quant Assessment</h1>
          <Label>{modules.length} modules</Label>
        </div>

        <ul className="mt-6 divide-y divide-hairline border-y border-hairline">
          {modules.map((m) => (
            <li key={m.slug}>
              <Link href={`/assessment/${m.slug}`} className="group block px-3 py-5 hover:bg-accent/10">
                <span className="text-primary transition-colors group-hover:text-accent-ink">{m.title}</span>
              </Link>
            </li>
          ))}
        </ul>

        <div className="mt-10 pb-16">
          <MarkdownView src={index} />
        </div>
      </main>

      <SiteFooter />
    </Wing>
  );
}
