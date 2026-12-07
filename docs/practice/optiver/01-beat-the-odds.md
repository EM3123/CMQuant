# 01 Beat The Odds

**In plain words:** many probability questions have a standard tool. The skill is
recognising which tool fits the question in a few seconds, then doing the
arithmetic cleanly. Most mistakes come from using the wrong tool, not from bad
arithmetic.

**What it trains:** choosing a method quickly, working with simple probabilities,
and using mental shortcuts without losing accuracy.

**Prerequisites:** the meaning of probability as a number from 0 to 1; adding
and multiplying fractions. Nothing more.

## 1. The core idea: name the tool before you compute

Read the question, name its type, then pick the tool. This takes about five
seconds and saves most of the time.

| If the question asks about | First tool | Why |
|---|---|---|
| An average count or total | **Linearity of expectation** | The expected value of a sum is the sum of expected values, even when the parts depend on each other. |
| "At least one" of something | **Complement**: 1 − P(none) | "None" is usually a single product, and "at least one" is everything else. |
| A test result, then a cause | **Natural frequencies** | Imagine 1,000 or 100,000 cases and count. |
| Choosing or arranging | **Counting** (combinations, orderings) | Count the favourable outcomes out of all outcomes. |
| Two dice or a deck | **A complete table** | Write every case once. Two dice give 36 cases, which is small enough to list. |
| "Keep or roll again" | **Backward thinking** | Keep when the current value beats what you expect from continuing. |

## 2. Worked examples

All numbers in this section are checked by `scripts/verify-practice-docs.ts`.

### Example A: linearity, no independence needed [Verified]

Roll a die four times. How many *different* faces do you expect to see?

Think of a face as "seen" or "not seen", and add up over the six faces. Face
*f* is missing from all four rolls with probability (5/6)⁴. So the chance it
is seen is 1 − (5/6)⁴, and the expected number of distinct faces is

6 × (1 − (5/6)⁴) ≈ **3.11**.

Enumerating all 1,296 sequences gives the same answer. The method works even
though the six "face seen" indicators are dependent.

### Example B: a test and a rare condition [Verified]

A disease affects 1% of people. A test is positive for 90% of sick people and
for 5% of healthy people. You test positive. What is the chance you are sick?

Count 100,000 people:
- 1,000 are sick, and 900 of them test positive.
- 99,000 are healthy, and 4,950 of them test positive.
- Positive tests: 900 + 4,950 = 5,850. Sick among them: 900.

So the chance is 900 / 5,850 ≈ **15%**, not 90%. The base rate dominates. This
is the most common error in this family, and natural frequencies avoid it.

### Example C: conditioning shrinks the sample space [Verified]

Two dice. You are told at least one die shows a 3. What is the chance the sum is 7?

There are 11 outcomes with at least one 3. Two of them sum to 7: (3,4) and
(4,3). So the answer is **2/11**, not 1/6. The condition changes the set you
count from.

### Example D: expected time to collect everything [Verified]

How many rolls do you expect until all six faces have appeared?

When *k* faces have appeared, the wait for a new one is geometric with success
probability (6 − k)/6, so its mean is 6/(6 − k). Adding the waits:

6/6 + 6/5 + 6/4 + 6/3 + 6/2 + 6/1 = **14.7** rolls.

A dynamic programme over "faces seen so far" gives the same number.

## 3. Mental-arithmetic kit

These are worth memorising. Each is either exact or a standard approximation.

- **Decimals:** 1/3 ≈ .333, 1/6 ≈ .1667, 1/8 = .125, 1/9 ≈ .111, 1/12 ≈ .0833,
  1/16 = .0625. [Standard]
- **Exponential shortcut:** (1 − p)ⁿ ≈ e^(−np) for small p. e^(−1) ≈ .368,
  e^(−2) ≈ .135. [Standard]
- **Harmonic numbers:** H₆ = 1 + ½ + ⅓ + ¼ + ⅕ + ⅙ = 2.45. [Standard]
- **Two dice, sum s:** the number of ways is 6 − |s − 7|, so the counts run
  1, 2, 3, 4, 5, 6, 5, 4, 3, 2, 1. [Standard]
- **Odds to probability:** odds in favour of *a* to *b* means *a*/(*a* + *b*). A bet that
  pays *k* to 1 (you win *k* for each 1 staked) breaks even at 1/(*k* + 1). [Standard]

## 4. Strategy

1. **Name the type (5 s).** Use the table in section 1.
2. **Set up (up to 30 s).** Write the sample space or the recursion.
3. **Compute (30–75 s).** Prefer exact fractions when the options are fractions.
4. **Check bounds (5 s).** A probability lies in [0, 1]. An expected maximum is
   at least the mean. A posterior moves towards the evidence. Discard any option
   that breaks these.
5. **Commit.** Where the test does not let you come back, do not leave partial work hoping to return. (Where it does allow skipping, module 02 has the skip-and-return plan.) If you are unsure,
   eliminate what you can and choose the best remaining option.

**On guessing:** the guides say wrong answers may be penalised, but this is
unverified. If they are, a blind guess among five options has an expected score
of 0.2(+1) + 0.8(−1) = −0.6. Guess only when you can eliminate options first.
If they are not penalised, always answer. [Standard arithmetic; penalty rule Unverified]

## 5. Traps

- **Base-rate neglect.** A strong test swamps a rare prior. Count people, not
  percentages.
- **"At least one" read as "a specific one."** Use the complement.
- **Assuming independence.** Multiplying probabilities is only valid when the
  events are independent. Check before you multiply.
- **Ignoring the condition.** When you are told something, shrink the set.
- **Sequence versus count.** "HTHTH" feels more random than "HHHHH", but every
  specific sequence has the same probability. The count of heads is what varies.

## 6. Drill plan

- **Week 1:** section 3 each morning (5 minutes). Then five items in sets of five,
  90 seconds each, with a phone timer.
- **Week 2:** mixed sets. Keep the error log. Re-do every miss 48 hours later.
- **Target:** 80% correct within time before you move on.

**On this site:** *Any Of Them* drills at least-one reasoning, and *Combinatorics*
drills counting. Use them for timed reps. The site's generators are seeded, so
the questions are original.

## 7. Research notes

- The method here is standard probability. The named tools (linearity,
  complements, natural frequencies, Bayes' theorem) are textbook material. [Standard]
- The natural-frequency effect on base-rate reasoning is documented in
  Gigerenzer and Hoffrage (1995). The effect is real but does not appear for every
  reasoner. [Research]
- The guide recommends Jane Street's probability playing cards and Zhou's
  *A Practical Guide to Quantitative Finance Interviews*. Check the current
  editions before buying. [Unverified as to suitability]
- The guide's claim that "the first 5–6 cards of clubs and diamonds are suitable
  for interview prep" is attributed to Jane Street. Check the original before
  relying on it. [Unverified]
- The "about 25 minutes, one question per timer" format is candidate-reported.
  [Unverified]

## 8. What is not known

- Whether the assessment uses these exact question types.
- Whether marking is negative.
- How much time each item gets.
