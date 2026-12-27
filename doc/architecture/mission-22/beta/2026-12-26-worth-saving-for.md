# Something worth saving for over two outings

26 December, for OR-11670 (gamma), which nobody has begun. DR-467 asks the same question at the close-out: whether a
consequence is recognised and used over two outings. This page says what coin buys today, what a player is told of it,
three small designs, and what a proof of one of them measured. For the lead and whoever builds it. Of what is here
only the finds led to a buyer are in the game (OR-12210, the last section but one); the rules tried for a thing on
account are written in one spec, test/small/on-account.

**In short.**

- Plenty costs more than one outing brings. The page almost never says so, and only a debtor is given a use for coin.
- A dear thing taken **on account** is the design to build: half down, it goes along now, the other half owed at home by
  market day. The second outing is then for something.
- The proof half works. The errand holds in a tiny world, and careful players can pay: nine of twelve by the second
  homecoming. Players led by the page mostly come home too poor to begin, and of ten who owed 50 coin five paid.
- The thing itself made no dependable difference to the outing after. It has to open an act, not add to a number.
- So two pieces come first: finds led to a buyer (OR-12210, built the same day), and an errand that is not dropped for
  other business.

## What coin buys today

Every start has 12 to 20 coin. Prices as the rules give them, read from each world's facts.

| World | Dear wares in the first town | Lessons | Else |
|---|---|---|---|
| s0 | arms and armour 30 to 100 (splint 70, plate 100); wonders 80 to 2,500 (cloak of protection 100, ring of strength 150, boots 200) | none | the Company's old hand 300, tally-hand 20; restoration 100; the loft 8 a week or 15 outright, its cellar 25, its still-room 40 |
| iscoed | handaxe 40, longbow 120, greatsword 120, banded 240; glossary 80; mule 30 | 35, 55 | fen-boat 30, a fine 20 |
| a1 | halberd 36, longsword 60, chainmail 200; glossary 80; mule 30 | 20, 50 | a fine 20 |
| thorn | scimitar 60, longsword 60, greatsword 120, chainmail 200; glossary 80; mule 30 | 30, 60 | a fine 20 |
| kite | rings and amulets 50 to 300, wardstone 600; shortbow 60, greatsword 120, banded 240; glossary 80 | 20, 60 | |
| s8 | potions 40, elixirs 100, barkskin 120; scrolls 100 to 200; lamellar 180; glossary 80 | 30, 50 | |

- The five drawn towns also have the old hand (300), a tally-hand (20), travellers for 6 to 8, raising the dead (150),
  restoration (100) and a place in the Company (10).
- A ring, a cloak or armour changes a check or a blow. A lesson gives a feat or a spell. The still-room gives a healing
  draught a week and the cellar six rations. The old hand comes along for as long as the company goes down.
- Nothing mends gear, and nothing buys a toll out (3 coin a week). A house can be bought in the reference town alone.

**The gate's numbers, checked** (batch-1226ab, 0d0e7047c6). A day's coin is 2.89 times a kit and the dearest ware in
iscoed, 3.35 in a1 and 2.38 in thorn. The band is 0.5 to 3, so a1 alone is outside it. That is the coin there is to be
had, not the coin brought home. The median purse of its eleven lives is 62, 90, 131, 253, 379. The 120 or so given for
the fifth trip is one median less another; the median life's own fifth trip is 49.

## When a player hears of it

Ten lives were led by the page alone, to four homecomings where they got so far.

| Life | Coin at each homecoming | Carried and not sold |
|---|---|---|
| s0 warrior | 22, 16, 15, 14 | |
| kite warrior | 10, 10, 34, 25 | an aquamarine worth 125, from the first outing on |
| kite mage | 8, 8 | |
| a1 warrior | 6, 5, 17 | |
| a1 mage | 6, 28, 21, 21 | |
| thorn warrior | 6, 24, 22, 19 | a garnet worth 30, a bell worth 12 |
| thorn thief | 6, 4, 10 | the bell |
| s8 warrior | 6, 6, 2, 1 | |
| s7 warrior | 6, 49, 38, 10 | a jet necklace worth 35, an amethyst worth 34 |
| s2 thief | 6, 3, 1, 0 | a song tablet worth 70, at the last |

