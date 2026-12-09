import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Label } from "@/components/Wing";
import { AssessmentShell } from "@/components/assessment/AssessmentShell";
import { MarkdownView } from "@/components/assessment/MarkdownView";
import { readModules, withoutTitle } from "@/lib/assessment";

type Props = { params: Promise<{ slug: string }> };

export function generateStaticParams() {
  return readModules().map((m) => ({ slug: m.slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const mod = readModules().find((m) => m.slug === slug);
  if (!mod) return { title: "Quant Assessment — CMQuant" };
  return { title: `${mod.title} — Quant Assessment — CMQuant` };
}

export default async function AssessmentModulePage({ params }: Props) {
  const { slug } = await params;
  const modules = readModules();
  const at = modules.findIndex((m) => m.slug === slug);
  if (at === -1) notFound();

  const mod = modules[at];
  const next = at < modules.length - 1 ? modules[at + 1] : null;

  return (
    <AssessmentShell active={mod.slug}>
      <div className="flex items-baseline justify-between border-b border-hairline-strong pb-2 pt-8">
        <h1 className="font-display text-2xl font-medium uppercase tracking-wing text-primary">{mod.title}</h1>
        <Label>
          Lesson {at + 1} of {modules.length}
        </Label>
      </div>

      <div className="mt-8 pb-10">
        <MarkdownView src={withoutTitle(mod.src)} />
      </div>

      <nav className="flex justify-between gap-4 border-t border-hairline py-6 text-[11px] uppercase tracking-[0.14em]">
        <Link href="/assessment/games" className="text-secondary transition-colors hover:text-primary">
          Practice games
        </Link>
        {next ? (
          <Link href={`/assessment/${next.slug}`} className="text-right text-secondary transition-colors hover:text-primary">
            Next: {next.title} →
          </Link>
        ) : (
          <span />
        )}
      </nav>
    </AssessmentShell>
  );
}
