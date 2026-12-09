# Intervals

> You are asked for a number you cannot look up, and you give a low and a high
> value. The skill is making a good central guess, then choosing a range exactly
> as wide as you are actually unsure. Too narrow and you miss. Too wide and you
> score little.

## What you will see

Prep sites disagree: some say 15 to 18 questions at about 60 seconds each, one says
4 questions at 45 seconds. Optiver has not published the format. **The scoring rule
on screen is the most important thing to read on the day**, because it decides how
wide you should go (see "How wide?" below).

A question in this style (made up for practice):

> How many litres of water fill a pool 10 m long and 5 m wide, if the depth is
> somewhere between 1.5 m and 2.5 m? Give a low and a high value.

## The idea

Do it in two steps: first a central guess, then a range around it.

### Step 1: the central guess

- **If you can just work it out, do.** 2²⁰ is exactly 1,048,576. Give a range that
  barely allows for rounding. These are free points.
- **Otherwise, break it into pieces you can guess.** Pool volume = length × width ×
  depth.
- **For a piece you are vague about, take the middle the multiplying way.** If a
  piece is somewhere from 2 to 400, the middle is √(2 × 400) ≈ 28, not the plain
  average of 201. When pieces get multiplied, being out by ×2 matters as much as
  being out by ÷2, and this middle treats them equally.

### Step 2: the range

Make the range a multiple either side of your guess: low = guess ÷ f, high =
guess × f. A range of "÷1.3 to ×1.3" around 1,000 is about 770 to 1,300.

## How wide?

That depends on the scoring rule.

**If the score rewards narrow ranges.** One reported rule is: if the answer is
inside, you score low ÷ high; if not, you score 0. A tighter range scores more but
misses more often. Under that rule, the best ranges are:

| How sure you feel | Range | Around a guess of 1,000 | You will miss about |
|---|---|---|---|
| Within about 5% | ÷1.11 to ×1.11 | 900 to 1,110 | 4% of the time |
| Within about 10% | ÷1.19 to ×1.19 | 840 to 1,190 | 8% |
| Within about 20% | ÷1.31 to ×1.31 | 760 to 1,310 | 18% |
| Within about 50% | ÷1.49 to ×1.49 | 670 to 1,490 | 43% |
| No real idea | never wider than ÷1.65 to ×1.65 | 610 to 1,650 | over 60% |

The surprising row is the last one. **Even when you have no idea, a very wide range
scores almost nothing**, so you accept missing often. Wide-and-safe loses.

**If the score punishes misses heavily.** Another common rule asks for a 90% range
and adds a big penalty for missing. Then give honest ranges that you think catch the
answer 9 times in 10. For a range of 40 to 60, a hit costs you 20 points (its
width), and a true value of 70 costs 220: the width plus a large penalty for being
10 outside.

**If you are not told,** aim between the two: roughly the "within about 20%"
row.

## Worked example

*The pool question above.*

1. Depth is between 1.5 and 2.5 m. The multiplying-way middle is √(1.5 × 2.5) ≈ 1.94 m.
2. Volume: 10 × 5 × 1.94 ≈ 97 cubic metres. A cubic metre is 1,000 litres, so the
   guess is **about 97,000 litres**.
3. You are fairly unsure about depth (about ±25%), so use roughly the 20% row:
   97,000 ÷ 1.31 ≈ 74,000 up to 97,000 × 1.31 ≈ 127,000.

If the pool is in fact 2 m deep, it holds 100,000 litres, inside your range.

## Try these

About 60 seconds each. Give a guess and a range before you look.

**Q1.** How many seconds are there in a day?

```answer
24 × 60 × 60 = **86,400**. You can work it out, so give a tight range: 86,400 to
86,400.
```

**Q2.** Roughly how many seconds are there in a year?

```answer
365 × 86,400 = 31,536,000, about **31.5 million**. A useful anchor: a year is about
π × 10⁷ seconds.
```

**Q3.** A resting heart beats about 70 times a minute. About how many beats is that
in a day?

```answer
70 × 60 × 24 = **100,800**, about 100,000.
```

**Q4.** One piece of an estimate is somewhere between 20 and 500. What central value
should you use?

```answer
The multiplying-way middle: √(20 × 500) = √10,000 = **100**. The plain average, 260,
would lean far too high.
```

**Q5.** Your guess is 400 and you feel about 20% unsure. The score rewards narrow
ranges. What range do you give?

```answer
Use ÷1.31 to ×1.31: 400 ÷ 1.31 ≈ **305** to 400 × 1.31 ≈ **524**.
```

**Q6.** A pool is 50 m long, 25 m wide and 2 m deep. How many litres does it hold?

```answer
50 × 25 × 2 = 2,500 cubic metres, which is **2,500,000 litres**. You can work it
out exactly, so give a tight range.
```

## Traps

- **Going wide on a question you can work out.** Calculate, then go tight.
- **Using the plain average of a low and high guess** for something that gets
  multiplied. Use √(low × high).
- **Adding up the uncertainty of every piece.** Three pieces each about 25% unsure
  make about 43% overall, not 75%, because the errors partly cancel.
- **Ranges that are too narrow by habit.** Most people's "90% sure" ranges catch the
  answer far less than 90% of the time. Check yours below.

## A ten-minute check before the test

Write down ten quantities you can look up afterwards (distances, populations,
dates). For each, give a guess and a range in under a minute. Then look them up.

If you aimed to catch about 8 in 10 and caught 5, your ranges are too narrow:
widen them next time. Write your guesses down *before* you look anything up.

## Where this comes from

Overconfident ranges are a well-replicated finding (Moore and Healy, 2008). The
penalty-for-missing score is the Winkler interval score (1972). The low ÷ high rule
is reported by prep sites and is not confirmed. The table is worked out from that
rule, assuming your errors spread evenly up and down in ratio terms. Every number
on this page is recomputed by a test script in this repository
(`scripts/verify-practice-docs.ts`).
