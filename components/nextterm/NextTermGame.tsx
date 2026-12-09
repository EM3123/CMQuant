"use client";

import { ChoiceRun, type ChoiceGame } from "@/components/game/ChoiceRun";
import {
  questionAt,
  validate,
  score,
  label,
  MISTAKE_LABEL,
  MISTAKE_FIX,
  ROUND_MS,
  WRONG_PENALTY_MS,
  type NextTermQuestion,
} from "@/lib/games/nextterm";

/**
 * The list is shown on one line that wraps, with the missing term as a
 * question mark in the same size as the numbers. Nothing about the layout
 * hints at the rule: a zig-zag is not drawn on two rows, because splitting it
 * is the skill.
 */
const GAME: ChoiceGame<NextTermQuestion> = {
  name: "Next Term",
  code: "NXT",
  storageKey: "cmquant:nextterm:best",
  challengePath: "/g/next-term",
  roundMs: ROUND_MS,
  wrongPenaltyMs: WRONG_PENALTY_MS,
  questionAt,
  optionCount: () => 4,
  validate,
  score,
  difficultyOf: (question) => question.difficulty,

  renderPrompt: (question) => (
    <div className="flex w-full flex-col items-center gap-5">
      <p className="tabular flex max-w-xl flex-wrap items-baseline justify-center gap-x-4 gap-y-2 text-2xl text-primary sm:text-3xl">
        {question.shown.map((v, i) => (
          <span key={i}>{label(v)}</span>
        ))}
        <span className="text-accent-ink">?</span>
      </p>
      <p className="text-center text-[13px] text-secondary">Which number comes next?</p>
    </div>
  ),

  renderOption: (question, index) => (
    <span className="tabular text-xl sm:text-2xl">{label(question.options[index])}</span>
  ),

  optionsClassName: "grid w-full max-w-md grid-cols-2 gap-2 sm:grid-cols-4",

  diagnose: (question, chosen) => {
    const key = question.diagnoses[chosen];
    if (!key) return null;
    return { key, label: MISTAKE_LABEL[key], fix: MISTAKE_FIX[key] };
  },

  intro: {
    eyebrow: "Quant Assessment / Sequences",
    title: "Next Term",
    blurb:
      "A list of numbers made by a hidden rule. Pick the number that comes next. The rules get harder with each question: steady steps first, then growing gaps, squares, zig-zags and lists built from their own earlier terms.",
    startLabel: "Start",
    hint: "Keys 1 - 4, or tap. A wrong answer costs five seconds.",
    timedLabel: "3 minutes",
    learnHref: "/assessment/02-numberlogic",
    titleClassName: "font-display uppercase tracking-wing",
  },
};

export function NextTermGame() {
  return <ChoiceRun game={GAME} />;
}
