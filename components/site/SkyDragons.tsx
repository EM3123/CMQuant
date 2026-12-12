import type { CSSProperties } from "react";
import {
  FIRE_COLS,
  FIRE_CORE,
  FIRE_OUTER,
  FIRE_ROWS,
  LAND_COLS,
  LAND_FAR,
  LAND_NEAR,
  SKY_EYES,
  SKY_FRAMES,
  SKY_MOUTH,
  SKY_ROWS,
  SKY_STARS,
} from "@/components/site/skyDragonFrames";

/**
 * The backdrop behind every page: castles along the horizon, a field of faint
 * stars, two dragons of different sizes trading fire across the top of the
 * screen, and smaller ones crossing in the distance.
 *
 * It never gets in the way of a game:
 * - it is fixed behind the content (`-z-10`), takes no pointer events, is
 *   hidden from assistive tech, and cannot scroll or widen the page;
 * - on game routes it is `still` - the same scene as a single frozen frame,
 *   dimmer still, so nothing moves while a round runs (AGENTS.md);
 * - it is all CSS. Each animation is a stepped or eased keyframe on a
 *   transform or opacity, so the server sends plain text and the browser
 *   runs no script. Reduced motion freezes it the same way `still` does.
 *
 * Text comes from scripts/build-sky-dragon.py. Every multi-frame sprite is
 * one block of stacked frames behind a one-frame window; a `steps()` keyframe
 * moves the block a whole frame at a time.
 */

const LINE = 1.2; // em per row: JetBrains Mono is 0.6em wide, so a cell is exactly 1:2

function Stack({
  frames,
  rows,
  stillFrame,
  duration,
  className = "",
  eyes,
}: {
  frames: readonly (readonly string[])[];
  rows: number;
  stillFrame: number;
  duration: number;
  className?: string;
  eyes?: readonly (readonly [number, number])[];
}) {
  const n = frames.length;
  const text = frames.map((rowsOfFrame, f) =>
    rowsOfFrame.map((row, r) => {
      const end = f === n - 1 && r === rowsOfFrame.length - 1 ? "" : "\n";
      const eye = eyes?.[f];
      if (!eye || eye[1] !== r) return row + end;
      const padded = row.padEnd(eye[0] + 1);
      return (
        <span key={`${f}-${r}`}>
          {padded.slice(0, eye[0])}
          <span className="text-accent-ink">{padded[eye[0]]}</span>
          {padded.slice(eye[0] + 1) + end}
        </span>
      );
    }),
  );
  return (
    <div className="overflow-hidden" style={{ height: `${rows * LINE}em` }}>
      {/* A div with white-space: pre, not a <pre>: the HTML parser drops a
          <pre>'s leading newline, frames start with blank rows, and the server
          and client text would stop matching. The height is pinned because a
          blank last row adds no line box. */}
      <div
        className={`sky-flap whitespace-pre ${className}`}
        style={{
          lineHeight: `${LINE}em`,
          height: `${n * rows * LINE}em`,
          transform: `translateY(-${(stillFrame * 100) / n}%)`,
          animationDuration: `${duration}s`,
          animationTimingFunction: `steps(${n})`,
        }}
      >
        {text}
      </div>
    </div>
  );
}

function Dragon({ stillFrame, flap }: { stillFrame: number; flap: number }) {
  return (
    <Stack frames={SKY_FRAMES} rows={SKY_ROWS} eyes={SKY_EYES} stillFrame={stillFrame} duration={flap} />
  );
}

/** A breath of fire at the dragon's mouth: red flame round a gold core. */
function Fire({ delay, lit }: { delay: number; lit: boolean }) {
  return (
    <div
      className="sky-breath absolute origin-left"
      style={{
        left: `${SKY_MOUTH[0] * 0.6}em`,
        top: `${(SKY_MOUTH[1] - FIRE_ROWS / 2) * LINE}em`,
        width: `${FIRE_COLS * 0.6}em`,
        opacity: lit ? 1 : 0,
        animationDelay: `${delay}s`,
      }}
    >
      <div className="absolute inset-0 text-scots-rose">
        <Stack frames={FIRE_OUTER} rows={FIRE_ROWS} stillFrame={2} duration={0.56} />
      </div>
      <div className="absolute inset-0 text-gold-leaf">
        <Stack frames={FIRE_CORE} rows={FIRE_ROWS} stillFrame={2} duration={0.56} />
      </div>
    </div>
  );
}

