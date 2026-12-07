# 04 Intervals

**In plain words:** you are asked a quantity you cannot look up, and you give a
best guess and a range. The range is a claim about probability: it should contain the true answer as often as you say. Too narrow and you miss; too wide and you lose points. The skill is knowing how wide you actually are.

**What it trains:** estimating from known anchors, reasoning in orders of
magnitude, and calibrating how much you know.

**Prerequisites:** powers of ten; logarithms at a basic level (you only need to
think about ratios); the idea that a percentage error is a multiplier.

## 1. Why this is hard, and why it can be trained

- People are reliably **overprecise**. Asked for 90% ranges, people capture the
  truth far less than 90% of the time. The effect is well replicated, and the
  finding is that it can be reduced with feedback. [Research: Moore & Healy, 2008; Alpert & Raiffa, 1982]
- Calibration training works. Forecasters who get feedback on their estimates
  learn how wide to make their ranges. [Standard practice: Hubbard, 2014; Research: Lichtenstein & Fischhoff, 1980]
- **Implication:** your untrained ranges are probably too narrow. But the scoring
  rules reward width trade-offs, so you need *measured* width, not habitually
  wide ranges.

## 2. The method

### Step 1: classify the question (2 to 3 seconds)

| Type | Example | How wide to go |
|---|---|---|
| **Exact solve** | 2²⁰, or an expected value you can compute | Near zero. Compute it, and allow only for rounding. |
| **Anchored fact** | The height of a mountain you have seen listed | Narrow. Your width is your memory error. |
| **Fermi chain** | Litres in a swimming pool | Wide. Widen with each uncertain factor. |

### Step 2: estimate in log space

1. **Break it into 2 to 4 factors** you can anchor. For a pool: length × width
   × depth.
2. **For a vague factor, give a low and a high guess,** and use the geometric mean,
   √(low × high), not the average. Uncertain factors multiply, and the geometric
   mean is the natural centre of a multiplicative error. [Standard]
3. **Mental shortcut:** average the mantissas and the exponents separately. For
   example, for 2 and 400 the shortcut gives 3 × 10¹ = 30, and the exact geometric mean is √800 ≈ **28.3**. If the exponent sum is odd, multiply by √10 ≈ 3.16 instead. [Verified: √800]

### Step 3: set the band

- Choose a multiplicative band: low = median ÷ f, high = median × f.
- **Errors add in quadrature.** If three independent factors are each uncertain
  by ±25%, the total is about ±45%, not ±75%. [Standard]
- **Sanity checks.** Is the low value physically possible? Would the high value
  surprise you? If you would rather bet on a random wheel that hits your target
  rate, your band is too narrow.

## 3. Worked example: a Fermi estimate [Standard]

*How many litres of water are in a 10 m by 5 m pool, 2 m deep?*

- Volume = 10 × 5 × 2 = 100 m³.
- One cubic metre is 1,000 litres, so the answer is **100,000 litres** (exact).

For a practice estimate, suppose you only know the pool is "about 10 by 5" and
"between 1.5 and 2.5 metres deep." The geometric mean of the depth range is
√(1.5 × 2.5) ≈ 1.94 m. Your estimate is 50 × 1.94 ≈ 97 m³, about 97,000 litres. Your band should cover the spread from the geometric
   mean, roughly ×/÷ 1.3 to 1.5. The exact answer then lies inside it.

## 4. Scoring rules and what they reward

The guides mention several scoring rules. The interval (Winkler) score is well documented in the literature. Nothing says the test uses it. The others are reported by prep sites and are unconfirmed.

### The interval (Winkler) score [Research]

For a range [L, U] at confidence level 1 − α and a true value x:

**score = (U − L) + (2/α)(L − x) if x < L, + (2/α)(x − U) if x > U**, lower is better.

Example at 90% (α = 0.1), range [40, 60]:
- If the truth is 50, the score is 60 − 40 = **20**.
- If the truth is 70, the score is 20 + (2/0.1) × (70 − 60) = **220**. [Verified]

The penalty for a miss is large, which is why you should set L and U at the
honest 5th and 95th percentiles of your belief, not narrower.

