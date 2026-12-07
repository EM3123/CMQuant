# 02 NumberLogic

**In plain words:** you are shown a list of numbers and must say what comes next.
The list was made by a rule. The skill is finding the rule quickly, checking it
against every number you have, and moving on when it does not come to you.

**What it trains:** recognising common patterns, checking a rule against all the
data, and keeping calm when a sequence is hard.

**Prerequisites:** multiplication and squares up to about 30; differences between
numbers; percentages.

## 1. What the format is, and what is not known

The guides describe 20 to 26 items in about 25 minutes, with five options each,
no calculator, and the option to skip. Those figures come from third-party
prep sites and one unaffiliated replica. [Unverified]

Optiver does not publish a format guide for this test. Assume the rules may
differ, and check the invitation.

## 2. The method: a fixed order of checks

Spend 10 to 15 seconds on each check. Work through these in order.

1. **Look at the shape.** Flat? Steady climb? Explosion? Zig-zag?
2. **Zig-zag?** Split it into two sequences, odd positions and even positions.
3. **Take first differences.** If they are constant, it is an arithmetic sequence.
   If the differences form a sequence of their own, take differences again.
4. **Exploding?** Take ratios. If the ratios are constant, it is geometric.
   If each term is the product of the two before, it is a product chain.
5. **Compare with squares and cubes.** Check whether each term is close to n²
   or n³ (or n² plus or minus a small number).
6. **Try a recurrence.** Is each term a combination of the two before?
7. **Look at the last digits.** For a sum or product, the last digit depends only
   on the last digits of the inputs. This often removes three of five options.
8. **Still stuck after about 45 seconds? Skip.** Come back if time allows.

## 3. Worked examples

### Example A: second differences [Verified]

2, 6, 12, 20, 30, ?

- First differences: 4, 6, 8, 10.
- Second differences: 2, 2, 2. The second difference is constant.

So the next first difference is 12, and the next term is 30 + 12 = **42**.
(These are n(n + 1): 1×2, 2×3, 3×4, 4×5, 5×6.)

### Example B: interleaved sequences [Verified]

3, 10, 5, 9, 7, 8, 9, ?

Split by position:
- Odd positions: 3, 5, 7, 9. Each step is +2.
- Even positions: 10, 9, 8. Each step is −1.

Position 8 is even, so the next even-position value is 8 − 1 = **7**.

### Example C: product chain [Verified]

2, 3, 6, 18, 108, ?

Each term is the product of the two before it: 2×3 = 6, 3×6 = 18, 6×18 = 108.
The next term is 18 × 108 = **1,944**. So the sequence is a product chain, and it grows very fast. Check this before
assuming a pattern of squares.

### Example D: percentages do not cancel [Verified]

A price rises by 20% and then falls by 20%. The net change is not zero:

+20% and −20% combine to 20 − 20 + (20 × −20)/100 = **−4%**.

This is a sequence question in disguise. Each step is a multiplier, not an
addition. Multiply, do not add.

### Example E: squares and difference of squares [Verified]

- 48² = (50 − 2)² = 2,500 − 200 + 4 = **2,304**.
- 47 × 53 = 50² − 3² = **2,491**.
- 75² (any number ending in 5): n(n + 1) followed by 25. So 7 × 8 = 56, then 25 gives **5,625**.

Squares close to a round number are faster this way than by long multiplication.

## 4. Mental arithmetic that pays off

- **Multiply by 5:** halve, then multiply by 10. ×25 is ×100 then ÷4. [Standard]
- **Multiply by 11:** for a two-digit number *ab*, write *a*, then *a + b*, then *b*,
  carrying if needed. 76 × 11 = 7, 13, 6 = **836**. [Verified]
- **Divisibility:** by 3 or 9, use the digit sum. By 11, use the alternating
  digit sum. [Standard]
- **Units:** 36 km/h = 10 m/s. Multiply m/s by 3.6 to get km/h. [Standard]

## 5. Pacing and guessing

The guides suggest three passes: answer anything solvable in about 45 seconds
on the first pass, return to skipped items on the second, and guess only at the
end. [Unverified, but a sensible plan under any penalty rule]

**Guessing arithmetic.** A blind guess among five options, with −1 for a wrong
answer, has expected value 0.2(+1) + 0.8(−1) = **−0.6**. If you can eliminate
three options, the expected value is 0.5(+1) + 0.5(−1) = **0**. Guess only when
you can eliminate at least three of five, and only if wrong answers are penalised
at all. [Standard arithmetic; the penalty rule is Unverified]

## 6. Traps

- **A rule that fits three terms but not all.** Check every given term.
- **Two rules fit.** Prefer the simpler one. If both appear as options, use the
  extra terms to decide.
- **Arithmetic into a wrong pattern.** Write each difference down. Do not hold
  them in your head.
- **Ignoring the last digit.** Often the fastest elimination.

## 7. Drill plan

- **Day 1:** section 2 applied to 20 sequences, untimed. Say the family aloud.
- **Day 2:** the same sequences at 60 seconds each.
- **Day 3 onwards:** mixed sets, timed, with an error log grouped by family.

**On this site:** *Flash* drills speed on arithmetic, and *Approx* drills
estimation. Neither trains sequence families directly, so use this module's
method for those and the site for the speed reps.

## 8. Research notes

- Number-series reasoning is a standard component of aptitude tests. The
  families above are the common ones, and the list is not exhaustive. [Standard]
- The guide cites JobTestPrep, QuantVault and Practice Aptitude Tests for
  family lists and format. These are prep sites. Their descriptions agree with
  each other but are not independent evidence. [Unverified]
- The claim that "last digits remove three options" is a useful heuristic. It is
  not guaranteed for every item, and an option set could be built to defeat it.
  [Standard reasoning; not verified against a real item]

## 9. What is not known

- Whether the test uses these families, or others.
- The item count, timing and penalty rule.
