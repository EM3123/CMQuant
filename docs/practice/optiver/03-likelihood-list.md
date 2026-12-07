# 03 Likelihood-List

**In plain words:** you are given a scenario with several outcomes and must put
them in order from most to least likely. You do not need exact numbers for most
of them. Logic settles many pairs for free, and rough numbers settle most of the
rest.

**What it trains:** spotting logical relationships between outcomes, estimating
probabilities roughly, and avoiding the common reasoning traps.

**Prerequisites:** the complement rule (P(not A) = 1 − P(A)); fractions; the
binomial idea that more trials spread results out.

## 1. The procedure, in order

Aim for about 90 seconds per question.

1. **Read all outcomes first (5 s).** Note which ones are related.
2. **Rank by logic first (15 s).** This costs nothing:
   - **Subset rule.** If A can happen only when B happens, then P(A) ≤ P(B).
     "A and B" is never more likely than A alone. "A or B" is never less likely
     than A alone. [Standard]
   - **Complement rule.** P(not A) = 1 − P(A). An outcome and its complement
     sit on opposite sides of one half. [Standard]
   - **Symmetry.** Outcomes that differ only by a relabelling are equally likely,
     such as red against black, or first draw against last. [Standard]
3. **Anchor the rest with rough numbers (40 s).** Put each outcome in a bucket:
   about one half, about one quarter, about one in ten, about one in a hundred,
   or near zero.
4. **Calculate exactly only for close pairs (20 s).** If two estimates differ by
   less than about 20%, count exactly or compare ratios.
5. **Check for traps (5 s).** Section 3 lists them.

## 2. Worked examples

### Example A: the subset rule settles a pair for free [Standard]

Outcomes: "a red card" and "a red ace".

Every red ace is a red card, so the second outcome is a subset of the first.
So "a red card" is at least as likely as "a red ace", with no arithmetic at all.

### Example B: the birthday problem [Verified]

With 23 people in a room, the chance that at least two share a birthday is
about **50.7%**, computed as 1 − (365 × 364 × … × 343)/365²³ over 23 factors.

The trap is comparing this with the chance that someone shares *your* birthday.
With 22 other people, the chance that one of them matches you is about **5.9%**.
The pair count explains the gap: 23 people make 253 pairs, but only 22 of
those pairs involve you.

### Example C: drawing without replacement [Verified]

A deck of 52 cards has 26 red. You draw one red card and do not return it. The
chance the next card is red is 25/51, which is **0.490**, slightly below one half.

Removing a card changes the next draw. Multiplying as if the draws were
independent is the usual error.

### Example D: best-of-three [Verified]

A player wins any single game with probability 0.6. To win a best-of-three
series, they must win two games before losing two. The chance is

0.6 × 0.6 + 2 × 0.6 × 0.6 × 0.4 = **0.648**.

The series amplifies the favourite. A 60% player wins the series 65% of the time.

### Example E: the chance of at least one rare event [Verified]

If each trial has a small chance *p*, the chance of at least one success in *n*
trials is about 1 − e^(−np). When np = 1 this is about 63%.

Other values that are worth knowing (all checked):
- (5/6)³ ≈ **0.579**
- (5/6)⁴ ≈ **0.482**
- 0.9¹⁰ ≈ **0.349**

### Example F: the binomial spread [Verified]

Toss a fair coin 100 times. The expected number of heads is 50, with standard
deviation 5. The exact chance of exactly 50 heads is about **8.0%**. The chance
of 60 or more is about **2.8%**, roughly two standard deviations above.

This is the sense in which "small samples look more extreme than you expect":
the spread of the proportion shrinks like 1/√n, although the spread of the count grows like √n, and the proportion never becomes exact.

### Example G: Bayes in odds form [Verified]

Prior odds of 1:99 (a 1% chance). A test with a likelihood ratio of 10 multiplies
the odds to 10:99. The new probability is 10/109, about **9.2%**.

Do the odds step, then convert back. It is faster than the full formula.

## 3. The traps

| Trap | What goes wrong | Fix |
|---|---|---|
| **Conjunction** | A detailed story feels more likely than the one fact inside it. | Every extra detail multiplies by a number ≤ 1. |
| **Base rate neglect** | A strong test result outweighs a rare prior. | Count people out of a large group. |
| **Gambler's fallacy** | You expect independent trials to correct a streak. | Independent trials have no memory. |
| **Small-sample extremes** | You expect a 10-toss run to look like the population. | Spread scales like 1/√n. |
| **Someone versus you** | "Someone shares a birthday" is confused with "someone shares yours". | Count pairs against matches. |
| **Assuming independence** | You multiply events that are linked. | Use P(A and B) = P(A) × P(B given A). |
| **Ignoring the condition** | You keep the original sample space after new information. | Shrink the set, then count again. |

**Sequence versus count.** "HTHTH" feels more random than "HHHHH", but every exact
sequence of five tosses has probability 1/32. Only counts ("3 heads") add up
many sequences. [Standard]

## 4. Pacing and triage

- **Budget:** about 90 seconds per question. Hold back a little for the end.
- **Quick wins first.** Items with a clear subset or complement structure should
  take under a minute. Bank that time.
- **Hard stop at about 2 minutes.** Commit to your best ordering. Get the
  extremes right first, the most likely and least likely outcomes, because those
  are usually the most robust.
- **Ties.** Ties may exist. Check how the portal handles them. Do not assume.
  [Unverified]

The guides suggest 90 seconds and about fifteen questions in roughly 22 to 25
minutes. This is candidate-reported. [Unverified]

## 5. Drill plan

- Work through sets of four or five untimed first, then timed at 90 seconds.
- For every mistake, write down the trap from section 3 that caused it.
- Re-do each mistake after 48 hours, as the README suggests, and again a week later, without looking.

**On this site:** *Any Of Them* covers "at least one" and independence, and
*Distribution* covers reading spread. Both give timed reps.

## 6. Research notes

- The trap list draws on well-known experiments. Tversky and Kahneman (1971,
  1974, 1983) on representativeness, the law of small numbers and the conjunction
  effect. Gigerenzer and Hoffrage (1995) on natural frequencies. [Research]
- In the original Linda problem about 85% of participants ranked the conjunction above one of its parts. The rate is much lower when the question is asked in frequencies (Fiedler, 1988).
  [Research; check the original]
- The guide's claim that a 60% favourite wins a best-of-three 65% of the time is
  verified above. [Verified]

## 7. What is not known

- Whether ties are allowed, and how they score.
- The real item count and timing.
- Whether the scenarios match these types.
