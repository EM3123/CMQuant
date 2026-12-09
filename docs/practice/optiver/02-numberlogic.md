# NumberLogic

> You see a list of numbers and pick the next one. Each list follows a hidden
> rule. You win by checking for the common rules in a fixed order, so you are
> never staring at a list wondering where to start.

## What you will see

Prep sites describe about 26 sequences on one shared 25-minute clock: just under a
minute each. Each sequence has five answer choices. You can skip and come back. No
calculator. One site reports +1 for right, −1 for wrong and 0 for skipped. Optiver
has not confirmed any of this, so read the instructions on the day.

A sequence in this style (made up for practice):

> 4, 7, 12, 19, 28, ?

The gaps are 3, 5, 7, 9. They go up by 2 each time, so the next gap is 11 and the
answer is **39**.

## The idea

There are only about eight kinds of rule. Check for them in this order, spending
about ten seconds on each check. The first one that fits every number is almost
always the answer.

1. **Zig-zag?** If the numbers jump up and down, split them into two lists: the
   1st, 3rd, 5th… and the 2nd, 4th, 6th… Each list usually has a simple rule.
2. **Gaps.** Write the differences between neighbours underneath. If they are all
   the same, add that gap again.
3. **Gaps of the gaps.** If the gaps change steadily, take their differences too.
4. **Growing fast?** Divide each number by the one before. A constant ratio means
   multiply. Ratios of 2, 3, 4, 5 mean the next is ×6.
5. **Near squares or cubes?** Compare with 1, 4, 9, 16, 25, 36… or 1, 8, 27, 64…
   The rule is often "square plus one" or similar.
6. **Built from the two before?** Add them (1, 1, 2, 3, 5, 8…) or multiply them
   (2, 3, 6, 18…).
7. **Mixed step?** Something like "double, then add 1".
8. **Still stuck after about 45 seconds? Skip.** Come back at the end.

Always check your rule against *every* number shown, not just the first three.

## Worked examples

### 1. Gaps of the gaps

*2, 6, 12, 20, 30, ?*

- Gaps: 4, 6, 8, 10. They grow by 2.
- Next gap: 12. Next number: 30 + 12 = **42**.

(These are also 1×2, 2×3, 3×4, 4×5, 5×6, so the next is 6×7 = 42. Either route
works.)

### 2. A zig-zag is two lists

*3, 10, 5, 9, 7, 8, 9, ?*

- 1st, 3rd, 5th, 7th numbers: 3, 5, 7, 9. Going up by 2.
- 2nd, 4th, 6th numbers: 10, 9, 8. Going down by 1.

The missing number is the 8th, which belongs to the second list: **7**.

### 3. Each number is built from the two before

*2, 3, 6, 18, 108, ?*

Gaps and ratios do not settle. But 2 × 3 = 6, 3 × 6 = 18, 6 × 18 = 108. Each number
is the two before it multiplied. Next: 18 × 108 = **1,944**.

## Try these

About 45 seconds each.

**Q1.** 5, 11, 23, 47, 95, ?

```answer
Each number is double the one before, plus 1: 5 × 2 + 1 = 11, 11 × 2 + 1 = 23, and so on.
Next: 95 × 2 + 1 = **191**.
```

**Q2.** 2, 5, 10, 17, 26, ?

```answer
Compare with the squares 1, 4, 9, 16, 25. Each number is one more.
Next: 36 + 1 = **37**. (The gaps 3, 5, 7, 9, 11 give the same answer.)
```

**Q3.** 2, 12, 4, 10, 6, 8, ?

```answer
Zig-zag. Odd positions: 2, 4, 6 (up 2). Even positions: 12, 10, 8 (down 2).
The 7th number is an odd position: **8**.
```

**Q4.** 3, 4, 8, 17, 33, ?

```answer
Gaps: 1, 4, 9, 16. Those are the squares. Next gap 25.
Next: 33 + 25 = **58**.
```

**Q5.** 1, 2, 6, 24, 120, ?

```answer
Ratios: ×2, ×3, ×4, ×5. Next ×6.
Next: 120 × 6 = **720**.
```

**Q6.** 1/2, 1/6, 1/12, 1/20, ?

```answer
Look at the bottoms: 2, 6, 12, 20. That is worked example 1 again (1×2, 2×3, 3×4,
4×5), so the next bottom is 5×6 = 30.
Next: **1/30**.
```

**Q7.** Which of these is 47 × 38? A) 1,784 B) 1,786 C) 1,796 D) 1,788

```answer
Last digits first: 7 × 8 = 56, so the answer ends in 6. That leaves B or C.
Estimate: 47 × 38 = 47 × 40 − 47 × 2 = 1,880 − 94 = **1,786 (B)**.
```

## Mental arithmetic that saves seconds

- **Near a round number:** 48² = (50 − 2)² = 2,500 − 200 + 4 = 2,304.
- **Either side of a round number:** 47 × 53 = 50² − 3² = 2,500 − 9 = 2,491.
- **Squares ending in 5:** 75². Take 7 × 8 = 56, then write 25: 5,625.
- **Times 11:** 76 × 11. Write 7, then 7 + 6 = 13 (carry the 1), then 6: 836.
- **Times 5:** halve it, then ×10. **Times 25:** ×100, then ÷4.
- **Percentages multiply:** up 20% then down 20% is 1.2 × 0.8 = 0.96, a 4% fall.

## Pacing and guessing

- **First pass:** answer everything you can in about 45 seconds. Skip the rest.
- **Second pass:** return to the skipped ones.
- **Guessing:** if wrong answers cost a point, a blind guess among five loses on
  average. Cross out choices first. With two left, a guess breaks even; with
  three or more left, it loses. If wrong answers cost nothing, always answer.

## Traps

- **A rule that fits the first three numbers but not the rest.** Check them all.
- **Holding the gaps in your head.** Write them down. Arithmetic slips send you down
  the wrong rule.
- **Forgetting zig-zags.** If gaps flip between positive and negative, split the
  list.
- **Ignoring last digits.** They often rule out two or three choices at once.

## Where this comes from

The rule families are standard in aptitude tests. The format notes come from prep
sites that describe the test second-hand, not from Optiver. Every number on this
page is recomputed by a test script in this repository
(`scripts/verify-practice-docs.ts`).
