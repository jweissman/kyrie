# The economy of the reference loop, 1 December

The owner's priority for 1 December is boredom and the economy first. The question behind both is the fifth
expedition: what makes a return the same as the last, and what the economy gives the player to want. This note gives
the numbers, where the economy is flat, and the one change made to give it teeth (OR-5442).

**Instruments:**

- `bun scripts/economy-loop.ts` plays five expeditions on s0, first town to first dungeon and back, by the quantity
  gate's careful player (scripts/quantity/expeditions.ts). It records every command's coin and rations by kind:
  - earned: a sale, a reward, coin found;
  - spent: gear, lodging, a hand;
  - eaten.

  At each return it sets the purse against the town's wares (each kind at its dearest price) and names the cheapest
  ware out of reach. It then logs, every ten turns, the purse and rations of the repetition census's two players on
  s0, a gold-follower and a wanderer.
- `bun scripts/repetition-census.ts` is the boredom side (OR-5440, OR-5441), covered below.

## Before: the numbers

These are s0's five expeditions on main, before this branch.

| return | coin | rations | earned on the trip | spent on the trip | eaten | wares within reach | cheapest out of reach |
|---|---|---|---|---|---|---|---|
| 1 | 37 | 2 | 31 (sales 22) | 6 (a hand) | 0 | 33 of 47 | healing potion, 40 |
| 2 | 41 | 2 | 35 (sales 27) | 31 (gear 30) | 0 | 34 of 46 | chainmail, 50 |
| 3 | 250 | 2 | 231 (sales 207) | 22 | 0 | 41 of 46 | ring of protection, 300 |
| 4 | 774 | 2 | 529 (sales 465) | 5 | 0 | 43 of 46 | ring of regeneration, 800 |
| 5 | 1203 | 2 | 433 (sales 395) | 4 | 0 | 45 of 46 | belt of giant strength, 2500 |

**The town's wares:** 46 kinds.

- 25 sell for 7 coin or less (bandages, candles, torches, rope, a pole, a lantern).
- 12 sell for 10 to 50.
- 3 sell for 60 to 120.
- 6 are magic items from 250 to 2500, with nothing between 120 and 250.

**A ration** costs 2 coin from Levan's sacks.

**The census's players on s0, over 120 turns:**

- The gold-follower's purse went 12, 12, 12, 37, 48, 42 … 64. Its rations stayed at 2 throughout.
- The wanderer's purse went 12 → 14. Its rations went 2 → 0, over several days in the open.

## Where it is flat

1. **Nothing pressing.** In five expeditions not one ration was eaten. Every meal was the inn's supper: lodging
   resets the next meal by a day, and a trip below lasts about five hours of a day of some 140 watches. Food,
   which the owner wants to matter ("rations: much more important", 30 November), cost the loop nothing. Light
   costs a coin or two.
2. **Gold piles up.** After the second return the company spends under a tenth of what it brings home:
   - return 3: 22 of 231;
   - return 4: 5 of 529;
   - return 5: 4 of 433.

   The purse grows 37 → 1203. By the fifth return it can buy 45 of the town's 46 kinds.
3. **Nothing worth saving for.** No ware between 120 and 250 coin changes the next expedition, and the 250–2500
   magic items are not anything the reference dungeon asks for. What the careful player wants (a draught, bandages,
   a firebomb, torches) all costs 40 or less. Once the second return is past, coin is a score, not a choice. This is
   the review's "more dungeon → more coin → replace consumed equipment" loop
   (doc/reviews/conflict-economy-boredom-stimulation.md §4.2), with the replacing grown trivial.
4. **The policy hid a gap of its own.** The careful player's staging meant to buy "a ration" at the shop as an item,
   and the shop sells no ration item: rations are goods from the trader's sacks. It never bought one. A rule that
   made food matter would have gone unnoticed by the quantity gate.

## The change: below is hungry work (OR-5442)

**The call:** a real cost of going down, through food. The brief offered three:

