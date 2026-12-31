# Why coin poses no choice (30 December 2026)

A diagnosis for OR-13781, under DR-627. Nothing was built. In short: **the strongest help is nearly free, and the dear
things do little.** A person to go with you cost 0 to 6 coin in these lives, and eased between a fifth and a half of
the deep's fights. The best armour cost 70 to 100 and eased about a seventh. So no two uses of one purse compete, and
the page does not say that they might.

## How it was read

Five new lives in the reference country followed the page's own lead: a warrior and a mage on talirawe, the same two
on pufopude, and a thief on fowigono. Three of them came home three times. The thief came home twice, and then her
company fell. Pufopude's mage came home once, and was then led nowhere at the deep's gate. I read their homecomings
page by page, and opened every keeper's talk and Trade at three of them.

From kept homecomings I then bought one thing at a time and read two results: **the next outing**, by the page's lead
for 45 or 60 steps, over one to four draws of the fights; and **the company's own reckoning** (`DangerSense`) of the
50 to 59 bands of the deep, before and after.

The wider numbers are last night's (run 52708380356): 32 careful lives (earnings) and 16 led lives of 100 moves (met).

## The homecomings

| Life | Return | Coin after the sale | The page says is needed | Bought |
|---|---|---:|---|---|
| Talirawe, warrior | 1 | 78 | nothing | nothing |
| | 2 | 203 | a bed, food, a light | bed 1, ration 2, torch 1 |
| | 3 | 220 | food, a light | ration 2, torch 1 |
| Talirawe, mage | 1 | 3, and goods worth 144 unsold | nothing | nothing: the trader refuses her |
| | 2 | 8 | a bed; one more beside her | bed 1; a mage joins for nothing |
| | 3 | 13 | healing, a bed | dressing 2, bed 1 |
| Pufopude, warrior | 1 | 147 | nothing | nothing |
| | 2 | 433 | a bed, food; others beside him | bed 1, ration 2; three join, free by a perk |
| | 3 | 478 | nothing | nothing |
| Pufopude, mage | 1 | 75 | nothing | nothing |
| Fowigono, thief | 1 | 72 | nothing | nothing |
| | 2 | 72 | healing, a bed; one more beside her | dressing 2, bed 1, a cleric 3 |

The most spent at any of these twelve homecomings was 6 coin. The careful lives hold a median of 140, 275 and 317 coin
at their first three returns. The 16 led lives never entered the smithy, and between them bought six goods that were
not food.

**As a person would feel it.** The first return is a pleasure for one press: the finds go over the counter and the
purse jumps from 5 to 147. Then the page says "To the founder's vault", and the coin has no more to do with anything.
The trader has seen you look at the wand, the boots, the ring and the belt, "and not for looking at": no price, and no
word of their use. Plate stands in the smithy, which no row mentions. The second return is housekeeping, done well and
quickly. By the third the purse is a score.

## The causes, by how much each takes from the decision

**1. The things that change an outing cost almost nothing.** They are people and light.

| From this homecoming | Bought | Coin | Fights of the deep made easier (harder) | The next outing |
|---|---|---:|---|---|
| Talirawe, warrior, 1st (78) | nothing | | | 8 rooms, +42 coin, twice |
| | a hand | 0 | 33 (0) of 59 | 13 rooms, +185; 7 rooms, +42 |
| | lantern and oil | 8 | | 11 rooms, +87, and he fell; 10 rooms, +87 |
| | splint mail | 70 | 8 (0) | 7 rooms, +42, twice |
| Pufopude, warrior, 1st (147) | nothing | | | 8 rooms, +95, four times |
| | a hand | 4 | 13 (6) of 50 | 11 rooms, +216, four times |
| | lantern and oil | 8 | | 14 rooms, +277, once |
| | plate mail | 100 | 8 (4) | 8 rooms, +95, twice |
| Fowigono, thief, 1st (72) | a hand | 6 | 21 (0) of 54 | she lived in the draw that had killed her |
| | leather | 12 | 0 | the same in three draws of four |
| Talirawe, warrior, 2nd (203) | nothing | | | 3 rooms, +2, twice |
| | a hand | 4 | 11 (1) of 53 | 7 rooms, +75, twice |
| | lantern and oil | 8 | | 8 rooms, +108; 7 rooms, +75 |
| | plate mail | 100 | 7 (0) | 3 rooms, +2, twice |

