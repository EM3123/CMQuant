# Beat The Odds

> A timed probability quiz. Each question has a handful of answer choices and its
> own short timer. No calculator. You win by spotting what *kind* of question it
> is in a few seconds, because each kind has a shortcut.

## What you will see

Candidates describe about 25 minutes of multiple-choice probability questions,
each with its own timer. Optiver has not published the format, so treat that as
a rough guide and follow the instructions on the day.

A question in this style (made up for practice):

> Two fair dice are rolled. What is the chance the total is 10 or more?
> A) 1/12 B) 1/9 C) 1/6 D) 1/4 E) 5/18

The fast way: a total of 10 can happen 3 ways, 11 can happen 2 ways, 12 can
happen 1 way. That is 6 ways out of 36, so the answer is **C) 1/6**.

## The idea

Almost every question is one of six kinds. Each kind has one tool that makes it
quick. The slow, error-prone route is trying to list everything every time.

| If the question asks… | Use this | In one line |
|---|---|---|
| "At least one…" | **The complement** | Work out the chance of *none*, then subtract from 1. |
| "How many, on average…" | **Add up the averages** | The average of a total is the total of the averages. No independence needed. |
| "Given that…" | **Shrink the list** | Cross out every case that does not fit what you were told, then count. |
| "A test says yes, what is the chance it's true?" | **Count people** | Imagine 1,000 or 100,000 people and count who lands where. |
| "How many ways…" | **Counting** | Ways you want, divided by all ways. |
| "Keep it or try again?" | **Compare with the average of trying again** | Keep only if what you have beats what you expect from another go. |

## Worked examples

### 1. "Given that" shrinks the list

*Two dice. You are told at least one shows a 3. What is the chance the total is 7?*

1. List the cases with at least one 3. The first die is 3 (6 cases) or the second
   is 3 (6 cases), but (3,3) is counted twice. That leaves 11 cases.
2. Which of these total 7? Only (3,4) and (4,3).
3. Answer: **2/11**. Not 1/6, because being told something changes the list you
   count from.

### 2. A test result: count people, not percentages

*1% of people have a condition. A test catches 90% of people who have it, and
wrongly says yes for 5% of people who don't. You test positive. What is the chance
you have it?*

Picture 100,000 people:

- 1,000 have it. 90% of them test positive: **900**.
- 99,000 don't. 5% of them test positive anyway: **4,950**.
- Everyone who tested positive: 900 + 4,950 = 5,850.

Of those 5,850, only 900 actually have it. 900 ÷ 5,850 is about **15%**.

Most people say 90%. The rare condition is so rare that false alarms outnumber
real cases.

### 3. "On average, how many…": add up the averages

*Roll a die four times. On average, how many different faces do you see?*

Take one face, say 6. The chance it never shows in four rolls is (5/6)⁴ ≈ 0.48,
so the chance it shows at least once is about 0.52. Every face has that same
chance, and there are six faces, so the average is 6 × 0.52 ≈ **3.1** faces.

You never had to work out the chances of seeing exactly 2, 3 or 4 faces. That is
the whole trick.

### 4. Waiting to collect everything

*On average, how many rolls until you have seen all six faces?*

Break it into stages. With 0 faces seen, the next roll is always new (1 roll).
With 1 seen, a new face comes up 5 times in 6, so it takes 6/5 rolls on average.
Keep going:

6/6 + 6/5 + 6/4 + 6/3 + 6/2 + 6/1 = **14.7 rolls**.

The last face is the slow one: 6 rolls on its own.

## Try these

Give yourself about 60 seconds each before you open the answer.

**Q1.** Roll a die four times. What is the chance of at least one six?

```answer
Use the complement. The chance of no six in four rolls is (5/6)⁴ ≈ 0.482.
So the chance of at least one six is 1 − 0.482 ≈ **0.518**, just over half.
```

**Q2.** Draw two cards from a shuffled deck without putting the first back. What
is the chance both are aces?

```answer
First card an ace: 4/52. Second card an ace, given the first was: 3/51.
Multiply: 4/52 × 3/51 = 12/2,652 = **1/221**, about 0.45%.
```

**Q3.** Roll a die. You may keep the number, or roll once more and keep the second
number whatever it is. What should you do, and what is your average score?

```answer
Rolling again is worth 3.5 on average. So keep 4, 5 or 6 (each beats 3.5) and
reroll 1, 2 or 3.

Half the time you keep, averaging 5. Half the time you reroll, averaging 3.5.
Average score: 0.5 × 5 + 0.5 × 3.5 = **4.25**.
```

**Q4.** A bag holds one fair coin and one coin with heads on both sides. You pick
one at random and flip it. It lands heads. What is the chance you picked the
two-headed coin?

```answer
Picture 4 picks: 2 of the fair coin, 2 of the two-headed coin.
- Fair coin, heads: 1 of the 2.
- Two-headed coin, heads: both 2.

3 heads in total, and 2 of them came from the two-headed coin. Answer: **2/3**.
```

**Q5.** A committee of 3 is chosen at random from 7 people, including Ana and Ben.
What is the chance both Ana and Ben are on it?

```answer
Number of possible committees: 7 × 6 × 5 ÷ (3 × 2 × 1) = 35.
Committees with both Ana and Ben: the third seat goes to one of the other 5, so 5.
Answer: 5/35 = **1/7**.
```

**Q6.** A bet pays 4 to 1: you win 4 for every 1 you stake. What chance of winning
makes it a fair bet?

```answer
Fair means you break even on average. You win 4 with chance p and lose 1 with
chance 1 − p: 4p − (1 − p) = 0, so p = **1/5**, or 20%.

Shortcut: a bet paying k to 1 is fair at 1/(k + 1).
```

## Traps

- **"At least one" read as "exactly one".** Use the complement.
- **Forgetting the base rate.** A good test for a rare condition still gives mostly
  false alarms. Count people.
- **Multiplying chances that are linked.** Drawing without putting back changes
  the second chance (Q2).
- **Ignoring what you were told.** "Given that" means cross cases out first.
- **"HTHTH looks more random than HHHHH."** Every exact sequence of five flips has
  the same chance, 1/32.

## Should you guess?

Some candidates report that wrong answers lose a point. Optiver has not confirmed
this. If they do, a blind guess among five choices loses points on average
(0.2 × 1 − 0.8 × 1 = −0.6). Cross out choices first. With two left, a guess
breaks even on average (0.5 − 0.5 = 0). With three or more left, it loses. If
wrong answers cost nothing, always answer.

## Worth memorising

- 1/6 ≈ 0.167, 1/8 = 0.125, 1/9 ≈ 0.111, 1/12 ≈ 0.083
- (5/6)³ ≈ 0.58, (5/6)⁴ ≈ 0.48
- Two dice, ways to make each total from 2 to 12: 1, 2, 3, 4, 5, 6, 5, 4, 3, 2, 1
- (1 − p)ⁿ ≈ e^(−np) when p is small. e^(−1) ≈ 0.37

## Where this comes from

The tools are standard probability. Counting people instead of using percentages
is from Gigerenzer and Hoffrage (1995). The format notes are candidate reports,
not Optiver's. Every number on this page is recomputed by a test script in this
repository (`scripts/verify-practice-docs.ts`).