- The first word of a thing beyond the purse on s0 is at the first homecoming (press 30, 22 coin), and only if the
  player asks for it: "I go down again for 300 coin, and stay with you as long as you go down." No life led by its page
  asked. In all ten, one thing for hire or sale was said to cost more than the purse: a hand at 7 coin, in s8.
- Dear wares stand quiet inside Trade with their price. Teachers say their fee at once ("Come back with 30 coin").
  Raising, restoration, the loft outright, the still-room and the cellar are not named until the purse holds the price
  (OR-12211). The other large sums told are pay, not prices.
- **Then nothing is done with the coin.** The page gives a use for it to one life only, the debtor's. Any other carries
  its finds past the counter (OR-12210; since mended, below).

## Three shapes

| | A. Put by | B. On account | C. The house, a room at a time |
|---|---|---|---|
| The page says | "Leave 50 coin on the ring of strength. Levan keeps it for you till the tenth day." | "Take plate mail on account of Mabel, 50 coin now." Then: "50 more within ten days." | "Finnan would sell you the loft for 15 coin, and there is room under it for a cellar." |
| Saved for | the rest of the price | the half still owed | 15, then 25, then 40 |
| The first outing changes the second by | a thing waiting at home; the outing is for its price | a thing in hand on it, and a day to be home by with the rest | rations or a draught ready for it |
| Fails when | the day passes: the ware goes back on the shelf, and the deposit with it | the day passes: that counter is shut until it is paid | never; it only waits |
| Given up | a third of the price, and its use till then | half the price, and freedom to stay out | supplies for the next trip |
| Built from | `buy_item`, a day kept as the debt keeps it, two aims | `buy_item`, the debt's three aims, `refusesService` (services.kyr) | houses.kyr as it stands, and lines to tell of it |
| Cost | small: one rule file, a template to a ware, an aim to a trader | small to middling: the same, and the careful player taught to pay | smallest: words, and a house in the drawn towns |
| Risk to the gate | the deposit reads as a poorer return unless counted with `invested` | the same; nobody fell for it, and it made the deep no easier that could be seen | none in the bands; little changes in play |

**A** is nearest the row's own words, but nobody else buys from the shelf, so a deposit gains nothing that waiting does
not. It needs a rival who would have the thing, and one that is real. **C** is mostly built and should be told of
whatever is chosen (OR-12211), but a store of rations does not alter an outing's purpose.

**B is recommended.** It alone makes the second outing different from the start: the thing is along, and so is the
debt. Half down is what a dealer pays for the thing, so taking it and selling it on makes no profit. It turns the row's
order round (used, then earned, where the row says earned, then used), which the lead should accept or refuse first.
What the readings ask of it:

1. **The day is market day, the fifth, not the tenth.** Careful players had paid by day 2, so ten days press on nobody.
2. **The thing opens an act the first outing saw and could not do.** A ring of strength for a door that would not give
   (test/small/haggle has one), a boat for water that turned the company back (iscoed has a fen-boat at 30). Armour is
   not enough: see the proof.
3. **It is offered by the trader, in words, at the first homecoming with something to put down,** and may be passed by.
   The aims are then the player's own bargain, and not made up by the engine (DR-467).
4. **While it is owed, the page does not lead to spending the coin,** and other aims wait or say what they put at risk.

## The proof

Three questions, the first two in doubt from the start. The scripts were scratch; the spec is on the branch.

**1. Does the page alone carry the errand?** In a tiny world, yes (test/small/on-account): out to the grave, home with
an idol, to the counter, paid. It needs three aims in turn, as the debt has: go out, come home with a find that would
sell, pay. With the last alone the company stood at the counter with nothing to pay. Past the day the counter shuts.

**2. Does it do so in the game's own worlds?** The debt origin asks the same with the same three aims: 50 coin by the
fifth day. Twelve such lives were led by the page, and ten gave a reading. **Five paid, all by day 2.**

