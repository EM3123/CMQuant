"use client";

import { ChoiceRun, type ChoiceGame } from "@/components/game/ChoiceRun";
import {
  questionAt,
  validate,
  score,
  MISTAKE_LABEL,
  MISTAKE_FIX,
  QUESTIONS,
  ROUND_MS,
  WRONG_PENALTY_MS,
  type SprintQuestion,
} from "@/lib/games/eightyineight";

/**
 * A fixed paper on a fixed clock: the round ends at eighty questions or eight
 * minutes, whichever comes first. A wrong answer costs points and no time, so
 * the pace a player practises here is the pace the clock allows.
 */
const GAME: ChoiceGame<SprintQuestion> = {
  name: "80 In 8",
  code: "808",
  storageKey: "cmquant:80in8:best",
  challengePath: "/g/80-in-8",
  roundMs: ROUND_MS,
  wrongPenaltyMs: WRONG_PENALTY_MS,
  maxQuestions: QUESTIONS,
  questionAt,
  optionCount: () => 4,
  validate,
  score,
  difficultyOf: (question) => question.difficulty,

  renderPrompt: (question) => (
    <p className="tabular text-center text-4xl text-primary sm:text-5xl">{question.text}</p>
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
    eyebrow: "Quant Assessment / Arithmetic",
    title: "80 In 8",
    blurb:
      "Eighty mental-arithmetic questions in eight minutes: whole numbers, decimals, fractions and percentages. That is six seconds each, no calculator. The round ends at question eighty or when the clock runs out.",
    startLabel: "Start",
    hint: "Keys 1 - 4, or tap. A wrong answer loses points but no time.",
    timedLabel: "8 minutes",
    titleClassName: "font-display uppercase tracking-wing",
  },
};

export function EightyInEightGame() {
  return <ChoiceRun game={GAME} />;
}
