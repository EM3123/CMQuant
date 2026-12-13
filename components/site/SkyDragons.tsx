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
 * stars, two dragons of different sizes circling each other and trading fire
 * across the top of the screen, and smaller ones crossing in the distance.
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
function Fire({ delay, lit, strength }: { delay: number; lit: boolean; strength: number }) {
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
      {/* The fire is the one loud thing in the scene, so it carries its own
          strength rather than the dragon's: at the dragon's it cannot be seen. */}
      <div
        className="absolute inset-0 origin-left"
        style={{ opacity: strength, transform: "scale(1.45)" }}
      >
        <div className="absolute inset-0 text-scots-rose">
          <Stack frames={FIRE_OUTER} rows={FIRE_ROWS} stillFrame={2} duration={0.56} />
        </div>
        <div className="absolute inset-0 text-gold-leaf">
          <Stack frames={FIRE_CORE} rows={FIRE_ROWS} stillFrame={2} duration={0.56} />
        </div>
      </div>
    </div>
  );
}

const LAP = 15; // seconds for one ring of the duel

/**
 * One of the two duellists. Both fly the same ring around the same centre,
 * the second half a lap behind, so they are always on opposite sides: they
 * close on each other breathing fire, pass one over the other, bank round at
 * the far side and come back. See the sky-orbit keyframes in globals.css.
 *
 * Each layer does one thing, outermost first: place the ring, sweep left and
 * right, sweep up and down, face the way it is going, tilt with the climb.
 * The inline transforms are the pose shown when nothing animates.
 */
function Duellist({
  size,
  opacity,
  fire,
  ring,
  second,
  flap,
  stillFrame,
  lit,
}: {
  size: string;
  opacity: number;
  fire: number;
  ring: [string, string];
  second?: boolean;
  flap: number;
  stillFrame: number;
  lit: boolean;
}) {
  const start = second ? -LAP / 2 : 0;
  const vars = { "--lap": `${LAP}s`, "--ox": ring[0], "--oy": ring[1] } as CSSProperties;
  return (
    <div
      className="absolute left-1/2 top-[26vh] w-max"
      style={{ ...vars, fontSize: size, transform: "translate(-50%, -50%)" }}
    >
      <div
        className="sky-orbit-x"
        style={{
          transform: `translateX(calc(var(--ox) * ${second ? 0.8 : -0.8}))`,
          animationDelay: `${start}s`,
        }}
      >
        <div
          className="sky-orbit-y"
          style={{
            transform: `translateY(calc(var(--oy) * ${second ? 0.5 : -0.5}))`,
            animationDelay: `${start - LAP / 4}s`,
          }}
        >
          <div
            className="sky-face"
            style={{ transform: `scaleX(${second ? -1 : 1})`, animationDelay: `${start}s` }}
          >
            <div className="sky-tilt relative" style={{ animationDelay: `${start}s` }}>
              <div style={{ opacity }}>
                <Dragon stillFrame={stillFrame} flap={flap} />
              </div>
              {/* Both breathe on every crossing, the second a beat late so the
                  two flames do not move as one. */}
              <Fire delay={second ? 0.3 : 0} lit={lit} strength={fire} />
            </div>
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
        size="clamp(3px, 0.55vw, 8px)"
        opacity={0.2}
        // Frozen behind a game, the one lit flame is a mark on the page for a
        // whole round, so it is turned well down there.
        fire={still ? 0.2 : 0.62}
        ring={["21vw", "7vh"]}
        flap={1.25}
        stillFrame={2}
        lit
      />
      <Duellist
        size="clamp(2.5px, 0.4vw, 6px)"
        opacity={0.16}
        fire={0.52}
        ring={["24vw", "10vh"]}
        second
        flap={1.05}
        stillFrame={7}
        lit={false}
      />
    </div>
  );
}
