import type { ReactNode } from "react";
import Link from "next/link";
import { Wing, Label } from "@/components/Wing";
import { SiteFooter } from "@/components/SiteFooter";
import { Wordmark } from "@/components/site/Wordmark";
import { readModules } from "@/lib/assessment";

/**
 * The frame every Quant Assessment page shares: the header, then one tab per
 * test game, with an overview tab before them and the practice games after.
 * Server-only, because the tab list is read from the module files.
 */
export function AssessmentShell({ active, children }: { active: string; children: ReactNode }) {
  const tabs = [
    { key: "overview", href: "/assessment", label: "Overview" },
    ...readModules().map((m) => ({ key: m.slug, href: `/assessment/${m.slug}`, label: m.title })),
    { key: "games", href: "/assessment/games", label: "Games" },
  ];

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
        </div>
      </header>

      <nav aria-label="Quant Assessment sections" className="border-b border-hairline">
        <ul className="mx-auto flex w-full max-w-3xl overflow-x-auto px-1">
          {tabs.map((t) => {
            const on = t.key === active;
            return (
              <li key={t.key} className="shrink-0">
                <Link
                  href={t.href}
                  aria-current={on ? "page" : undefined}
                  className={`block border-b-2 px-2 py-2.5 text-[10px] uppercase tracking-[0.14em] whitespace-nowrap transition-colors ${
                    on ? "border-accent text-primary" : "border-transparent text-secondary hover:text-primary"
                  }`}
                >
                  {t.label}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>

      <main className="mx-auto w-full max-w-3xl px-3">{children}</main>

      <SiteFooter />
    </Wing>
  );
}