- something worth saving for in the first town;
- a real cost of going down;
- a find whose worth is realised only by selling or using it.

Food is the one the measures show at zero, the owner asked for it, and it needs no new wares and no new engine: three
rules of the generated deep (data/generation/deep/sites.kyrt, the `hungry` group), written in Kyr, for every deep
site of every generated world and every client.

**The rule:**

- Gone down into a deep site's levels, the company eats within the hour, whenever it last ate.
- Come up and gone down again, it eats again: each descent costs a ration.
- A company gone down with nothing to eat goes hungry, and a hungry company fights weary (needs.kyr's hunger,
  Environment.weary), until it eats or sups at the inn.

**The trade-offs, and the calls:**

- **Price.** A ration is cheap, 2 coin. The teeth are logistics, not price: the purse must be turned into food before
  each descent, and forgetting it is felt in every fight below. The cost does not drain the piled gold by itself.
  That is the next row (OR-5443, below).
- **Scope.** A first version ate every six hours in any unlit place, in the rules of needs. It reached the authored
  adventures (a road crew's rations under the hill, Mab's food) and a rest in a dark hall, and changed what they
  meant. The rule now belongs to the generated deep alone, where the reference loop goes down, and a long stay costs
  no more than a short one.
- **Cost.** Three rules for each deep site, woken as the company moves: the golden walk's rules asked rose from 4,146
  to 4,384 (test/reads-census, written as read).

**The careful player provisions.** It buys up to two rations from the trader's sacks before each descent
(QuantityStaging.provision).

## After: the numbers

The same five expeditions on s0, once with the rule and the careful player provisioning, and once with the rule and
no provisioning (`provision = 0`, `bun scripts/economy-loop.ts --trips --lean`).

| return | coin, provisioned | eaten | acts hungry | coin, unprovisioned | eaten | acts hungry |
|---|---|---|---|---|---|---|
| 1 | 37 | 1 | 0 | 37 | 1 | 0 |
| 2 | 39 | 1 | 0 | 41 | 1 | 0 |
| 3 | 42 | 1 | 0 | 261 | 0 | 41 |
| 4 | 415 | 1 | 0 | 634 | 0 | 42 |
| 5 | 465 | 2 | 0 | 863 | 0 | 38 |

**Without provisioning:** the company eats its two starting rations on its first two descents. From the third it goes
down hungry, and every trip after that is fought weary.

**With provisioning:** the company eats a ration a descent and is never hungry.

**The purses differ widely**, 465 against 863, and before the rule 1203. That is the variance of one seed's life whose
trips went differently, not the price of food: rations cost the provisioned company 2 to 4 coin a trip. Read it as
"the loop is now path-dependent", not as "food costs 400 coin". Nor is it evidence that rations pay: the provisioned
life's third trip went one level deep and the lean one's two, the act sequences having parted at the first purchase.
What the proof below holds is narrower and sure: the same second descent, fed or hungry, by what was bought.

**The proof** is test/economy-teeth: the reference life set out with one ration, its first two expeditions played
twice. The first expeditions are identical: one ration eaten and the same coin home. The second differs by what the
first's coin was spent on: the provisioned company eats below and is never hungry, the other goes hungry in the dark.

**The rule's fragment** is test/small/hungry-below, on the deep's own lines.

## Something worth saving for (OR-5443, boredom2-1201)

**The call:** a hireling for the deep, the Company's old hand. Of the brief's candidates (an access, a hireling, a
better light, a map of the first level, a key, a share), the measures chose it:

- **A map or a way down** changes little here. By the fourth trip the life has walked every level it reaches, and
  each level's way through (DeepKnown) and the shortcuts (DeepShortcuts) are already earned by play. A bought map
  would sell what the deep already gives.
- **A better light** would save a relighting turn or two; it does not change what a trip meets.
- **A person** changes what the company can take on. The careful player's own reckoning (QuantityCaution) goes round
  any band that could kill it, so a stronger company fights what a weaker one went round.