| Life | Owing 50 coin | The same life owing nothing: most coin at a homecoming |
|---|---|---|
| a1 warrior | paid, day 1 | 17 |
| thorn warrior | paid, day 1 | 24 |
| s2 thief | paid, day 1 | 6 |
| s2 warrior | paid, day 1 | not played |
| a1 thief | paid, day 2 | not played |
| s0 warrior | not paid by day 7; 31 coin on day 1, a hire before it and one after, and by day 4 other aims had it in another town | 22 |
| s0 thief | not paid by day 11 | not played |
| kite thief | not paid by day 6 | not played |
| s8 thief | not paid by day 4 | not played |
| thorn thief | hurt, and led nowhere from a stable on day 1, with 31 coin | 10 |

The aims do bring coin home that is otherwise left. Both lives of s0, the reference seed, failed; both of s2, which has
the same first town, paid. The debt also has the inn's word of where to look, so the comparison flatters the aims.

**3. Can it be paid, and what does the thing change?** Seventeen careful lives in the reference town (s0 to s20, those
that begin there), three trips each, with B, with A, and with neither.

| | Neither | A. Put by, a third down | B. On account, half down |
|---|---|---|---|
| Begun at the first homecoming | | 14 of 17 | 12 of 17 |
| Paid by the second homecoming | | 8 of 14 | 9 of 12 |
| Paid by the third | | 11 of 14 | 11 of 12 |
| Median purse at each homecoming | 62, 111, 145 | 62, 61, 114 | 62, 59, 108 |
| The same, with the coin paid for the thing | | 62, 111, 179 | 62, 123, 168 |
| Under 20 coin at the third | 0 | 0 | 4 |
| Trips 2 and 3 bring more, or less, than with neither | | 4 more, 1 less | 4 more, 7 less |
| Second trip goes deeper, or less deep | | 0, 0 | 1, 1 |

- **B can be paid, and it changes little of itself.** Its lives brought home 2,402 coin on the two trips against 1,870,
  but s5 and s7 made all of that gain, and the other ten brought 283 less. With A the second trip's takings are the
  same to the coin (1,049), as they must be with the thing still in the shop.
- **The gate's purses would fall,** by nearly half at the second homecoming and a quarter at the third, unless the coin
  paid is counted as `invested`, as the old hand's hire is. Four lives with under 20 coin at the third homecoming are
  the real price.
- **Led players could seldom begin.** Of the ten led lives, one had 30 coin by its second homecoming, which is half of
  banded armour at 60. With their finds sold it would have been three.

A first set of these readings was thrown away: a payment written on the world is undone at the next command, since coin
is counted from the members' purses, and it had made B look better than it is. `Journey.coin` is the way that lasts.

## Why test/worth-saving-for is red

Not mended: there is no plain fault, and the one easy change would loosen it.

- It asks that more than five lives take the old hand on, and three do. All seventeen lives were read again here at
  ed4e83f652: s1, s2 and s10. The nightly had s1, s2 and s14.
- She is counted only if the purse holds 300 by the fourth return. The median purse there is 206, and s14 had 298 and
  then 284, s6 287. By the fifth return nine hold it. Her price sits just above most purses, so any change to play moves
  the count.
- The other three claims hold. The middling trip before her brings 128, under the 150 asked; the trips with her bring
  666 coin against 347 alone; nobody falls either way.
- "A quarter of them at the least" was written for 21 lives. The sample was cut to 17 on 25 December (480aa657e4) with
  the bar left at more than five, which is over a third. A quarter of 17 is five lives, and three would still fail it.
- The count fell between 43fc24aedc and 7bc5f2c2df. The commit was not found. OR-11783 holds the defect.

## A find led to its buyer (OR-12210)

Built the same day, after the readings above. A company home with a thing somebody in the town would buy has a row for
it among its four: "To Falkor's herb-shop, to sell the aquamarine", 125 coin. One rule of the engine's (Laden).

