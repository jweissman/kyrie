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

Food is the one the measures show at zero, the owner asked for it, and it needs no new wares and no new engine: one
rule of `world_needs`, written in Kyr (data/rules/needs.kyr), for every world and every client.

**The rule:**

- Gone down into an unlit place, the company eats within the hour.
- It eats again every six hours while it stays below.
- Come up, no meal comes sooner than one already due.
- A company gone down with nothing to eat goes hungry, and a hungry company fights weary (needs.kyr's hunger,
  Environment.weary).
- Each descent therefore costs at least a ration, and a long stay below costs more.

**The trade-off.** A ration is cheap, 2 coin. The teeth are logistics, not price:

- the purse must be turned into food before each descent;
- forgetting it is felt in the next fight;
- going deeper and staying longer costs more of it.

The cost does not drain the piled gold by itself. That is the next row (OR-5443, below).

**The careful player provisions.** It buys up to two rations from the trader's sacks before each descent (QuantityStaging.provision).

## After: the numbers

The same five expeditions on s0, once with the rule and the careful player provisioning, and once with the rule and
no provisioning (`provision = 0`).

| return | coin, provisioned | eaten | acts hungry | coin, unprovisioned | eaten | acts hungry |
|---|---|---|---|---|---|---|
| 1 | 37 | 1 | 0 | 37 | 1 | 0 |
| 2 | 39 | 2 | 0 | 41 | 1 | 10 |
| 3 | 40 | 2 | 8 | 261 | 0 | 39 |
| 4 | 331 | 2 | 2 | 634 | 0 | 33 |
| 5 | 377 | 2 | 0 | 863 | 0 | 41 |

**Without provisioning:** the company eats its two starting rations on the first two descents. From the second
descent it goes down hungry, and every trip after that is fought weary. Its fourth trip goes only one level deep,
where it had gone three.

**With provisioning:** the company eats two rations a trip. Its third trip, which ran past twelve hours below, still
went hungry for eight acts. Two rations are not enough for a long stay, so how long to stay down is now a question
the purse answers.

**The purses differ widely**, 377 against 863, and before the rule 1203. That is the variance of one seed's life
whose trips went differently, not the price of food: rations cost the provisioned company 4 coin a trip. Read it as
"the loop is now path-dependent", not as "food costs 800 coin". Nor is it evidence that rations pay: the provisioned
life's third trip went one level deep and the lean one's two, the act sequences having parted at the first purchase.
What the proof below holds is narrower and sure: the same second descent, fed or hungry, by what was bought.

**The proof** is test/economy-teeth: the reference life's first two expeditions, played twice. The first expeditions
are identical: one ration eaten and the same coin home. The second differs by what the first's coin was spent on:
the provisioned company eats below and is never hungry, the other goes hungry in the dark.

**The rule's fragment** is test/small/hungry-below.

## What is still flat (rows filed)

- **OR-5443 (P1, requirement): something worth saving for.**
  - The gap between 50 and 250 coin holds nothing that changes the next expedition, and gold still piles to several
    hundred by the fifth return.
  - Wanted: one purchase in the first town in the 100–250 band that opens access below. The review's third rung, an
    access purchase (doc/reviews/conflict-economy-boredom-stimulation.md §4.4). Candidates:
    - a rope fixed at the crack, a route made sure;
    - a hireling's season;
    - a copied plan of the halls.
  - It must survive a save and change a legal action next trip.
  - Acceptance: the economy loop's fifth return spends at least a third of what it earned, on something the sixth
    trip uses.
- **OR-5444 (P2, defect): narration told again on return.**
  - A place's fixture is told whole on each arrival:
    - the wanderer's "A quay of grey stone, green with weed…" fifteen times in 120 turns;
    - the taproom's fire fourteen times.
  - The speaking door's riddle and its answer were told twenty and seventeen times to the gold-follower on Iscoed.
  - Measured by the repetition census.
- **OR-5445 (P2, direction): nothing new.**
  - In 63% of the census's turns (280 of 441) the company learns no fact, gains no thing and stands nowhere new.
  - The wanderer is the worst: 98 of 120 turns.

## Boredom: the repetition census (OR-5440, OR-5441)

**What it walks:** scripts/repetition-census.ts drives the runner's own turn, the four it leads with, the rest and the
scene told, as every client plays it. Its walks:

- the continuity census's three walks (the warrior and the mage by their kept lines, and the gold walk);
- on s0, a gold-follower and a seeded wanderer, 120 turns each.

**What it counts:**

- a row in the four turn after turn unchosen;
- a line told again;
- a trip below whose rooms, foes and finds repeat the last;
- a turn with nothing new.

**Before the fix:**

- 17 turns past the eighth of a row led unchosen.
- The worst offenders:
  - "Ask Finnan" (a held aim's take-up row), 16 turns running, to the wanderer;
  - "To Tegwen's eel-weir" (a held aim's way), 12 to the mage;
  - "Down to the foot of the crack", 10;
  - "To the customs-house", 9.
- 165 lines told again.
- 280 of 442 turns with nothing new.

**The fix (OR-5440): a row led and passed over gives its place.**

- **The rule:** led in the four before six commands running, none of them its own, a row is held. It is still drawn
  among the rest, never led, and never fills the four. It stays held until it is chosen.
- **A way is one row,** keyed by where it leads, so a way on the green and a journey from the gatehouse count
  together.
- **Exempt:**
  - what cannot wait (an answer owed, a danger, the way back, a warning, the dark);
  - the followed aim's own step, so the gold stays continuous to its destination.
- **The aim to take up** (offered while none is followed) gives its place the same way.

**After:**

- 2 turns past the eighth of a row led unchosen, down from 17.
- The longest run is 9, down from 16. The remaining long runs are the followed aim's gold, exempt by the trust
  contract.
- A row passed over gives its place only to something the page would lead: never leaving the four with nothing (the
  mage's walk on s0, gone back down to the stair's foot, had been left with nothing led until this was added).
- Where holding every passed-over row would leave nothing led, the one passed over least is let lead again, one at a
  time, until something leads.
- With hunger below as well, the whole census reads: 2 turns past the eighth unchosen, the longest run 9, 160 lines
  told again and 280 of 441 turns with nothing new, one trip below repeating the last (the wanderer's one-room
  stretch).
- test/repetition-census holds the counts by a ratchet that only falls (scripts/repetition-census.json). The lines
  told again and the turns with nothing new are held per hundred turns (36 and 63), so a walk ended early is not
  read as fewer.

## What was not checked

- **One seed.** The five expeditions are s0's alone. The quantity gate's lives (s0, s4, s7) were not rerun here, and
  the world gate (`bun run quantity`) may move: its expeditions now buy and eat rations. That is CI's and the
  night's.
- **No owner play or cold play.** "Rations matter" is shown by the careful player's hunger and the life's depth, not
  by a player's verdict.