The prices of the twelve in the village are in `data/generation/town/village.kyrt` and are held to a new life's purse
by `src/world/village-folk.ts`. That is right for the first of them, and nobody's price ever rises. The hand at the
healer's fire asks 20, "more than a first return pays" (a comment in `notice.kyrt`). A first return now pays seven
times that.

**2. The dear things do little, and some do nothing.** A potion of healing (40) and the wand of bless (150) eased no
fight in any reckoning. In every led fight read, here and last night, nobody drank a potion except in one trial.
Armour is one ladder, so the smith's shelf asks only for the most one can pay. The prices and shelves are in
`src/world/reference-settlement.ts` (`dearer`, `dear`).

**3. The page never sets a purchase against a need.** At the second return it does say a real need, in three lives of
five: "Your aim's fight is beyond the company as it is: ask Avelina Pike, at the church of Lugh, to go with you"
(`Outmatched.need`, `src/presentation/outmatched.ts`). A person is the only answer it knows. `town-first.ts` knows a
sale, food and a bed, and no gear. The armour's row says "better than your chain mail" of banded, splint and plate
alike (`src/ui/purchase-compare.ts`), and those rows stand in a house that no page leads to.

**4. The light is bought by the hour.** With 200 coin in hand the page leads to one torch for 1 coin
(`light-sought.ts`), and the third and fourth trips turned home after an hour. A lantern with oil lasts six hours, for
8 coin.

**5. The crypt's prize is worn or sold, and nobody says so.** It sells for 50 or 75, and worn it eases about one fight
in twenty. Last night twelve lives carried one, and none wore it (`finds-first.ts` leads to the taking alone).

**6. One life in this reading had no economy.** Talirawe's trader turns a mage away, and says why. The page then leads
her below, and never to the ways of mending it (OR-13800).

## Where the claim is partly wrong

- Coin is not useless by its prices. A first return buys plate, and the careful lives' second reaches the wand. The
  gate is right that fewer now find a new ware within reach at the second return: 66 in a hundred, where 75 is the
  least.
- The page is not silent. It states the need for people, and lives that heed it live longer.
- For a frail company a purchase does decide things. It is the purchase of a person, at 3 to 6 coin.

So more wares, or more coin, would not mend it. The prices stand the wrong way round to their worth.

## One proof slice, proposed and not built

**The first hand comes for the asking; the second is dear, and the trader says beside what.**

1. *Price.* Once the company has been below the church and somebody travels with it, whoever in the village still
   would come asks **90 coin**. This is one rule in `village.kyrt`'s `for_hire` section, with one greeting that says
   the new price. The first hire, and so the opening, is as it was. A company that has lost everybody pays the old
   price. The two who ask nothing after a first descent ask it too, and the pilgrim's sentence about that is changed.
2. *Said.* The trader's line about the wand and the boots is said now, once, as the first sale is counted out. In its
   place he names both uses with their prices: "'Ninety coin would take Joyce Bywater down with you,' says Cedric. 'Or
   there is plate at the smithy, at a hundred. That purse is not both.'" He names the best armour that somebody here
   can wear and pay for. For a purse of 72 or 78 he says that the crypt's prize would make up the difference.

Ninety is chosen against the purses read. Neither 147 nor the careful lives' 140 buys both the hand and any armour
from banded mail (60) up. A purse of 78 buys splint (70), or the hand if the cloak is sold.

**Its acceptance**, from pufopude's warrior at his first homecoming, kept:

- After the sale one page says both uses, each with its price, and the purse holds either and not both.
- Each, bought, eases at least a tenth of the deep's fights in the company's own reckoning, and by more than it
  hardens.
- With the hand, the led outing goes at least two rooms farther than with nothing, over four draws.
- With plate, something of that outing differs that the player is told of. **Today this fails**, so it is the first
  thing to try: if plate cannot be made to matter there, the slice has raised a price and made no choice, and should
  not land.
- The first hire of a new life costs as before, for each calling.

The first and last are small specs; the middle three belong to the night.