### The ratio score (reported, unconfirmed)

Some prep sites report this rule: score L/U if the answer is inside the range,
otherwise zero. [Unverified]

Here Φ is the standard normal distribution function, and σ is the standard deviation of ln(your error). Under a log-normal belief with median *m* and log-standard-deviation σ, the
expected score for a band of factor *f* = e^k is e^(−2k) × P(hit), where
P(hit) = 2Φ(k/σ) − 1. Solving this numerically gives:

| Your uncertainty σ (about ±%) | Best band factor | Hit rate you should accept | Expected score |
|---|---|---|---|
| 0.05 (±5%) | ×/÷ 1.11 | 96% | 0.78 |
| 0.10 (±10%) | ×/÷ 1.19 | 91% | 0.65 |
| 0.20 (±20%) | ×/÷ 1.31 | 82% | 0.48 |
| 0.35 | ×/÷ 1.42 | 69% | 0.34 |
| 0.50 (±50%) | ×/÷ 1.49 | 58% | 0.26 |
| 1.00 | ×/÷ 1.59 | 36% | 0.14 |

These six rows are recomputed in `scripts/verify-practice-docs.ts`. The table is
also checked by grid search: the best band for σ = 0.2 is 1.31.

**What it means:**

1. **Never go wider than about ×/÷ 1.65.** For very uncertain beliefs the best
   half-width converges to k = 0.5, which is a factor of e^0.5 ≈ 1.65. A
   wide-and-safe range scores almost nothing even when it hits. [Verified]
2. **When you know the answer, go tight.** A ±11% band hits 96% of the time when
   your uncertainty is ±5%, and scores about 0.78.
3. **When you are clueless, accept low hit rates.** A 25 to 40% hit rate can be
   the right policy when the score rewards narrowness.
4. **Spend saved time sharpening your median.** Halving your uncertainty raises
   the expected score, from 0.48 at ±20% to 0.65 at ±10% in the table, but by less
   than double. [Verified against the table above]

**Only the ratio table is worked out here.** The guides' claim that the test
uses this rule is Unverified. Read the instructions on test day.

## 5. A calibration drill

Calibration improves with feedback, not with reading.

1. **Warm-up (3 min):** ten mental-arithmetic items under a 10-second timer.
2. **Interval set (10 min):** fifteen quantities from almanacs or lists, 45 to 60
   seconds each. Write your median, low, high, and the σ you felt.
3. **Score:** record hit or miss, and compute z = ln(truth ÷ median) ÷ σ.
4. **Weekly review:**
   - Hit rate by stated band. If you aimed for 82% and hit 55%, your σ is too
     small. Multiply it by about 1.8, the ratio of the z-scores implied by 82% (z = 1.34) and 55% (z = 0.76).
   - The standard deviation of z. For a calibrated estimator it is about 1. Above
     1 means overprecise, which is the usual finding.

**Write the question before you look up the answer.** Looking first makes every
guess look good in hindsight. [Standard]

## 6. Traps

- **Averaging instead of taking the geometric mean** of an uncertain product.
- **Adding errors in a straight line** (ranges too wide), or **ignoring that they compound** (ranges too narrow).
- **Going wide on exact-solve questions.** They are free points; give them near-zero width.
- **Treating the range as a guarantee.** It is a probability statement about one quantity.

## 7. Research notes

- Overprecision is documented in Moore and Healy (2008) and in the
  calibration literature. The exact hit rate varies by domain and by task.
  [Research]
- Calibration training with feedback: Lichtenstein and Fischhoff (1980) [Research]. Hubbard (2014), *How to Measure Anything*, is a practitioner book and is labelled [Standard practice].
- The Winkler (1972) interval score and the proper-scoring-rule framework are
  described in Gneiting and Raftery (2007). Read the original for the exact
  statement. [Research]
- The ratio rule, the claim that narrower correct intervals earn more, and the
  scoring details come from prep sites. None is confirmed. [Unverified]

## 8. What is not known

- The scoring rule for the real test.
- Whether intervals are asked for at all, or only point estimates.
- Whether the questions are Fermi chains, anchored facts or both.
