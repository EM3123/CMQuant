"use client";

import { ChoiceRun, type ChoiceGame } from "@/components/game/ChoiceRun";
import {
  questionAt,
  validate,
  score,
  LETTERS,
  MISTAKE_LABEL,
  MISTAKE_FIX,
  ROUND_MS,
  WRONG_PENALTY_MS,
  type RankItQuestion,
} from "@/lib/games/rankit";

/**
 * The four outcomes are lettered and listed in the order they were drawn,
 * which carries no information. Each answer is a whole order, most likely
 * first, so a solver has to settle every pair rather than spot one extreme.
 */
function Outcomes({ question }: { question: RankItQuestion }) {
  return (
    <ul className="w-full max-w-md divide-y divide-hairline border-y border-hairline text-left">
      {question.events.map((e, i) => (
        <li key={e.id} className="flex items-baseline gap-3 py-2 text-[13px]">
          <span className="tabular w-4 shrink-0 text-accent-ink">{LETTERS[i]}</span>
          <span className="text-primary">{e.text}</span>
        </li>
      ))}
    </ul>
  );
}

const GAME: ChoiceGame<RankItQuestion> = {
  name: "Rank It",
  code: "RNK",
  storageKey: "cmquant:rankit:best",
  challengePath: "/g/rank-it",
  roundMs: ROUND_MS,
  wrongPenaltyMs: WRONG_PENALTY_MS,
  questionAt,
  optionCount: () => 4,
  validate,
  score,
  difficultyOf: (question) => question.difficulty,

  renderPrompt: (question) => (
    <div className="flex w-full flex-col items-center gap-4">
      <p className="max-w-md text-center text-[14px] leading-relaxed text-primary">
        {question.setup}
        <span className="block text-[12px] text-secondary">Which order runs from most likely to least likely?</span>
      </p>
      <Outcomes question={question} />
    </div>
  ),

  renderOption: (question, index) => (
    <span className="tabular flex gap-3 text-lg sm:text-xl">
      {question.options[index].map((event, place) => (
        <span key={place}>{LETTERS[event]}</span>
      ))}
    </span>
  ),

  optionsClassName: "grid w-full max-w-md grid-cols-2 gap-2",

  diagnose: (question, chosen) => {
    const key = question.diagnoses[chosen];
    if (!key) return null;
    return { key, label: MISTAKE_LABEL[key], fix: MISTAKE_FIX[key] };
  },

  intro: {
    eyebrow: "Quant Assessment / Ranking",
    title: "Rank It",
    blurb:
      "A scenario and four outcomes. Choose the order that runs from most likely to least likely. Early questions keep the outcomes well apart. Later ones put them close together, where only counting settles it.",
    startLabel: "Start",
    hint: "Keys 1 - 4, or tap. A wrong answer costs five seconds.",
    timedLabel: "3 minutes",
    learnHref: "/assessment/03-likelihood-list",
    titleClassName: "font-display uppercase tracking-wing",
  },
};

export function RankItGame() {
  return <ChoiceRun game={GAME} />;
}