**It could break:** `test/village-folk` (each says their own price), `test/small/village-trade` (the trader's line),
`test/small/village-hours`; the led lives' survival, since a third companion now costs a trip's coin; `Outmatched`,
which says a price beyond the purse only to somebody alone, so that a company of two would be told nothing; the perk
Good Company, which makes hires free and would be worth far more; and the earnings gate, whose careful lives hire.

**Left out on purpose:** the light. Raising its price would be a tax on seeing. It wants the page to lead to a lantern
once there is coin for one, which is a mending and no decision.

## Not known

- Led play is the page's lead, and no person's judgement. Nobody blind has played these homecomings.
- Each outing is one to four draws, stopped at 45 or 60 steps, so several of the longest were still below.
- The reckoning plays few trials of a fight, and plate "hardening" four of them is a measure of its noise. I did not
  establish whether it ever drinks a potion or lifts a wand, so their nothing may be partly the instrument's.
- No trial tested a 90-coin hand, nor what the led lives would do without a cheap third.

## What each dear thing is worth, by hand (30 December, later)

Pufopude's warrior, level 1 with a hired cleric, at his first return. Each fight of the first deep that is neither won
nor lost already (18 of them), fought 100 times on the same draws with the thing and without; the potion drunk at half
strength, the wand lifted on the first turn. *Told*: whether the page's reckoning of a fight moved.

| With | Price | Won, of 100 | He falls | Told, before | Whose fault |
|---|---|---|---|---|---|
| Nothing | | 60 | 44 | | |
| Plate for his chainmail | 100 | 68 | 35 | yes, 6 of 18 easier | nobody's: it counts |
| Potion of healing | 40 | 65 | 38 | never | the fight's own play: all of it |
| Wand of bless | 150 | 65 | 40 | never | the fight's own play: all of it |
| A third companion, a warrior | 3 to 6 | 72 | 36 | yes | |
| Without the cleric he has | | 21 | 79 | yes | |

- **The first companion is worth everything, and the second about what plate is.** The hired hand that eased 33 fights
  above was a first or a frail company's one. For a mage with one friend, a warrior's hand is 41 to 91.
- **Plate gives what the SRD gives.** It turns two more than his chainmail; the SRD's own, with its limits on
  Dexterity, comes to the same two for him. The rules are left alone.
- **A potion was never drunk by any fight that was fought for him**, and so by none that the reckoning plays. Mended
  (OR-13803): the same fights left to the company are won 64 in 100 with it, and 59 without (60 draws).
- **The wand stood last of a fight's moves**, scored at nothing. Mended (OR-13804). A turn fought for him still leaves
  it in the pack, at thirty coin a charge, and the reckoning still says nothing of it.
- **What is bought hardly alters a led outing**, for the page leads past the fights it would turn. Of the 18 it leads
  into 5, with plate into 8, with plate and a potion into 10. In one draw of four the potion kept the cleric up, and
  the outing saw 14 rooms and not 8.

**A floor deeper.** The same warrior at his fourth return, level 2 with three friends, against all 28 bands from the
still water down: 16 are won always or nearly, and 7 never, by whatever he buys (three oozes, the mouther, the
discerner, both destroyers of minds). What is bought is felt at the other five, and most at a leader:

| | The keeper: won, he falls | The clay golem: won, he falls |
|---|---|---|
| Nothing | 65, 58 | 32, 85 |
| Plate | 73, 43 | 35, 83 |
| Wand of bless, lifted | 82, 25 | 50, 65 |
| A fifth companion | 65, 50 | 48, 73 |

So a leader near the company's own strength is where a purchase is a question, and one far beyond it asks nothing.
These are 60 draws each, so a difference under ten in a hundred is not to be leaned on.

## Three ways from one homecoming, as things stand (30 December, evening)

Read for OR-13781 before anything of it is changed. Pufopude's warrior with Giles Hale beside him, home from the crypt,
his finds sold: 147 coin. The same save is gone on from three ways, on the same draws: Joyce Bywater hired (4 coin),
plate bought and worn (100), the coin kept.

**A correction first.** The trips above that found a hand worth three rooms and more were not reading the hand. Giles
asks a favour in the crypt, and leaves at its hour if it is not done; a company of two is then one, and turns home. The
page offers the favour, but the led life takes the first row and passed it by. With Joyce there were still two. (Told that
it will keep, he leaves all the same: OR-13902.) So the trips are read here with the favour done.

| The next trip, by draw | Rooms | Coin found | Experience, each of the first two |
|---|---|---|---|
| Kept | 14, 12, 8, 12 | 331, 227, 56, 238 | 2394, 1542, 1220, 1542 |
| Joyce | 14, 14, 14, 14 | 331, 331, 342, 342 | 1331, 1332, 1332, 1332 |
| Plate | 12, 12, 8, 14 | 227, 227, 56, 342 | 1542, 1542, 1220, 1663 |

In the draw of 8 rooms Giles went down, with plate and without it, and not with Joyce. **Plate went
no farther than the coin kept:** two rooms fewer in one draw, two more in another. (That last was stopped at 80 steps,
still below.) A hand made the trip surer, and each learned less by it, for a fight's experience is shared among those who
fought. No page says so.

**The fights below**, won of 100 and, after the comma, how often he falls (60 draws, so a difference under fifteen is
not to be leaned on):

| | Kept | Joyce | Plate | Both |
|---|---|---|---|---|
| All 47 bands | 67, 35 | 73, 30 | 70, 31 | 75, 28 |
| Three revenants, floor 3 | 27, 73 | 62, 40 | 38, 62 | 73, 27 |
| Three cave hounds, the road | 40, 62 | 80, 25 | 60, 40 | 87, 15 |
| Three beetles, the cavern | 67, 43 | 77, 40 | 90, 15 | 88, 22 |
| The keeper | 15, 87 | 33, 77 | 22, 80 | 43, 68 |

The two are of like worth and unlike in kind: Joyce wins fights that would have been lost, and plate keeps him on his
feet. **Were there coin for one and not both, it would be a choice.** There is coin for both, and 43 over.

**At the second homecoming** he has 432 coin after the sale, and the perk Good Company makes Joyce free. She is then the
better of the two almost everywhere (65 won of 100 over 41 bands, plate 61, neither 56), and the page's gold leads to her.

**What price would make it one.** At 147 coin a second hand would have to ask 48 for plate to be out of reach beside her, or
88 for banded mail (60) to be. No price under 147 does it at 432 coin.

## On paper: hands paid by a share of what is found (30 December, night)

Nothing is built, and no new trip was played. It is the same warrior's life as it was traced: his first three returns
brought home 142, 286 and 48 coin, gathered or sold. Giles is with him from the first morning and Joyce from the first
homecoming; a share is an equal one, a half each of two and a third each of three. The finds are held the same in every
row, which favours him alone: by the reckoning he wins 21 of 100 of the first deep's fights without Giles, and 60 with
him, and would have brought home less.

| His purse after the sale | 1st return | 2nd | 3rd |
|---|---|---|---|
| Alone | 151 | 437 | 482 |
| As now, a fee: Giles (4) | 147 | 433 | 478 |
| As now, a fee: Giles and Joyce (4 and 4) | 147 | 429 | 474 |
| A share in place of the fee: Giles | 80 | 223 | 244 |
| A share in place of the fee: Giles and Joyce | 80 | 175 | 188 |
| A share beside the fee: Giles | 76 | 219 | 240 |
| A share beside the fee: Giles and Joyce | 76 | 167 | 180 |

- **It lasts, as a fee does not.** A fee is 4 coin of 433. A share is half the purse at every return, or six tenths of
  it. A fee beside the share adds nothing that is felt.
- **It makes the smith's shelf a question again.** At 80 coin plate (100) is out of reach and banded mail (60) is not. At
  223 or 175 he can have plate or the wand of bless (150), and not both.
- **She pays for herself, on the four draws there are.** His next trip with Giles alone found 331, 227, 56 and 238 coin,
  and his half is 107 in the mean; with Joyce as well it found 331, 331, 342 and 342, and his third is 112. She costs
  him 55 coin on the best trip and saves him 86 on the worst. So she would be the dearer the better things go, and he
  would be paying for the bad day. That is a choice a person can feel; but a player who reckons it in coin alone
  would always take her, and four draws do not say how often the bad day comes.
- **It has its kin already.** A fight's experience is parted among those who fought, and no page says so. Said together
  ("a third of what you bring up, and of what you learn") the two are one plain bargain.
- **What stands against it.** Good Company, which makes a hire free, would want another meaning. What is found is of three
  kinds (coin gathered, things sold, a job's pay), and only a share taken once, as a thing is sold or gathered, is easily told.
  A frail company of one would be asked for half of its first return, at the hour it can least spare it.

**My reading:** a share in place of the fee, for the second hand and any after her, the first hired for a fee as now, so that
the opening is as it was. Before it is built, one thing to try: the same homecoming's next trips on a dozen draws, with
Joyce and without, for whether his third is as good as his half on more than these four.
