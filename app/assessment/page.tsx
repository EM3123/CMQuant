import type { Metadata } from "next";
import { Label } from "@/components/Wing";
import { AssessmentShell } from "@/components/assessment/AssessmentShell";
import { MarkdownView } from "@/components/assessment/MarkdownView";
import { readIndex, readModules, withoutTitle } from "@/lib/assessment";

export const metadata: Metadata = {
  title: "Quant Assessment — CMQuant",
  description:
    "Lessons for the six parts of the Optiver online assessment, each with worked examples and practice questions, plus the site games that drill them.",
};

export default function AssessmentPage() {
  return (
    <AssessmentShell active="overview">
      <div className="flex items-baseline justify-between border-b border-hairline-strong pb-2 pt-8">
        <h1 className="font-display text-2xl font-medium uppercase tracking-wing text-primary">Quant Assessment</h1>
        <Label>{readModules().length} lessons</Label>
      </div>

      <div className="mt-8 pb-16">
        <MarkdownView src={withoutTitle(readIndex())} />
      </div>
    </AssessmentShell>
  );
}