/**
 * One of the two duellists. Both run the same 12-second duel keyframe in
 * their own facing; the second is mirrored and half a cycle behind, so they
 * take turns: wind back, lunge, breathe fire - and the other recoils.
 */
function Duellist({
  place,
  size,
  opacity,
  mirror,
  delay,
  stillFrame,
  lit,
}: {
  place: CSSProperties;
  size: string;
  opacity: number;
  mirror?: boolean;
  delay: number;
  stillFrame: number;
  lit: boolean;
}) {
  return (
    <div className="absolute w-max" style={{ ...place, fontSize: size, opacity }}>
      <div style={{ transform: mirror ? "scaleX(-1)" : undefined }}>
        <div className="sky-duel" style={{ animationDelay: `${delay}s` }}>
          <div className="sky-bob relative" style={{ animationDelay: `${delay / 3}s` }}>
            <Dragon stillFrame={stillFrame} flap={mirror ? 1.05 : 1.25} />
            <Fire delay={delay} lit={lit} />
          </div>
        </div>
      </div>
    </div>
  );
}

type Crossing = {
  top: string;
  size: string;
  opacity: number;
  cross: number;
  delay: number;
  leftward?: boolean;
  rest: string;
};

const CROSSINGS: Crossing[] = [
  { top: "30%", size: "3.5px", opacity: 0.08, cross: 110, delay: -40, rest: "12vw" },
  { top: "46%", size: "2.5px", opacity: 0.06, cross: 140, delay: -95, leftward: true, rest: "72vw" },
];

export function SkyDragons({ mode = "still" }: { mode?: "live" | "still" }) {
  const still = mode === "still";
  return (
    <div
      aria-hidden
      data-sky-still={still || undefined}
      className="pointer-events-none fixed inset-0 -z-10 overflow-hidden select-none font-numeric text-primary"
      style={{ opacity: still ? 0.7 : 1 }}
    >
      <div className="absolute inset-0 text-[10px] opacity-[0.16]">
        {SKY_STARS.map((s, i) => (
          <span
            key={i}
            className="sky-star absolute leading-none"
            style={{
              left: `${s.x}%`,
              top: `${s.y * 0.7}%`,
              animationDuration: `${s.dur}s`,
              animationDelay: `${s.delay}s`,
            }}
          >
            {s.ch}
          </span>
        ))}
      </div>

      {/* The horizon. Sized so the whole range spans a wide screen and is
          cropped at the sides on a narrow one, never squeezed. */}
      <div
        className="absolute bottom-0 left-1/2 -translate-x-1/2 whitespace-pre"
        style={{
          fontSize: `clamp(3.5px, calc(100vw / ${LAND_COLS * 0.6}), 7px)`,
          lineHeight: `${LINE}em`,
        }}
      >
        <div className="absolute inset-0 opacity-[0.05]">{LAND_FAR}</div>
        <div className="opacity-[0.09]">{LAND_NEAR}</div>
      </div>

      {CROSSINGS.map((c, i) => (
        <div
          key={i}
          className="sky-flight absolute left-0 w-max"
          style={{
            top: c.top,
            fontSize: c.size,
            opacity: c.opacity,
            transform: `translateX(${c.rest})`,
            animationDuration: `${c.cross}s`,
            animationDelay: `${c.delay}s`,
            animationDirection: c.leftward ? "reverse" : "normal",
          }}
        >
          <div className="sky-bob" style={{ animationDelay: `${i * -1.7}s` }}>
            <div style={{ transform: c.leftward ? "scaleX(-1)" : undefined }}>
              <Dragon stillFrame={i * 5} flap={1.15 + i * 0.2} />
            </div>
          </div>
        </div>
      ))}

      <Duellist
        place={{ left: "22vw", top: "7vh" }}
        size="clamp(3px, 0.55vw, 8px)"
        opacity={0.11}
        delay={0}
        stillFrame={2}
        lit
      />
      <Duellist
        place={{ right: "24vw", top: "3vh" }}
        size="clamp(2.5px, 0.4vw, 6px)"
        opacity={0.09}
        mirror
        delay={-6}
        stillFrame={7}
        lit={false}
      />
    </div>
  );
}
