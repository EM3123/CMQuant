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
  type AnyQuestion,
} from "@/lib/games/anyofthem";

/**
 * Each event is shown as a fraction, so nothing has to be converted before
 * it can be used. The question says "at least one", because "every" and "at
 * least one" are the two words that get swapped most often.
 */
function Events({ question }: { question: AnyQuestion }) {
  return (
    <ul className="w-full max-w-sm divide-y divide-hairline border-y border-hairline text-left">
      {question.events.map((e, i) => (
        <li key={i} className="flex items-baseline justify-between py-2 text-[13px]">
          <span className="text-secondary">Event {i + 1}</span>
          <span className="tabular text-primary">
            {e.num} in {e.den}
          </span>
        </li>
      ))}
    </ul>
  );
}

const GAME: ChoiceGame<AnyQuestion> = {
  name: "Any Of Them",
  code: "ANY",
  storageKey: "cmquant:anyofthem:best",
  challengePath: "/g/any-of-them",
  roundMs: ROUND_MS,
  wrongPenaltyMs: WRONG_PENALTY_MS,
  questionAt,
  optionCount: () => 4,
  validate,
  score,
  difficultyOf: (question) => question.difficulty,

  renderPrompt: (question) => (
    <div className="flex w-full flex-col items-center gap-5">
      <Events question={question} />
      <p className="text-center text-[13px] text-primary">
        The events are independent. What is the probability that at least one of them happens?
        <span className="block text-[11px] text-muted">Give it as a decimal, to three places.</span>
      </p>
    </div>
  ),

  renderOption: (question, index) => (
    <span className="tabular text-xl sm:text-2xl">{question.options[index].toFixed(3)}</span>
  ),

  optionsClassName: "grid w-full max-w-md grid-cols-2 gap-2 sm:grid-cols-4",

  diagnose: (question, chosen) => {
    const key = question.diagnoses[chosen];
    if (!key) return null;
    return { key, label: MISTAKE_LABEL[key], fix: MISTAKE_FIX[key] };
  },

  intro: {
    eyebrow: "Market-making practice / Probability",
    title: "Any Of Them",
    blurb:
      "A handful of independent events, each with its own chance. Work out the chance that at least one of them happens. The four answers offered are the four formulas people reach for by mistake, so a wrong one tells you which one you used.",
    startLabel: "Start",
    hint: "Keys 1 - 4, or tap. A wrong answer costs two seconds.",
    titleClassName: "font-display uppercase tracking-wing",
  },
};

export function AnyOfThemGame() {
  return <ChoiceRun game={GAME} />;
}
