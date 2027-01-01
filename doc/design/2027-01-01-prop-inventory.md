# Fittings by place

1 January 2027 · [DR-687](../DECISIONS.md#dr-687--the-tools-on-a-plan-tell-the-work-of-the-room--2026-12-31--active)

**Start in the market.** A handcart is the only sign of a mechanism in the whole comparison.
Twenty of the market and gatehouse pair's 31 fittings are braziers. A balance on a merchant's counter,
a cloth stall and somewhere to sit would make a trading street legible without a label.

## A count at the time of the review

Each cell gives **distinct fixture kinds / placements**. The grounds count, including trees, rock and pillars.
A rank of twelve benches gives one kind and twelve placements. Several uses are possible for many objects.
For this count a brazier lights the way, a hearth gives warmth, a throne is a seat, a handcart is transport,
and an ornamental fountain belongs to the garden. Mechanical includes instruments and production equipment.
These tags describe the drawing and imply no interaction.

| Place | Functional | Comfort | Mechanical | Decoration | Total |
| --- | ---: | ---: | ---: | ---: | ---: |
| Stately home | 7 / 71 | 7 / 34 | 0 / 0 | 5 / 44 | 149 |
| Four temples | 12 / 68 | 3 / 7 | 0 / 0 | 19 / 379 | 454 |
| Palace | 5 / 28 | 4 / 32 | 0 / 0 | 6 / 130 | 190 |
| City quarter | 2 / 21 | 0 / 0 | 1 / 5 | 2 / 5 | 31 |
| Distinct kinds used / available | 14 / 45 | 9 / 15 | 1 / 15 | 20 / 34 | 44 / 109 |

The catalog has plenty of unused equipment in these samples. Nine mechanical kinds already have requests
in the generated room book, including the millstone, bellows and alembic. Changing the requests alone
would leave the authored rooms below untouched. Trade benches, panels, settings, patterns, wall treatments
and component drawings can all be chosen in the inventory. They stay outside the denominator above.

## First passes, in order

1. **City quarter.** Build a small family of open stalls with visible counter legs, a balance with two pans,
   and awnings held up by the stall posts. Use existing sacks and handcarts at the back and put a bench by the
   fountain. Keep the central route clear. A covered market and the gatehouse should read differently at a glance.
2. **Stately home.** Reuse the bread oven and kneading board in the kitchen, which has four urns, two barrels,
   a crate and a hearth. Give the still-room an alembic and drying rack. Try the washstand in the best bedroom.
   Replace storage before taking more floor space. The piano and billiard table already distinguish leisure rooms.
3. **Temples.** Start with two conspicuous mismatches. The bellows shop has a hearth, anvil, table and barrel.
   The washing-place has seven statues. Put bellows by the anvil and a basin between the statues. Give the choir
   kneelers or a lectern. A covered rest for pilgrims would add comfort to the approach without furnishing the grove.
4. **Palace.** The reference layout has 17 stools and 12 benches. Try a folding seat for a petitioner, an inlaid
   table for an audience and a game laid out in a private room. A ceremonial screen and a runner on a low dais
   would help mark rank. A garden sundial would give the court a focal point. Keep the approach to the throne open.

A second review should compare the rooms at map scale with their doors and stairs in view. Look for a visible
change of activity on entering a room. A low count alone gives little reason to fill an empty space.

## Evidence and limits

Run `bun scripts/props.ts report` for the current counts and `bun scripts/props.ts json` for the tallies by kind.
The [authoring guide](../dev/authoring.md#choosing-a-map-prop) describes the visual picker.

- The stately home is `data/structures/manor.json`. The temples are the records of kind `temple` in the same
  directory at review time, namely `forge`, `grove`, `nave` and `tide`. Their combined diversity spans four
  different layouts. The sample excludes procedurally furnished abbeys.
- The palace is the reference in `packages/kyr-cartographer/test/structures/palace.json`.
- The city sample is pinned to commit `8f9bf6335e` on the separate city branch. To refresh it, follow
  `test/city-ward.test.ts` there. Use `CityWards.city(places.city, city).record('two', at, [2, 1])`
  for `city 180` at [17, 11], `city 89` at [15, 6] and `city 156` at [18, 13]. Count each fixture by kind.
  The three pairs gave identical totals, so `scripts/props/places.ts` keeps one pair. Other wards may differ.
- The records count explicit fixtures. Scenery in the architecture, light from windows, cloth on walls,
  tabletop details and objects placed during play are separate. No frequency of player encounters is inferred.
