# 05 Order Books

**In plain words:** a market is a list of resting orders. Buyers wait at prices
below the market, sellers at prices above. When you trade, you take whatever is
resting on the other side. Two things are almost always true in these questions:
you buy at someone's ask and sell at someone's bid, and the quantity available at
each price is limited.

**What it trains:** reading a book, computing what an order actually pays,
spotting when two prices for the same thing disagree, and sizing a trade.

**Prerequisites:** the bid and ask; multiplying prices by quantities; weighted
averages.

## 1. The mechanics you need cold

- **Bid and ask.** The bid is the highest price a resting buyer will pay. The
  ask is the lowest price a resting seller will accept. The spread is ask minus
  bid. [Standard]
- **Market order.** It executes immediately against the resting orders, at the
  best available prices. The price is not guaranteed for a large order. [Standard]
- **Limit order.** It sets a worst acceptable price. If it does not fill, it
  rests in the book. [Standard]
- **Price-time priority.** Better prices fill first. At the same price, the
  earliest order fills first. On most venues, changing the price or increasing the size loses your place in the queue, while reducing the size usually keeps it. Some venues match pro rata instead, splitting fills in proportion to size. [Standard; venue rules vary]
- **Depth.** The quantity resting at each price. A big market order walks the
  book: it fills the best level, then the next, at progressively worse prices.
  [Standard]

**The one rule for every question here:** buying costs the ask, and selling earns
the bid. The mid price, (bid + ask) / 2, is for estimating fair value. It is never the price you
pay or receive.

## 2. Worked example: walking the book [Verified]

The asks, best first:
- 5 lots at 101
- 10 lots at 102
- 20 lots at 103

A market buy of 12 lots:
- The first 5 lots fill at 101: cost 505.
- The next 7 lots fill at 102: cost 714.
- Total cost 1,219 for 12 lots.

**Average price = 1,219 / 12 = 101.583.**

The trap is taking the best price (101) or the simple average of the levels touched
((101 + 102 + 103) / 3 = 102). The first ignores the depth. The second ignores the
sizes. Both are wrong.

## 3. Worked example: a combination [Verified]

Instrument A has bid 49 and ask 50. Instrument B has bid 29 and ask 30. A
composite E is worth 2A + B.

To **build** E yourself, you buy two A at their ask and one B at its ask:
- Cost = 2 × 50 + 30 = **130**. This is the implied ask of E.

To **sell** the composite synthetically, you sell two A at their bid and one B at
its bid:
- Proceeds = 2 × 49 + 29 = **127**. This is the implied bid of E.

Now compare with E's own quoted market. If E's bid is **131**, someone will pay
131 for E. You can build E for 130. You sell at 131 and build at 130, locking in
1 per unit of E. That is an arbitrage, before size and fees.

If E's bid were 129, there is no arbitrage in that direction, because you can build E
for 130 and would be selling it for 129. Check the other direction too. If E's ask were
below 127, buying E and selling the parts synthetically would lock in the gap. Check each
direction separately; do not assume one.

## 4. The arithmetic of combinations [Standard]

For any composite X = Σ wᵢ × instrumentᵢ:

- **Implied ask of X** (your cost to build it) = Σ over positive weights of
  w × ask, minus Σ over negative weights of |w| × bid.
- **Implied bid of X** (your proceeds from selling it) = Σ over positive weights
  of w × bid, minus Σ over negative weights of |w| × ask.

An arbitrage exists when the direct bid of X is above its implied ask, or the
direct ask is below its implied bid. Check both directions.

| Structure | Identity | What to check |
|---|---|---|
| The same item on two venues | A on venue 1 equals A on venue 2 | Is one bid above the other's ask? |
| Basket or ETF | E = Σ wᵢ × Aᵢ | Compare E's bid with the basket's implied ask |
| Spread | S = A − B | S's implied ask = ask(A) − bid(B) |
| Put-call parity (r = 0, European, no dividends) | C − P = S − K | A mismatch means a conversion or reversal |
| Box spread (K1 < K2, r = 0) | (C_K1 − C_K2) + (P_K2 − P_K1) = K2 − K1 | Box cost against the fixed payoff |

**Put-call parity example [Verified].** Stock 100, strike 100, call 5, put 3.
C − P = 2, but S − K = 0. The parity is off by 2, which points to a conversion
or reversal trade. Whether that trade is worth doing depends on costs, borrowing
and whether the quotes are executable.

**Triangular FX, a caution.** A cross rate such as EUR/JPY built from EUR/USD and
USD/JPY depends on quote convention. The product of the two legs' prices is a
shortcut, and it is only right once you have set up the direction of each leg.
Write the legs out before you multiply. [Standard]

**ETF arbitrage.** The ETF is tied to its basket through creation and
redemption. Interviewers often ask about the basis and the execution risk.
[Unverified as to format]

## 5. Sizing and the stop rule

- **Size of an arb** = the smallest of (quantity available on each leg ÷ its
  weight), rounded down.
- **Walk the depth.** When the top level runs out on one leg, reprice with the
  next level. Keep going while the marginal edge is positive.
- **Stop when the marginal edge is zero or negative.** Extra fills at zero edge
  add risk and no profit.
- **If no inequality holds, the answer is "no arbitrage."** That is a valid answer.

## 6. A scanning routine (30 to 60 seconds per screen)

1. Write each relationship as one line, for example E = 2A + B.
2. Look for the same item quoted twice, and check whether one bid exceeds the
   other's ask. This is free money if it exists.
3. For each composite, build the implied two-sided market from bids and asks.
   Never use mids.
4. Compare the direct price with the implied price, in both directions.
5. Size the trade and walk the depth if the top level runs out.
6. Subtract fees, which are paid per leg.
7. Stop when the edge is zero.

## 7. Traps

- **Mid prices.** The most common error. You cannot trade at the mid.
- **Ignoring the weight** when sizing, especially for composites with a 2 or a 3.
- **A sign error on the short leg** of a spread.
- **Ignoring depth,** or going past zero edge.
- **Not saying "no arbitrage"** when that is the answer.

## 8. Drill plan

- Work each identity in section 4 by hand, twice, until the directions are
  automatic.
- Do ten scans from section 6 on made-up books. Time each one.
- Re-do every mistake after 48 hours.

**On this site:** *Order Book* drills the walking-the-book arithmetic from
section 2. Its generator is seeded and its answers are checked by a separate walk
through the depth.

## 9. Research notes

- Further reading: Harris, *Trading and Exchanges* (2003), for market structure; Hull, *Options, Futures and Other Derivatives*, for parity and the box spread.


- The mechanics in section 1 are standard market-microstructure material. Read
  the exchange's own rulebook for any specific venue, because priority and
  matching rules differ. [Standard; venue-specific]
- The implied-price formulas are direct consequences of trading at the bid and
  ask. [Standard]
- A conversion (long stock, long put, short call) or reversal is the trade that exploits a parity gap. Creation and redemption is how an ETF's shares are created from, or returned to, its basket. Pro rata means fills split in proportion to size.
- The put-call parity identity holds in frictionless markets. Real conversions
  are limited by borrowing costs, dividends and early exercise. [Standard]
- The guide's example identities and its statement that ETF basis is a standard
  interview theme come from prep sites. [Unverified as to frequency]

## 10. What is not known

- The venue's matching rules for the test, if any.
- Whether any question uses fees, and what they are.
- Whether the questions are arithmetic only, or require a judgement about risk.
