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
  type BookQuestion,
} from "@/lib/games/orderbook";

/**
 * The book as it sits on the screen: asks above the spread, bids below it,
 * best prices nearest the line. The order's size is printed under the book,
 * so the question is about the book and not about how it is laid out.
 */
function Book({ question }: { question: BookQuestion }) {
  const row = (side: "ask" | "bid", level: { price: number; size: number }) => (
    <tr key={`${side}-${level.price}`} className="tabular">
      <td className={`py-1 text-right ${side === "ask" ? "text-data-neg" : "text-data-pos"}`}>{level.price}</td>
      <td className="py-1 text-right text-primary">{level.size}</td>
    </tr>
  );

  return (
    <div className="w-full max-w-xs text-[13px]">
      <div className="grid grid-cols-2 border-b border-hairline pb-1 text-[10px] uppercase tracking-[0.16em] text-secondary">
        <span className="text-right">Price</span>
        <span className="text-right">Lots</span>
      </div>
      <table className="w-full">
        <tbody>
          {[...question.asks].reverse().map((l) => row("ask", l))}
        </tbody>
      </table>
      <div className="my-1 border-t border-hairline-strong" />
      <table className="w-full">
        <tbody>{question.bids.map((l) => row("bid", l))}</tbody>
      </table>
      <p className="mt-3 text-center text-[12px] text-primary">
        A market buy of <span className="tabular">{question.lots}</span> lots.
      </p>
    </div>
  );
}

const GAME: ChoiceGame<BookQuestion> = {
  name: "Order Book",
  code: "BOK",
  storageKey: "cmquant:orderbook:best",
  challengePath: "/g/order-book",
  roundMs: ROUND_MS,
  wrongPenaltyMs: WRONG_PENALTY_MS,
  questionAt,
  optionCount: () => 4,
  validate,
  score,
  difficultyOf: (question) => question.difficulty,

  renderPrompt: (question) => (
    <div className="flex w-full flex-col items-center gap-5">
      <Book question={question} />
      <p className="text-center text-[13px] text-primary">
        What average price per lot does the order pay?
        <span className="block text-[11px] text-muted">
          Prices are in ticks. Two decimals. Each level fills as many lots as it has, then the next level.
        </span>
      </p>
    </div>
  ),

  renderOption: (question, index) => (
    <span className="tabular text-xl sm:text-2xl">{question.options[index].toFixed(2)}</span>
  ),

  optionsClassName: "grid w-full max-w-md grid-cols-2 gap-2 sm:grid-cols-4",

  diagnose: (question, chosen) => {
    const key = question.diagnoses[chosen];
    if (!key) return null;
    return { key, label: MISTAKE_LABEL[key], fix: MISTAKE_FIX[key] };
  },

  intro: {
    eyebrow: "Market-making practice / Order books",
    title: "Order Book",
    blurb:
      "A book of resting orders, and one market order that walks it. Work out what the order actually pays. The best price is only the start; each level gives up only the lots it holds, and then the order moves to the next price.",
    startLabel: "Start",
    hint: "Keys 1 - 4, or tap. A wrong answer costs two seconds.",
    titleClassName: "font-display uppercase tracking-wing",
  },
};

export function OrderBookGame() {
  return <ChoiceRun game={GAME} />;
}
