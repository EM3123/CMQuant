"use client";

import { ChoiceRun, type ChoiceGame } from "@/components/game/ChoiceRun";
import {
  questionAt,
  validate,
  score,
  MISTAKE_LABEL,
  MISTAKE_FIX,
  ROUND_MS,
  WRONG_PENALTY_MS,
  type QuickOddsQuestion,
} from "@/lib/games/quickodds";

/**
 * The question is a sentence, so it is set as prose at reading size. The
 * options are fractions, as they are on a multiple-choice probability test,
 * and a wrong one names the slip that produces it.
 */
const GAME: ChoiceGame<QuickOddsQuestion> = {
  name: "Quick Odds",
  code: "ODD",
  storageKey: "cmquant:quickodds:best",
  challengePath: "/g/quick-odds",
  roundMs: ROUND_MS,
  wrongPenaltyMs: WRONG_PENALTY_MS,
  questionAt,
  optionCount: () => 4,
  validate,
  score,
  difficultyOf: (question) => question.difficulty,

  renderPrompt: (question) => (
    <p className="max-w-lg text-center text-[15px] leading-relaxed text-primary sm:text-base">{question.text}</p>
  ),

  renderOption: (question, index) => (
    <span className="tabular text-xl sm:text-2xl">{question.labels[index]}</span>
  ),

  optionsClassName: "grid w-full max-w-md grid-cols-2 gap-2 sm:grid-cols-4",

  diagnose: (question, chosen) => {
    const key = question.diagnoses[chosen];
    if (!key) return null;
    return { key, label: MISTAKE_LABEL[key], fix: MISTAKE_FIX[key] };
  },

  intro: {
    eyebrow: "Quant Assessment / Probability",
    title: "Quick Odds",
    blurb:
      "Mixed probability questions against the clock: dice totals, cards, at least one, given that, which coin, committees, best-of series and keep-or-reroll. Each wrong option is a named slip, so a miss tells you which one you made.",
    startLabel: "Start",
    hint: "Keys 1 - 4, or tap. A wrong answer costs five seconds.",
    timedLabel: "3 minutes",
    learnHref: "/assessment/01-beat-the-odds",
    titleClassName: "font-display uppercase tracking-wing",
  },
};

export function QuickOddsGame() {
  return <ChoiceRun game={GAME} />;
}