**The rule** (data/generation/town/notice.kyrt, `returnveteran`, for every town with a tally-board over a deep of two
levels or more):

- On the company's first return, the Company's old hand is at the board's fire: a cleric of the fourth rank, up from
  the second level's far room. Until then she is away below, in the workings off the first level.
- Asked, she says her price: 150 coin, "and stay with you as long as you go down".
- She is taken on by the common recruit, offered only once the purse holds her price (never the unaffordable). What
  is worth saving for is said before it can be bought.

**The trade-offs, and the calls:**

- **Once, not a wage.** A wage or a share would drain the purse on every trip; it needs a parting rule the engine does
  not have for a hireling unpaid. Her hire is paid once. The pile is lowered, not stopped (the next row's matter).
- **A healer.** s0's company is two fighters without a healer; she is a cleric, so she changes what a fight costs, not
  only who strikes.
- **Rank.** The fourth: above the company at its fourth return, so she is worth her price, not so far above that she
  carries it.

**Numbers** (`bun scripts/economy-loop.ts --trips`, six trips on s0, the careful player taking her on when it can,
against the same life never taking her on):

| | before | after |
|---|---|---|
| coin piled at the fifth return | 465 | 315 |
| share of the third to fifth trips' earnings spent | 12% | 43% |
| the fifth trip: earned, spent | 73, 23 | 73, 173 |
| the sixth trip: bands fought, gone round | 0, 1 | 1, 0 |
| the sixth trip: sold on return | 395 | 545 |

- The first four trips are the same either way. The life saves to her price by the fourth return (415 coin) and takes
  her on before the fifth. The fifth goes as it did: there is nothing there to go round.
- The sixth goes otherwise: the band the company went round alone, it fights with her.
- **Held:** test/worth-saving-for proves she is taken on at her price once the purse holds it; the world gate's
  economy group holds, over seven reference lives (scripts/quantity/saving.ts, OR-6800), the share of lives in which
  she is saved for and changes the expedition after, and the flatness (piled only falls, spent only rises), in
  ratchets.json (`quantity.saved`, `quantity.piled`, `quantity.spentShare`). Read on s0 alone they moved with the dice.

## What is still flat (rows filed)

- **OR-5443:** closed by the section above.
- **OR-5444:** closed, below ("Retold on return").
- **OR-5446 (P2, requirement): the aim to take up, offered unchosen turn after turn.** "Ask Finnan" stood first in
  the wanderer's four for sixteen turns. Wanted: it gives its place as a passed-over way does, without changing what
  a walk that takes it finds; acceptance: the census's longest run falls below ten.
- **OR-5445 (P2, direction): nothing new.**
  - In 62% of the census's turns (266 of 427; 280 of 441 before this branch) the company learns no fact, gains no thing and stands nowhere new.
  - The wanderer is the worst: 98 of 120 turns.

## Retold on return (OR-5444), and a talk run dry (OR-5445), boredom2-1201

**What was told again:** the census's 109 lines told again were mostly three kinds:

- a place's recalled first sentence at every return (the quay, the fire, the antechamber);
- what the company had left changed, told as news at every return ("The seal-stone lies cracked…", seven times);
- the speaking door, its riddle and a wrong word's breath, nineteen and sixteen times: the gold-follower pressed one
  wrong word until the cold killed the company.

**The rules, for every client:**

- A return recalls the place's first sentence the first time, then its next sentence that stands alone, in turn
  (GlanceLines.recalled; one leaning on the last, "Its pillars…", is skipped). A detail noticed again, by how many
  times the company has come there.
- What the company left changed is said on one return, not on every one after (CompanyRecall.cameTo). A thing's
  unchanged line is not told again on a return.
- A wrong word on the speaking door stays down in its hollow and is not offered again: a world write, not a flag.
- A talk with everything asked, no answer owed and nothing to trade leads with the leave alone; what can be asked again
  is a page on (TalkQuestion.rested). The gold-follower had asked Carlin each thing again, twice, for ten turns.

**The call on recall:** a short line, varied, over silence. A return that told nothing of the place would leave the
painting alone with no words beside it; one that told the same first sentence was the defect.

**Numbers** (the repetition census, ratchet written as read):

| | before | after |
|---|---|---|
| lines told again, per hundred turns | 30 (109 of 360) | 18 (68 of 371) |
| turns with nothing new, per hundred | 57 | 56 |
| turns past the eighth of a row led unchosen | 11 | 10 |
| longest run | 16 | 16 |

**What is left of OR-5445.** By kind, the empty turns are ways to places been (80 of 207), talk (53) and waits (24).
One change was tried and not kept: a way to an idle place (CompanyRecall.idle: left twice with nothing done and no news
since) passed over as a row led too long. It brought unchosen to 3 and the longest run to 10. But the wanderer then
lived 71 turns, not 38, and its wandering raised empty to 58 and told again to 22 per hundred. The per-hundred measure
moves with one walker's survival, so the ways class wants a measure that does not.

## Boredom: the repetition census (OR-5440, OR-5441)

**What it walks:** scripts/repetition-census.ts drives the runner's own turn, the four it leads with, the rest and the
scene told, as every client plays it. Its walks:

- the continuity census's three walks (the warrior and the mage by their kept lines, and the gold walk);
- on s0, a gold-follower and a seeded wanderer, 120 turns each.

**What it counts:**

- a row in the four turn after turn unchosen, never the followed aim's own step (LedUnchosen.aims, the predicate the
  rule itself uses): the gold stays continuous to its destination by contract, so its persistence is not repetition
  (1 December, cards-1201: the s0 wanderer's "To the landing at Oakhythe", the way to the woods' errand from every
  place in town, had run 13 turns; read without the gold, unchosen 7 → 1 and the longest run 13 → 9, the bands as
  they were). The longest run is read from the same runs, the same reading, so it leaves the gold out too. That an
  ignored aim's row should carry news is OR-6163;
