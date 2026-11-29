# Standing: the lot a life begins in (direction, first slice built)

The owner, 29 November, evening (a priority):

> "we really should try to prioritize a feature about selecting your 'standing' or status (commoner, hero, aristocrat,
> prince) — these should play as increasing difficulty levels, starting with more resources but less room to maneuver
> and more clocks/advanced challenges from the start. … having a phase of creation dedicated to picking this — it's an
> easy way to get very different starts for testing too … ideally each of these helps teach us something about the
> engine. The commoner shouldn't have access to most heroic-level quests and engagements — they should have to 'live'
> in the engine, make an earning, use their fatigue points wisely and so on."

And earlier, 19 November (doc/design/directions-2026-11-19.md §3 and §5, OR-3989 and OR-3991): the standings named
**Commoner, Adventurer, Aristocrat, King, Vizier, and potentially Dark Lord**, "not six engines or rigid levels:
different combinations of personal capabilities, possessions, social standing, institutional office, authority,
knowledge and strategic reach in the same world", and "standing is gained or lost through actual world events", all in
one world with a living conflict.

Today's four are the first slice of that list: the commoner, the hero (the 19 November "adventurer"), the aristocrat and
the prince (an heir, the first step toward the king). The vizier and the Dark Lord are designed for below and not built.
The poles, the commoner and the aristocrat, are built first.

## What standing is

A standing is **a fact of the world about the company**, never a mode of the engine and never a flag of prose:
`stationOf(party, station_commoner)` (data/rules/station.kyr). The word in the world's vocabulary is *station*, since
*standing* already names a person's regard for the company (bonds.kyr's `standingWith`). Everything a standing does
is done by the same rules every actor plays by:

