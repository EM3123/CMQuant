# Likelihood-List

> You get a short scenario and a few possible outcomes. You put the outcomes in
> order, most likely first. You rarely need exact numbers: plain logic settles many
> pairs, and rough counts settle most of the rest.

## What you will see

Candidates and prep sites describe about 15 scenarios in 22 to 25 minutes, so
roughly 90 seconds each. Some outcomes can be exactly tied. Optiver has not
published the format, so check how the test asks you to enter ties.

A question in this style (made up for practice):

> Two dice are rolled. Rank these from most to least likely:
> (a) the total is 7 (b) the total is 2 (c) a double (d) the total is at least 4

Count the ways out of 36:

- (a) total 7: 6 ways. (b) total 2: 1 way. (c) doubles: 6 ways.
- (d) at least 4: everything except totals of 2 and 3, so 36 − 3 = 33 ways.

Answer: **d, then a and c tied, then b**.

## The idea

Work in three steps, cheapest first.

1. **Logic (free).** Look for outcomes that sit inside others.
   - If A can only happen when B happens, A is less likely (or equally likely).
     "A red ace" is never more likely than "a red card".
   - "A and B" is never more likely than A alone. "A or B" is never less likely
     than A alone.
   - "Not A" is 1 minus A. If A is more likely than half, "not A" is less.
   - Outcomes that are the same apart from a label are equally likely: red versus
     black, first card versus last card.
2. **Rough buckets.** For what is left, guess roughly: about a half, about a
   quarter, about one in ten, about one in a hundred, or nearly zero.
3. **Count exactly only for close pairs.** If two guesses are within about 20% of
   each other, count properly.

## Worked examples

### 1. Someone shares a birthday, or someone shares *yours*

*23 people are in a room, and you are one of them. Which is more likely: (a) two of them share a birthday,
or (b) someone shares your birthday?*

- (a) is about **51%**. With 23 people there are 253 different pairs, and each pair
  is a chance for a match.
- (b) is about **6%**. Only the 22 pairs that include you count.

The words sound almost the same. The chances are not close.

### 2. Best of three favours the stronger player

*A player wins each game with chance 0.6. Rank: (a) wins one game, (b) wins a
best-of-three.*

To win best-of-three: win the first two (0.6 × 0.6 = 0.36), or win two of the
first three with one loss in the first two (2 × 0.6 × 0.4 × 0.6 = 0.288).
Total **0.648**.

So **b is more likely than a**. A longer series gives the stronger player more
room to show it.

### 3. More coin flips, less chance of an exact split

*Toss a coin 100 times. How likely is exactly 50 heads?*

Only about **8%**. Results near 50 are common, but any single exact count is
unlikely. 60 or more heads happens about **3%** of the time.

## Try these

About 90 seconds each.

**Q1.** Flip a coin 4 times. Rank: (a) exactly 2 heads (b) at least 1 head
(c) all four the same (d) exactly H, T, H, T in that order.

```answer
Out of 16 equally likely sequences:
- (a) 6 sequences have exactly 2 heads.
- (b) 15 sequences (all but TTTT).
- (c) 2 sequences (HHHH and TTTT).
- (d) 1 sequence.

Answer: **b, a, c, d**.
```

**Q2.** Draw one card. Rank: (a) a heart (b) a king (c) the king of hearts
(d) a heart or a king.

```answer
Logic first: (c) is inside both (a) and (b), so it is last. (d) contains (a), so
it beats (a).

Counts out of 52: heart 13, king 4, king of hearts 1, heart or king 13 + 4 − 1 = 16.

Answer: **d, a, b, c**.
```

**Q3.** Roll a die three times. Rank: (a) at least one six (b) no sixes
(c) all three the same (d) all three different.

```answer
Out of 6 × 6 × 6 = 216 outcomes:
- (b) no sixes: 5 × 5 × 5 = 125.
- (a) at least one six: 216 − 125 = 91.
- (c) all the same: 6.
- (d) all different: 6 × 5 × 4 = 120.

Answer: **b, d, a, c**. The close pair is b against d (125 against 120), which is
why it was worth counting.
```

**Q4.** A team wins each game with chance 0.6. Rank: (a) wins a single game
(b) wins a best-of-three (c) wins a best-of-five (d) wins both of two games.

```answer
- (d) both of two: 0.6 × 0.6 = 0.36.
- (a) one game: 0.6.
- (b) best-of-three: 0.648 (worked example 2).
- (c) best-of-five: about 0.683. Longer series favour the stronger team even more.

Answer: **c, b, a, d**.
```

**Q5.** Two dice. Rank: (a) the total is 7 (b) the total is 6 or 8 (c) both dice
show an even number (d) at least one six.

```answer
Out of 36:
- (a) total 7: 6.
- (b) total 6 or 8: 5 + 5 = 10.
- (c) both even: 3 × 3 = 9.
- (d) at least one six: 36 − 25 = 11.

Answer: **d, b, c, a**. Three of these are within two of each other, so counting
was the only safe route.
```

**Q6.** Sam is careful, quiet and loves numbers. Rank: (a) Sam is an accountant
(b) Sam is an accountant who plays chess (c) Sam plays chess.

```answer
Logic settles part of it: (b) is inside both (a) and (c), so (b) is last.

The description makes "accountant who plays chess" *feel* likely. It never beats
either part on its own. Ranking (a) against (c) needs numbers you are not given.
```

## Traps

| Trap | What goes wrong | Fix |
|---|---|---|
| **A detailed story** | "Accountant who plays chess" feels more likely than "plays chess". | Every extra detail can only lower the chance. |
| **Rare things with a good test** | A strong clue swamps how rare the thing is. | Count people out of a big group. |
| **"It's due"** | After five reds, black feels due. | Independent spins have no memory. |
| **Someone versus you** | "Someone shares a birthday" read as "someone shares mine". | Count pairs, not people. |
| **Draws without putting back** | Treating the second card as if the first were returned. | After one red card, the next is red 25 times in 51. |

## Pacing

- Do the logic step first on every question. It often settles half the order.
- Get the top and bottom right first. They are usually the clearest.
- At about 2 minutes, commit to your best order and move on.

## Where this comes from

The traps are classic results in probability and psychology: Tversky and Kahneman
on the conjunction effect, Gigerenzer and Hoffrage (1995) on counting people. The
format notes are candidate reports, not Optiver's. Every number on this page is
recomputed by a test script in this repository (`scripts/verify-practice-docs.ts`).