- a line told again;
- a trip below whose rooms, foes and finds repeat the last;
- a turn with nothing new: no fact learned, no thing gained, no place first stood in, no fight, and (2 December,
  OR-7000) no move in an occasion the company is engaged in (Engagement: a hand of cards, a riddle put). A fight's
  turns were read as something happening from the first, and an occasion is its like: the activity the engine begins
  by the act and holds the company in (OR-173). Once OR-6160 led a hand's moves in the four, both s0 walkers sat down
  at Morwen Ashlock's table and played it out, three turns each read as nothing new. With the s0 gold-follower now
  living past the mouther at the foot of the crack (it had fallen at turn 101, and the census stopped there), main read
  64 a hundred (288 of 452) against the ratchet's 63. Read with the occasion's turns as play, it reads 62 (282 of 452).
  The walk's last fifteen turns still show the measure moving with one walker's survival: once the treasury is taken,
  the follower has no aim and waits in the guard-chamber, seven waits, while the way home is last in the rest.

**Before the fix:**

- 17 turns past the eighth of a row led unchosen.
- The worst offenders:
  - "Ask Finnan" (a held aim's take-up row), 16 turns running, to the wanderer;
  - "To Tegwen's eel-weir" (a held aim's way), 12 to the mage;
  - "Down to the foot of the crack", 10;
  - "To the customs-house", 9.
- 165 lines told again.
- 280 of 442 turns with nothing new.

**The fix (OR-5440): a way led and passed over gives its place.**

- **The rule:** a way led in the four before six commands running, none of them its own, is passed over. It is still
  drawn among the rest and still the aim's way where it is one, but it is not led and never fills the four. It stays
  passed over until it is chosen.
- **A way is one row,** keyed by where it leads, so a way on the green and a journey from the gatehouse count
  together. A journey's legs after its first are one decision, however many frames are built on the way.
- **Exempt:**
  - the page's first lead itself, so every walk that follows the page's lead goes the way it went;
  - what cannot wait (an answer owed, a danger, the way back, a warning, the dark);
  - the followed aim's own step, so the gold stays continuous to its destination;
  - talks, acts on someone and the aim to take up. A first version held those too: a talk led for a topic lost the
    topic from its own question (the golden walk's reeve), and the aim to take up, passed over, changed what the
    first town's walks found.
- **Never leaving the four with nothing:** where passing over them all would leave nothing led, the one passed over
  least is let lead again, one at a time.

**After (the branch as it stands, hunger below included):**

- 11 turns past the eighth of a row led unchosen, down from 17.
- "To Tegwen's eel-weir" 12 → 6 turns running in the mage's four; the warrior's "To the customs-house" 12 → 9 (the
  rest the aim's gold).
- The longest run is still 16: the wanderer's "Ask Finnan", the aim to take up, left out of the rule for the reason
  above. It is the next thing to fold (OR-5446).
- 109 lines told again and 204 of 360 turns with nothing new (the wanderer fell at turn 38), no trip below repeating
  the last.
- test/repetition-census holds the counts by a ratchet that only falls (scripts/repetition-census.json). The lines
  told again and the turns with nothing new are held per hundred turns (30 and 57), so a walk ended early is not read
  as fewer.

## What was not checked

- **One seed.** The five expeditions are s0's alone. The quantity gate's lives (s0, s4, s7) were not rerun here, and
  the world gate (`bun run quantity`) may move: its expeditions now buy and eat rations. That is CI's and the
  night's.
- **No owner play or cold play.** "Rations matter" is shown by the careful player's hunger and the life's depth, not
  by a player's verdict.

## The first level pays (OR-7354, 3 December)

The owner's play of 3 December ("nothing was giving me gold anywhere") and the gold probe found coin falling over the
first seventy acts of most lives: the gold path's spending (the Company's ten, a lesson's five, Alma's six) took a new
life's purse to nothing, and the barrow's first level held 69 to 107 coin on three of the page's four seeds, coin and
what a dealer pays together, its grave goods fetching three or four coin each. The debt's fifty was met only by
selling the company's own gear.

**The measure** (scripts/quantity/earnings.ts, the world gate's economy group, its own nightly job): 32 lives, every
origin creation offers on the four page seeds (the warrior) and the mage, thief and monk (the wanderer), three careful
expeditions each, the purse read at each return.

| | before | after | held |
|---|---|---|---|
| lives whose first expedition comes home richer | 100% | 100% | band, at least 90% |
| debt lives whose first return holds the fifty | 50% (39, 44, 78, 100) | 75% (54, 48, 100, 113) | band, at least 75% |
| lives whose second return buys a ware the first could not | 75% | 78% | band, at least 75% |
| the first return's purse, the median life | 65 | 72 | band, 26 to 250 |

**The change**, data first: each deep purpose's lowest grave goods (amber beads, a jet button, a bone flute; the
Delvers' tokens, the singers', the waterworks') 6–10 worth to 14–20, still under the next tier's 20–30; the coin left
in a room before its depth and its guide's generosity 1 to 4 (DeepPacing.purse, a constant, drawn as before so that
nothing else in a world moves); the first level's tally jobs 6–12 to 10–16. A barrow's first level is now 94 to 253
(s0 77 to 113, inside take1's 26–250), still under half what the second level holds (test/features/world/the-first-level-pays).

**Poor at the start:** the start's purse is unchanged (9 to 21), and the first return's median purse is 72: the first
rung, not the second.

**What remains (OR-7390):** the second expedition. Careful lives spend some 27 coin on bandages, a draught, a firebomb
and torches before going into the halls, and the halls' first band turns a lone thief home with nothing: the thief's
second return is poorer than its first on three seeds in four. The careful players never paid the debt or joined the
Company, so the gold path's own spending is still to be read by a walk (the gold probe's), not by these lives.