- It is in a deal's green, and gold only where the aim followed is short of coin. No aim is made up for it.
- It stands before the gold where the gold leaves the town, or goes down under it. Otherwise it stands after it.
- It is not shown to the hurt, with one of the company down, with somebody to be freed or taken home, before an aim the
  day would take, or with a debt's coin already in the purse. An aim that the evening takes and the morning gives back
  does not hold it off. Nor is it shown for a thing that an aim held asks after, somebody's own thing, or one worth
  under 3 coin to a dealer.

The same ten lives, led by the page alone to four homecomings, before (ffef0cd58a) and after (on 8460b0bc91); s2's
thief was read on to a fifth, both of hers on 8460b0bc91:

| Life | Coin at each homecoming, before | After | What was sold, and to whom |
|---|---|---|---|
| kite warrior | 10, 10, 34, 25 | 10, 135, 140, 127 | the aquamarine, 125, to Falkor the herb-wife |
| s7 warrior | 6, 49, 41 | 6, 49, 110, 130 | a jet necklace, 35, and an amethyst, 34, to Garret the storekeeper |
| thorn warrior | 6, 24, 22, 16 | 6, 24, 52, 46 | a garnet, 30, to Leofric the apothecary |
| thorn thief | 6, 4, 44 | 6, 4, 44 | a bronze mirror, 12, to Leofric |
| s8 warrior | 6, 6, 2, 1 | 6, 6, 2, 4 | a keepsake, 3, to Taklinn the smith |
| a1 mage | 6, and fell on day 4 | 6, 7, 4, 17 | nothing at home; a quartz and a moonstone, 7 each, to a salter in another town |
| s2 thief | 6, 3, 1, 0, 20 | 6, 3, 1, 0, 86 | a song tablet, 70, to Pelakra the storekeeper |
| a1 warrior | 6, 5, 17, 42 | the same | nothing to sell |
| s0 warrior | 22, 16, 15, 14 | the same | nothing to sell |
| kite mage | 10, 10 | the same | nothing to sell |

- **Sold.** Six lives came home with a find worth 3 coin or more and set out again. Before, none of the six had sold
  it, over eleven settings-out; now all six sell it at the homecoming it comes home on. Of finds worth 30 or more it
  was none of four, and is four of four.
- **What reading on found.** At four homecomings s2's thief had only just brought her tablet home. Read on, she left
  with it, for two reasons since mended: her errand by daylight counted every day as one the day would take, and
  Pelakra, who had asked her something, counted as a matter to be dealt with before any sale.
- **Read again on 79aa3d5145** (27 December), where the game had moved: the six that had sold. Five of them bring a find
  home and set out again, s8's warrior finding none. Without the rule none of the five sells it, and with it four do:
  the same things to the same buyers, for kite, s7, thorn's warrior and s2, which are all four of the finds worth 30 or
  more. Thorn's thief goes out with her mirror, worth 12: its row had stood on six pages while she went to bed and took
  three perks, and a row passed over so often gives its place (OR-12213).
- **Thirty coin by the second homecoming.** One life had it on coming home, and now two. Counted on setting out again,
  one had it and now three.
- **What it does not do.** The other four had nothing to sell in their own town, and three of them are as poor as they
  were; a1's mage, who fell on day 4 before, lives to a fourth homecoming.

## Not checked

- No life was played with B's rules in a world of the game; questions 2 and 3 come at it from either side.
- Iscoed was not played: it has neither the debt nor the plain start. Two debtors, the warriors of kite and s8, ran out
  of the time allowed, still owing; no mage's debt was read.
- Every careful life is a warrior in the reference town. The row asks for a second calling with another thing.
- The list of wares each careful life wanted was chosen by hand, so nothing here says which ware a player would want.
- The bands were reasoned from these lives. The world gate was not run, nor CI, nor the full small suite.
- Dear wares standing quiet in Trade is read from the code and its spec, not from a page.
- Four specs set coin on the world as the void readings did (test/drove-answers, test/shops, test/sitting-out-the-night,
  test/small/ways-kept). Each was read since, and still tests its claim: it reads the page before any command that would
  undo the change, or raises the member's own purse as well.