- **what it holds:** coin in the purse, the kit carried, retainers who travel with it, a name the town already knows
  (a person's `standingWith` the company, from the first);
- **what it may reach:** an act, an aim or a job that asks `not lowly(party)` (heroic) or `not genteel(party)`
  (beneath a house) is open or shut by the fact, so a quest-giver, an institution or a commission gates by it with one
  condition, and nothing else need know standings exist;
- **what it owes:** clocks, written as Kyr events on the world's own clock, which come due whether or not the company
  is there;
- **how it changes:** by world events alone. A commoner who has earned enough by honest work is taken for one who can be
  trusted with a blade; an aristocrat who cannot meet the house's debt is a commoner by the evening it is called; a
  prince whose claim is not proven by a deed loses it to the claimant.

Difficulty is composed by contrast (AGENTS.md): each standing up the ladder starts with more and is watched more.
Resources rise; room to manoeuvre falls; clocks multiply.

## The four built, and the two designed

| | Commoner | Hero | Aristocrat | Prince |
|---|---|---|---|---|
| Purse | 3 coin | the origin's (10 to 12; nothing installed, no station said) | 300 coin | 600 coin |
| Kit | a knife and the clothes they stand in: the calling's arms and armour left behind | the calling's kit | the calling's kit | the calling's kit |
| Retainers | none | none | none (a steward, designed) | none yet (a sworn man-at-arms, designed) |
| Name known | to nobody | to nobody | to the town's three (`standingWith` 1) | to the town's three (`standingWith` 2) |
| Watched by | nobody | nobody | the house's creditor | the claimant, and the town |
| Beneath it | nothing | nothing | hiring on, working for one's keep | the same |
| Clock from the start | the belly and the bed | none | the house's debt: 100 coin called on the fifth day | the succession: a deed below ground by the tenth day, or the claim passes |
| Reaches | the town's work; not the heroic aims or commissions | everything as today | everything a hero reaches | everything a hero reaches |
| Rises / falls | rises to hero on 20 coin of wages | (stays) | falls to commoner if the debt is not met | falls to aristocrat if the claim is not proven |

**The commoner lives in the engine.** Three coin is a bed and a ration. The first town has work (a day's carrying at
the store, an afternoon's wood split for the house, an evening's work for the keep), each paying a little, each taking
hours off the clock and tiring the worker (`lastSlept` brought forward, so `weary` comes sooner: fatigue spent). A
weary commoner cannot hire on until they have slept. The heroic aims (the First Aims, the Rì's commission, the
quest-giver's heroic jobs as anchors-1129 builds them) are not offered while the company is lowly. The commoner's own
aim is to earn a living; at twenty coin of wages earned, the store-keeper vouches for them, and the world says so: the
station becomes the hero's, and the heroic aims open. The woods and the workings are not walled off: a commoner can walk
into the dark with a knife, which is its own lesson.

**The hero is today's start**, unchanged: the reference game as it is played, and the control for the others.

**The aristocrat starts rich with a clock running.** Three hundred coin buys widely in the first town: the dearer shelf
(chain mail, a longbow, plate at a hundred), the house's chest (a cloak of protection, a wand). On the fifth day the
house's creditor sends for a hundred: met, the purse pays it; unmet, the house's name is lost and the life is a
commoner's from that evening (its station, the town's regard, its reach). It may not hire on or work for its keep:
beneath it. Its purchases are used in play: armour worn changes a fight, a light carried changes the dark.

**The prince starts richest, most watched.** Six hundred coin, a name the town already speaks warmly, and a succession:
a claimant disputes the seat, and by the tenth day a deed must be done below ground (the deep under the town gone down
into; its second level, once a deeper level can be bound) or the claim passes. A claim lost leaves an aristocrat: not ruin, a
diminished reach.

**Designed, not built.** The **vizier**: delegated authority, intelligence and intrigue, a principal whose orders come on
their own clock and a second loyalty that can be called on (the stations row OR-3171's "demands from above"). The **king**:
office in the region, orders that move companies and an envoy's acts (§5's two-faction spike). The **Dark Lord**: an
advanced start or a campaign-scale transformation, agents with plans that alter the world. Each is the same world read
through more office and less freedom: a standing is a combination of holdings, reach, obligations and clocks, so a new
one is one more entry of data and its Kyr, not a new engine.

## Lineage and the life-lot

Standing is the widest of the notions of where a life comes from, and the others fold into it:

- **ancestry** is what one is born as, and (the encyclopedia builder's data/imbar/origins.kyr, the Planes) where one's
  people came from: a legend investigable in play. A standing does not depend on the people: a dwarf prince or an elf
  commoner is the same fact of the world.
- **background** (the life before and its trade, unasked in drawn countries, OR-2227) is what one did; a standing is
  what one was born to. They combine as the concept algebra combines occupations
  (direction-2026-11-29-concept-algebra.md): a commoner's background is the trade they hire on by; an aristocrat's is
  an accomplishment.
- **the hidden perks and the jackpot path** (the creation brief: catfolk, Omniscience, the Knight of faith) are a
  standing's rare draws: a commoner may carry the hidden one (the parable's lowest-born), since the poorest start has
  the most room. Designed here; not built.
- **lineage proper** (houses, heirs, inheritance) is the prince's and the aristocrat's: a house is a world entity with a
  name the town knows and a debt it owes; inheritance (a child taking one parent's occupation, or their combination) is
  the long campaign's (direction-2026-11-27-the-long-campaign.md).

## What each standing teaches about the engine, as a test

Each standing is a cheap, very different start: the testing value the owner named.

- **The commoner tests the economy, fatigue and the labour loop.** Test: a seeded headless walk where a commoner sets out
  with 3 coin, hires on, sleeps, eats and hires on again across days, purse and weariness checked every turn (never
  negative, never working weary), reaching 20 coin of wages and the hero's station, with the heroic aims absent before
  and present after.
- **The aristocrat tests the stores and the items' use in play.** Test: a seeded walk where an aristocrat buys from the
  dearer shelf, wears what it bought, and the purchase changes a fight's numbers (armour class); and the debt's clock
  called on the fifth day, met by the purse or ending the house's name.
- **The prince tests clocks and factions.** Test (wanted): the claimant's letter told on the first evening and the
  succession decided on the tenth day by the world's facts (been down into the deep), with a rival who acts on the clock.
- **The hero tests the heroic loop as it is today.** Test: the reference loop's existing walks, which set out as a hero.

## Adventure flows sculpted per standing

Small situation maps, each reusing the kits and situations the world has, never copied writing.

- **The commoner: "a living."** The store's day labour → a bed at the shrine → the woods' gathering sold to the house
  (herbs, already bought there) → wages enough → vouched for → the First Aims open. Situations reused: the first town's
  three, the woods' gathering, the shrine's lodging, bonds (a job done for the keeper is a deed she esteems).
- **The aristocrat: "the house's debt."** Rich at the store → kitted for the workings → the creditor's man on the fifth
  day → paid from the deep's treasure, or the name lost. Situations reused: the dearer shelf and the house's chest, the
  undertown's levels and caches, the deep's treasure tables. A flow of falls: the aristocrat who loses the house plays on
  as a commoner, which is the commoner's flow.
- **The prince: "the claim."** The claimant's letter → the deep under the town as the deed → the town told of it, or
  the claim gone to the claimant. Situations reused: First Aims' explored milestone rooms, the town's three as witnesses
  (bonds), the arcana's table for a wager of influence (designed).
- **The hero: "the reference loop"** as it is (the fifth expedition).

## Creation: a phase of its own

Standing is a step of creation, an engine page like every other (CreationFlow's `standing` step), in a phase of its own
(Standing) after who one is and before the calling. Its four cards say what each gives and owes in a line and in the
reference's facts (purse, kit, known to, owes, reaches); it is taken by a hold, as every consequential choice is. A
setting offers it by naming its standings (data/origins/making.json's `standings`); unsaid, no standing is asked and
the life is a hero's, so authored campaigns and specs keep their starts. Set out at once, a life is a hero: today's
start. Nothing of it lives in the page: the mono and the Spectrum clients draw the step's rows as they draw every step.

## Proof, and what is built in this slice

- the rule package (data/rules/station.kyr), and the standings' data and their Kyr, a module each bound to the
  first town (data/standing/);
- the creation step and phase, with each standing's start (purse, kit, name known, clocks) installed at setting out;
- the commoner's earning loop in the first town, and the heroic aims shut while lowly;
- the aristocrat's purchases used in play, and the house's debt.

Pins (test/features/character/standing-*.pin.test.ts): each standing's start by digest; the commoner's heroic aims
closed; the commoner's earning loop; the aristocrat's purchase used; the creation step an engine page in mono and the
Spectrum. Register rows OR-3940 to OR-3979.
