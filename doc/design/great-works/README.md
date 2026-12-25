# Great Works

A Great Work is a place where the will of a single wizard or cleric has become a local law. The law does
something monstrous on the road. A player can learn it, use it against its maker and decide whether the
country would be better off without it.

**The [Mint of the Dead](../mint-of-the-dead.md) is the necromancer's Great Work.** Its original eight rooms
are the first circuit. The full key includes the flooded barracks, foundry, royal funeral, four rooms of the
country and one chamber that belongs to this maker alone. The referee plans stay separate from the live encounter census.
[The pay road](mint-road.md) describes the campaign adaptation, including the additional levels and
Orra’s war. [Three more Great Works](enduring-works.md) gives the rules for building a growing site on paper.

## Take a key to the table

From the repository root after the usual bootstrap, list all the makers and check their plans, or print a
room key with passages, inhabitants, devices, traps and treasures.

```sh
bun scripts/census/great-works.ts
bun scripts/census/great-works.ts necromancy desert
bun scripts/census/great-works.ts hospitality frost
bun scripts/census/great-works.ts divination mountain
```

Give the warning at the last safe turn. A player who wishes to leave can. Keep the referee's answers out of
the warning. Start the hour hand on the bell. Move it ten minutes for a substantial act or a crossing, give
free looks and sound the warning ten minutes before the next stroke. Mark the people and objects that moved,
including the watch. A settled fight stays settled. No rest replaces a looted cache or resets a broken trap.

### The royal precincts

| Rooms | The question at the table | A consequence that crosses rooms |
| --- | --- | --- |
| 1–8 · Counting house | How can we get six guards to abandon their posts? | The theft in the west vault can flood the thieves' cut. The shaft crank fits the third shutter. |
| 9–16 · Drowned barracks | How much do we dare drain? | A dry passage frees a regiment. Its standard can stop the funeral procession. |
| 17–24 · Foundry of saints | Where should the single hot pour go? | Cast a bridge or bury the east vault in brass. Bring a bronze voice to the mute witness. |
| 25–32 · Royal funeral | Who has a claim on the king's property? | The charter can unseat the collector. A claimant can win the back way into the sanctum. |
| 33–36 · Local approaches | Can we use the landscape to steal the prize? | A new way around the watch can cost the country water, a bridge or a safe shore. |
| 37 · Private sanctum | Do we want the Work to stop? | Its maker has an instrument and a particular weakness. The consequences of a victory may outlive the victor. |

The royal buildings predate the mage or cleric. Keep their relationships even where they are built upwards or
under a lake. A room number is a stable address within the site. Its place on a map follows the passages. The
numbered ways in the key include bars and passages the company may have to make usable. Rooms 4 and 5 are
barred to their neighbours until unbolted from the vault side. Opening the shaft in 7 gives a second entrance.
The long route from 1 through 2, 9, 10 and 7 goes round both the hall and the king. It offers a way forward
even after a disastrous first attempt. A flood can still make that route costly.

**A clean cache is clean.** Some are in vicious rooms. Once the party reaches a clean cache it can take
the listed contents freely. A dangerous cache has its own sign, trigger and way of beating it, counted apart
from the room traps. Loot is specific enough to plan around. The pole and rope at the entrance are real tools.
Getting a statue out of a guarded hall can be an expedition in itself.

## Three ways to change the same expedition

* **Necromancy in the desert.** Divert the pay, lower the west water, arrange camels and float out the
  payroll. The caravan wants the water. Anyone who carries portraits takes the dead along.
* **Hospitality under the ice.** Every diner returns to their place at the bell. Move the trenchers, keep
  your own hands off the food and bring the host to her own table. Open a fishing hole for the loot and
  decide whether to leave the dead a way through the ice.
* **Divination on the mountain.** The sentries see the next crossing. Wind up the stone release to give
  them a true vision, follow the stones and bring the coffin counterweight through the roof. The almanac in
  37 offers the king's date in exchange for a look at the hand that turns the page.

## The two choices an author makes

[The makers](makers.json) cover the schools in the [cycle map](../../../data/catalog/cycles.json) and the
domains of [theology](../../../data/catalog/religion.json). Each supplies a sign, a law that can be tested
in 1, a way to divide the six in 2–3, the keeper and prize at 8, and a private puzzle, trap and ending at 37.
Each also has a secret way to 37 from a different part of the premises. For example, a necromancer
opens a grave with the right coin. The cleric of Hospitality serves an empty chair at the sergeant's table.
The six are six individuals, even when the species normally appears alone. Show the count before crossing
the brass line. The six mummies have [trial results](../mint-of-the-dead.md#how-bad-is-the-hall). The other
garrisons still need trials. A cruel use of a blessing belongs to this cleric. It says nothing about other
worshippers of the same deity.

[The countries](countries.json) change the approaches, their connections to the [main rooms](rooms.json)
and the local cost of a shortcut. Each names a historical work as its architectural reference.

| Country | Form | Bargain |
| --- | --- | --- |
| Desert | Salt fortress above the galleries | Spend caravan water to steal a heavy load. |
| Frost | Barrow beneath the lake | Melt the roof of the barracks for an escape in either direction. |
| Mountain | Watchtower with a coffin hoist | Sacrifice the lift to open the roof over the maker. |
| Marsh | Abbey above a drowned street | Lower a dam and strand the village boats. |
| Forest | Singing hall grown inside an oak | Tear up an orchard to grow a bridge. |

[RegionWorks](../../../src/world/region-works.ts) already gives the old makers great works discovered
through their history. Preserve their names, inscriptions, puzzles and discovery. In a later occupation,
let the country remember both builders. Make the new danger legible even to a stranger who cannot read
the old script. The [Chandler's seven operations](../../features/I-play/spellcasting.feature) remain their
own undertaking. The Chapel of Perpetual Noon can offer a place to find the wick.

## From a plan to play

[GreatWorks](../../../scripts/great-works.ts) binds maker and terrain independently. The same site key and
calling keep the same maker across terrain changes. The [reader](../../../scripts/census/great-works.ts)
prints the result. The [spec](../../../test/small/content-cycles.test.ts) checks each combination against
the catalog and route graph. It catches repeated challenge names and identical instructions. A reader still
has to judge whether two different solutions feel different, whether a warning works, and whether the
treasure is worth the risk.

For a campaign implementation, let the site plan supply both the warning and the rooms as
[DeepPlan](../../../src/world/deep/deep-plan.ts) already does. Prove the wage diversion in play, then try
the supper plates on the same doors. Prove one altered road, one living buyer, one empty cache and a
changed return. Make the death of a maker distinct from ending their Work. The
[world register](../../features/II-world/deep-sites.feature) keeps that work open.
