# CMQuant

**CM stands for Computational Mathematics.** Short, timed, procedurally generated
games for mental arithmetic, estimation and probability. Twenty-one games are
playable; the poker wing teaches the same quantitative skills through simulated
cards and carries no money, wagering or prizes of any kind.

Live at [cm-quant.vercel.app](https://cm-quant.vercel.app). Every push to `main`
deploys.

**Setting something up, or wondering whose job something is?**
[`docs/RUNBOOK.md`](docs/RUNBOOK.md) is the operational page: access, the
Vercel keys, the Supabase checks, and who does what next.

CMQuant is a student-built project and is not affiliated with or endorsed by
Carnegie Mellon University.

## Running it

```bash
npm install
npm run dev
```

| Command | What it does |
| --- | --- |
| `npm run dev` | Dev server on :3000 |
| `npm run build` | Production build |
| `npm run lint` | ESLint |
| `npm run verify` | Property tests for every generator |
| `npm run verify:equalize` | One generator on its own |

If `npm run build` fails with `EPERM: operation not permitted, unlink '.next/...'`,
the dev server is holding files, or OneDrive is syncing `.next` mid-write. Stop
the dev server, delete `.next`, build again. Excluding `.next` and `node_modules`
from OneDrive sync stops it recurring.

## The one rule

**A generator must be pure and seeded.** Given the same seed and difficulty it
returns the same question, forever, on any machine.

Everything else rests on this. A generator that reaches for `Math.random()`
cannot be challenged, cannot be a daily, and cannot be validated on a server
when ranked scoring arrives. There is one source of randomness, `lib/rng.ts`,
and it takes a seed string.

The same rule has a second half that is easy to miss: **difficulty ramps on
question index, never on performance.** If difficulty responded to how well you
were playing, two people opening the same challenge link would get different
questions and the link would be a lie.

## Layout

```
app/                  routes
  page.tsx            landing - Equalize, playable immediately
  comp/               COMP index
  poker/              POKER LAB index
  g/<game>/           one route per game
lib/
  rng.ts              seeded PRNG. The only randomness in the project.
  scoring.ts          shared economy: wrong-answer cost, streaks, accuracy
  cards.ts            seeded deck
  games/<game>.ts     generators - pure functions, no React
components/
  game/ChoiceRun.tsx  runtime for any game with numbered choices
  game/ResultsCard.tsx the screenshot object
  <game>/             per-game UI
scripts/verify-*.ts   property tests
```

## Adding a game

```bash
npm run new:game -- bayes "Bayes" comp
```

That scaffolds the generator, the property test, the component and the route,
and wires the test into `npm run verify`. See
[docs/CONTRIBUTING.md](docs/CONTRIBUTING.md) for the full walkthrough.

Done by hand, it is:

1. Write `lib/games/yourgame.ts`. Export `generate(seed, difficulty)`,
   `questionAt(runSeed, index)`, `validate`, `score`, and `difficultyForIndex`.
   No React, no DOM, no `Math.random()`.
2. Write `scripts/verify-yourgame.ts` and add it to the `verify` script. Assert
   the properties across a few thousand seeds before you build any UI.
3. If the game is a question with numbered options, describe it as a
   `ChoiceGame` and hand it to `ChoiceRun` — Approx and Doomsday are about sixty
   lines each because of this. If it needs phases, it needs its own reducer;
   Memory Tiles is the worked example.
4. Add a route under `app/g/` and a row in `app/comp/page.tsx`.

### Generators are the hard part

Rendering a game takes an afternoon. Making it ask good questions takes days,
and the property tests are where that work actually happens. Three real bugs
that shipped past code review and were caught by assertions:

- **Pot Odds** could never place the correct answer in the first or last slot,
  because two of its three distractors are mathematically always larger than the
  answer. Measured at 0/65/35/0 across the four positions. Anyone who noticed
  would never pick an outer box again.
- **Approx** compounded its option spacing with the retry counter and spread
  four options across more than ten times the answer, so no estimation was
  needed — you could read the magnitude and stop.
- **Equalize** paid a full speed bonus for answers submitted in 200ms, which is
  a coin flip rather than a fast answer.

None of these are visible by playing a few rounds. Write the assertions first.

## Scoring

A player who is guessing must not out-earn a player who is thinking. On a
two-way question guessing is right half the time, so a wrong answer costs what a
correct one pays at the base rate, which puts random guessing at zero before the
accuracy multiplier and negative after it. Streaks pay milestones at 5, 10 and
25, and the whole run is multiplied by accuracy at the end.

Measured on Equalize: mashing one key scores about 335, and a clean 40-for-40
run scores about 31,000.

Keyboard handlers ignore `e.repeat`. Holding a key down fires `keydown` dozens
of times a second, and that alone was a viable strategy before it was blocked.

## Design system

`app/globals.css` holds CODEPACK in three layers: a raw palette no component may
touch, a semantic layer bound with `@theme inline`, then one block of custom
properties per wing. Components name roles (`bg-surface`, `border-hairline`,
`text-secondary`) and never colours. `data-wing` on the route root decides what
those resolve to, so adding a wing is a block of variables rather than a fork of
the UI.

Two things worth knowing before you touch it:

- Carnegie Red is 2.5:1 on black and **fails as text**. Use `--accent` for glow,
  fills and card backs; use `--accent-ink` for anything a person has to read.
- Tailwind resolves competing utilities by stylesheet order, not by the order
  you write them in `className`. A component that sets a default colour needs a
  `tone` prop, not a `className` override.

CMU colours are usable. CMU marks are not — no wordmark, no seal, no Scottie
Dog, no tartan pattern, and the word "Tartan" appears nowhere in the code.

## Work split

The clean seam is runtime versus content. One person owns routing, the CODEPACK
layer, persistence and `ChoiceRun`. The other owns `lib/games/*` and
`scripts/verify-*`, which are pure functions testable in isolation and mergeable
without conflict.

## The daily

`/daily` serves one puzzle a day, one attempt. Which game you get rotates by
date and both the rotation and the seed are computed from the date rather than
looked up, so the page works for any date without a server. That is also what
makes the archive cheap when the subscription arrives: it is the same function
pointed at yesterday.

The day rolls over at UTC midnight, deliberately. Local midnight would put a
player in Pittsburgh and a player in Tokyo on different puzzles while sharing
one leaderboard.

Results are recorded in `ResultsCard`, because every game ends there and it is
the only place that has to know a run finished. Signed out, one attempt is
enforced in `localStorage` and nowhere else, so anyone can clear their own
storage and replay. Signed in, the database allows one daily run per player per
day. Scores are still reported by the browser; before they rank anything,
validation has to move to the server (see Accounts below).

## XP, levels and the dragon

Every finished, unassisted run earns XP: 10 for finishing, 1 per correct
answer (up to 100), 50 for the first run of the day and 50 for the daily.
Past the tenth run in a day, runs pay half. XP sets your level, and every few
levels a rank title, from Intern to Partner. The rules and the curve are in
`lib/progression.ts`, and `npm run verify:progression` pins all of them.

The dragon on `/daily` is fed by XP and grows on days. 100 XP in a day, which
is the daily or a couple of runs, makes a fed day, and the pet's five stages
(`lib/pet.ts`) count fed days. Grinding one afternoon fills one day's bowl, not
the ladder. After two days unfed it looks hungry, but it never loses a stage.
Its gold hoard grows with your level.

`/firm` ("My Firm", in every nav) puts all of it on one page: rank and level
with the XP to the next one and the next promotion, the XP rules, the career
ladder, totals and day streaks, the last fourteen days of XP, every personal
best, and the dragon. A player should never have to guess how the level
system works.

It is all stored per browser as a ledger of days (`lib/progressionStore.ts`).
That can be rebuilt from the saved `runs` table, so it carries over when
accounts go live. Days recorded by the pet before feeding existed still count.

## Poker

`lib/poker/hand.ts` categorises a hand. It deliberately does **not** compare two
hands, which is where a full evaluator's subtle bugs live and where a wrong
answer would quietly poison an equity number nobody re-checks.

Because it only categorises, it can be proved correct rather than trusted:
`npm run verify:hand` enumerates all 2,598,960 five-card hands and checks the
count in every category against the published table. All nine match exactly.

If a game ever needs to rank one hand against another — Equity, Blockers — stop
and pull a library rather than extending this.

## Teaching

Each poker game has an explainer at `/learn/<topic>`, linked from the game's
intro screen and from the Poker Lab index. They are worked examples rather than
prose: the arithmetic is laid out step by step, and the two pages cross-link
because pot odds give you the price and outs tell you whether you can pay it.

The more useful half is in the games themselves. Every distractor is built from
a named mistake — forgetting your own call, using the raw bet-to-pot ratio,
reaching for a memorised out count that belongs to a different board — and the
generator keeps the label. When a run ends, the results screen says which errors
you actually made and how to fix each one, rather than only that you missed.

Adding this to a game means two things: label the distractors in the generator,
and give the `ChoiceGame` a `diagnose` function. `ChoiceRun` tallies the rest.

## Accounts

Optional, and off until the Supabase keys are set. Players sign in with an
emailed six-digit code, pick a username, and every finished run is saved from
`ResultsCard` through `app/api/runs`. Setup, the schema and the free-tier limits
are in [docs/accounts.md](docs/accounts.md).

Saved runs are stored with `verified = false`: the browser still reports its own
score. The next step is for the server to replay the answers from the seed and
score them itself, and only then should a leaderboard rank anything.

## Ads

Not running, and not recommended yet. The slots exist behind a flag so turning
them on is a config change, but read [docs/ads.md](docs/ads.md) first: ads make
the site commercial (so Vercel Hobby stops being allowed), make a consent banner
legally necessary, and put the poker wing in front of ad-network gambling
policy.

## Where this is going

Eight games are live and the daily is running. Next is the campus leaderboard
gated on `@andrew.cmu.edu`, then Equity.

Equity is the one that needs a decision first. Every poker game so far has
avoided ranking one hand against another: Outs asks which category you reach,
Combinatorics counts cards and never evaluates anything. Equity cannot dodge
it — running a hand out means deciding who won. That is the comparison
function the spec warns against writing by hand, so it is either a library off
npm or an extension of `lib/poker/hand.ts` verified against the 7,462 distinct
five-card hand values.

The moment a subscription launches, this stops being a personal project under
Vercel's fair-use terms and has to move to a paid plan.
