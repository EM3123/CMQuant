# Order Books

> You see prices for a few related things, and you look for trades that lock in a
> profit. Almost every question comes down to one rule: **you buy at the ask and
> sell at the bid**, and only so much is available at each price.

## What you will see

The format is not public. Reports describe screens of related instruments, each
with bids, asks and sizes, and a short time (about 15 minutes in total) to find and
size the profitable trades. Read the rules on screen first: fees, whether partial
fills count, and whether a combined product can be swapped for its parts.

## The words you need

- **Bid:** the best price someone will pay right now. If you sell, you get the bid.
- **Ask** (or offer): the best price someone will sell at. If you buy, you pay the ask.
- **Spread:** ask minus bid.
- **Size:** how many units are available at that price.
- **Mid:** halfway between bid and ask. Useful for "what is it worth?", but **you can
  never trade at it**.
- **Walking the book:** a big order uses up the best price, then fills at the next,
  worse price, and so on.

## Worked examples

### 1. Walking the book

*Sellers are offering 5 at 101, 10 at 102 and 20 at 103. You buy 12. What is your
average price?*

- The first 5 fill at 101: 505.
- The next 7 fill at 102: 714.
- Total 1,219 for 12 units, so the average is 1,219 ÷ 12 ≈ **101.58**.

Not 101 (that ignores that only 5 were there), and not 102 (the plain average of the
prices ignores the sizes).

### 2. A product made of other products

*A is quoted 49 bid, 50 ask. B is quoted 29 bid, 30 ask. Product E is worth exactly
2 A plus 1 B, and E is quoted 131 bid. Is there a profit?*

1. **Cost to build E yourself:** buy 2 A at the ask and 1 B at the ask:
   2 × 50 + 30 = **130**.
2. **Someone will pay 131 for E.** Sell them E at 131, and build it for 130.
3. You lock in **1 per E**.

Always check the other direction too. If you can sell the parts for 2 × 49 + 29 =
127, then anyone *selling* E below 127 is also giving away money.

### The general rule

For any product made of parts:

- **Cost to build it** = buy every part you need at its ask (and, for any part
  you must sell, get its bid).
- **Money for taking it apart** = sell every part at its bid (and buy any part you
  owe at its ask).
- **Profit exists** if someone bids more than the cost to build, or offers it for
  less than the money from taking it apart.
- **How many?** The smallest of: the size on each leg divided by how many of that
  leg one product needs. Then check the next price level, and stop when the edge
  per unit hits zero.

## Try these

About 90 seconds each.

**Q1.** Buyers are bidding 99 for 10, 98 for 15 and 97 for 25. You sell 20. What do
you receive in total, and on average?

```answer
- 10 at 99 = 990.
- The next 10 at 98 = 980.

Total **1,970**, an average of **98.5**.
```

**Q2.** The same share trades in two places. Place 1: 100.2 bid, 100.4 ask. Place 2:
100.6 bid, 100.8 ask. Is there a profit?

```answer
Yes. Buy in place 1 at its ask, 100.4, and sell in place 2 at its bid, 100.6.
Profit **0.2 per share**.

The quick check: is one place's bid above the other's ask?
```

**Q3.** A is 20 bid, 21 ask. B is 9 bid, 10 ask. A spread S means "own one A, owe one
B", so S = A − B. S is quoted 12.5 bid, 13 ask. Is there a profit?

```answer
Build S yourself: buy A at 21, sell B at 9. Cost **12**.
Someone bids 12.5 for S. Sell to them, build it for 12: **0.5 profit per unit**.

The trap is the minus sign: for the part you sell, you get its *bid*.
```

**Q4.** A is 30 bid, 31 ask. B is 15 bid, 16 ask. E = A + 2B, and E is quoted 61 bid,
62 ask. Is there a profit?

```answer
Cost to build E: 31 + 2 × 16 = 63. Money for taking it apart: 30 + 2 × 15 = 60.
E's bid of 61 is below 63, and its ask of 62 is above 60.

**No profit.** "No profit" is a correct answer; do not force a trade.
```

**Q5.** E = A + 2B. Someone bids 66 for up to 10 E. You can buy A at 31 (50
available) and B at 16 (12 available). How many E should you sell, and what is the
profit?

```answer
Cost to build one E: 31 + 2 × 16 = 63. Edge: 66 − 63 = 3 per E.

How many? The bid takes 10. A allows 50. B allows 12 ÷ 2 = 6, because each E needs
two B. The smallest is **6**.

Profit: 6 × 3 = **18**.
```

**Q6 (stretch).** A share is at 100. A call and a put, both with strike 95 and the same
expiry, cost 8 and 2. Interest is zero. Is there a profit?

```answer
Owning the call and selling the put always ends the same as owning the share and
owing 95. So call − put should equal 100 − 95 = 5. Here it is 8 − 2 = 6: the call is
1 too expensive.

Trade: sell the call (+8), buy the put (−2), buy the share (−100). You pay 94 now,
and at expiry you always end up selling the share for 95. **Profit 1.**
```

## A routine for each screen

1. Write each relationship on one line, for example E = 2A + B.
2. Look first for the same thing quoted in two places. Is one bid above the other
   ask?
3. For each product, work out its cost to build and its money from taking apart,
   from bids and asks. Never from mids.
4. Compare with the product's own bid and ask, both directions.
5. Size the trade, and walk to the next level if the first runs out.
6. Take off fees if there are any, once per leg.

## Traps

- **Using mid prices.** The most common mistake. You cannot trade at the mid.
- **Ignoring the weight.** If a product needs 2 B, B's size only covers half as many.
- **Getting the sign wrong on a part you sell.** You receive its bid.
- **Going past zero edge** when walking the book.
- **Not saying "no profit"** when that is the answer.

## Where this comes from

This is standard market mechanics; Harris, *Trading and Exchanges* (2003), covers it
in depth, and Hull covers the call-and-put relationship. The format notes are
candidate reports, not Optiver's. Every number on this page is recomputed by a test
script in this repository (`scripts/verify-practice-docs.ts`).
