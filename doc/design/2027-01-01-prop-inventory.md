# Fittings by place

1 January 2027 · [DR-687](../DECISIONS.md#dr-687--the-tools-on-a-plan-tell-the-work-of-the-room--2026-12-31--active)

## Integrator handover

Start with the [visual picker](../dev/authoring.md#choosing-a-map-prop). Rebuild it from the branch.

```sh
scripts/machine/heavy.sh bun scripts/props.ts html > /tmp/kyrie-prop-inventory.html
```

- **In play.** Walk the palace library and the market basin. Check the aisles between shelves,
  the approaches to the stalls and the route past the fountain. The counts in
  `bun scripts/props.ts report` keep the sample places separate from the room studies.
- **For the city builder.** Compare `#lane`, `#shop` and `#traditions` in the picker. These are
  reusable plans. Choosing a regional chair alone leaves the rest of a district unchanged.
  Keep openings with their posts and turn the whole plan together. Check the garden gate and
  the shop delivery route after turning. See `test/city-ward.test.ts`.
- **On impact.** Strike the candle group and the bookcase. Look for separate candles and books
  leaving the shelves. In `web/arenas/arena-play.ts`, keep both sources of change to
  `ArenaPlay.pointed`. People can arrive or leave while props stand still. A moving prop can
  change position between ticks even with the same people present. Check that a bystander
  remains selectable when a prop breaks and that fragments drop out of the targets.
  See `test/arena-people.test.ts`, `test/small/arena-play.test.ts` and `test/floors-loose.test.ts`.

## Regional building traditions

Choose **Regional traditions** in the picker, or open `#traditions`. Each hall opens its own
study. The two smaller pictures give the records for the chair and doorway.

| Tradition | Hall | Detail to carry into another building |
| --- | --- | --- |
| River merchant | Weigh house | A peak over green slats, picked out in oak |
| Highland | Winter moot | A broad peg through red wool, beneath a low stone lintel |
| Southern court | Water court | Blue diamonds cut through the back and the sides of the arcade |
| Woodland | Foresters’ lodge | A fork that carries a leaf or a light |
| Imperial | Hall of petitions | Bronze shoes and a diamond inside a diamond |
| Coastal poor | Net menders’ hall | Rope round the timbers and a red patch on old canvas |

Use `CivicHalls.of('southern')` from `src/topology/city/civic-halls.ts` for a whole plan.
For a single door, `CivicHalls.entrance('southern', [5, 7], 'square', 'hall')` returns a
`fixture` for the square and a `way` through the wall. Allow four squares along the north
edge of the square, one for each post and two for passage. The hall floor ends one square
north of the posts. Turn the assembled plan together. The chairs can move independently.

## A room in the thickness of a wall

In the picker try `#oriel`, `#inglenook`, `#reader` and `#shop`. Copy a plan for the whole
arrangement or use `Recesses.join('reader', [1, 5, 12, 4], 'hall')` from
`src/topology/city/recesses.ts`. The box is the hall floor. Reserve four squares north of the
box, three for the new floor and one for the wall. Add `annex` to the rooms, `way` to the ways
and `fixtures` to the fittings. The optional fourth argument names the new room by id.
Turn the assembled plan with `PlanTurn.of`.

| Plan | Width along the wall | Leave clear |
| --- | ---: | --- |
| A book left on the sill | 4 | The approach to the middle cushions |
| Two settles by the fire | 6 | The tiles between the settles |
| The stag in the glass | 6 | The light above the desk |
| Cloth by the yard | 8 | The two squares on the right, for deliveries |

## A place to stop along a street

Open `#inn`, `#laundry` or `#votive` in the inventory for the rider’s stop, the wash yard or the
sun shrine. Open `#lane` for a service wall and a garden gate side by side.
Search for `street fittings` to see all fifteen pieces separately.

Use `Frontages.at('laundry', [4, 2], room, 1)` from `src/topology/city/frontages.ts` to put the
well and its deck against a north wall. Append the returned `fixtures` and `marks` to the structure.
The origin is the upper left after turning. Allow six squares along the wall and four towards the
street. The fourth row is for passing. Place the door beside the group as in the inn study.

In the back lane the `service` frontage takes the left half of the wall. The oak door is shut.
Only the clear opening in the `garden` frontage leads through. Leave its middle two squares open
and line the passage up with them. The turned gate leaf sits along the path. The rain barrel
and the stone channel are separate pieces, so the barrel can also stand beside a drain.

## Reading the silhouette

Try the fitting first on its own, then at the size of a room. In the smithy the pale ends of the logs
separate a woodpile from the planks of the bench. In the bee court the platform, dark opening and
landing board all face the path. Search for `beehive` or `skep`. In the college quadrangle a triangular
gnomon stands above the hour marks. In the naming chapel a cluster of shafts carries the octagonal
bowl. Compare the same font on a single square in a small shrine.

When a fixture repeats, spend the detail on its edge. A stringer holds the ends of a pew apart and the
last finial marks the aisle. Keep the room around a single ornament quiet enough to see the difference.

### Choosing a work surface

Search for `ironbound bench` to find a smith’s vice, `writing desk` for a pair of drawers under green
leather, `tiled dresser` for a washable top above a cupboard, or `draped trestle` for a striped cloth.
The first tool in the recipe that needs a particular surface chooses it. The others keep the plain
`leather bench`. The height and the two tool positions stay the same across the set.

## Traces of life

The printer’s cat has left seven steps in wet ink. Someone at the pump has a pebble two hops from home.
A snail in the bee court is still making its first crossing. Try the [floor marks](../dev/authoring.md#leaving-a-trace)
as a last pass over a room. One unattended detail often tells more about the day than another piece of furniture.

The room studies and five courts each show one example. In the generated market, petals blow across
the lane from the flower seller. These drawings share a collection in the picker and stay out of the fixture
counts below. The trace is static. The story it suggests belongs to the viewer.

## Choosing a composition

The first inventory had 1,053 entries. Of these, 598 described a trade bench by a pair of drawings.
Only eight described the contents of an ordinary table or shelf. Of 172 fixture kinds, 126 had no extra
search tags beyond the classification, source and room information. A search for a metal focal piece
or a repeating seat had no direct answer. The picker now carries a visual role and a characteristic
surface. The room studies also connect related objects across different uses.

| Suggested role | Fixture kinds | Absent from nine samples | Newly shown in studies |
| --- | ---: | ---: | ---: |
| Focus | 51 | 28 | 12 |
| Support | 60 | 23 | 13 |
| Rhythm | 38 | 12 | 9 |
| Accent | 34 | 14 | 9 |
| Ground | 19 | 13 | 5 |
| Total | 202 | 90 | 48 |

The nine samples are the first four places and the five town courts. Count a fixture once across their
union. Keep the studies separate so a demonstration cannot improve the result for the places being
reviewed. Run `bun scripts/props.ts report` to repeat the comparison.

**Begin with an action and its empty space.** A family gathers at the font. Someone has to turn from the
press with a wet sheet. A smith needs clearance at the anvil. Furnish the edges of that space first.
Repeat one shape along a useful line, then stop it at a crossing. Try a single change of surface or light
near the work. In the sewing room the round wheel recurs in the hoop and the flower in the lattice.
The lamp picks out the thread. A second tall screen would hide the work.

**Let a small piece lead.** Twenty potential focal pieces already sat outside the samples. The new
table settings put the evidence of a particular task on an existing surface. The block and its reversed
print, the unfinished stitch and the ground herbs all use the same trestle. In another room a table
with a setting can support a larger piece. The role is a starting suggestion, never a placement rule.

**Try each in the same bay.** Each study fits a twelve by eight rectangle and a two-square entrance at the
south. Copy the whole room for the spacing, or use its cards to change the selection.

| Study | Start with | Leave clear |
| --- | --- | --- |
| The first impression | Screw press and proof | The turn with a wet sheet |
| The unfinished flower | Embroidery beside the wheel | The seat beside the screen |
| The apothecary | Mortar and cut herbs | The way from washstand to bed |
| The transit | Telescope and chart | The middle of the roof |
| The naming chapel | Font between two lights | The gathering inside the pews |
| The pigeon post | Letter facing three sets of boxes | The crossing to the birds |
| The bee court | Well across from paired hives | The path outside the flower beds |
| The smith’s reach | Fire, anvil and tools | The swing of a hammer |
| The carp pool | Fish in the open water | The walk from the deck around the pool |

**Where to look next.** Thirteen of the nineteen ground pieces were missing, largely because the samples
favour interiors and paved courts. The carp pool tries a wet bank. The iris and rushes stand at
the edge, the lilies lie in the water and the flowers of the tree fall on the deck. Try a dry verge and
a cave mouth next.
There is also just one pottery fixture in the surface index, the urn. The crocks on a shelf suggest a
small family of open, lidded and pouring vessels for a kitchen or a potter’s yard.

## Five courts for the town

The generated market and gatehouse now use 30 kinds in 59 placements. Eight dry stalls used to
repeat three trades. Bread, cheese, flowers, pottery and books take the five duplicate pitches.
The two fish sellers still share their own balance. The cart still fits.

These [small courts](../dev/authoring.md#furnishing-a-town-court) are studies for the city designer.
Count each on its own. Each cell gives distinct kinds / placements from `bun scripts/props.ts report`.

| Court | Functional | Comfort | Mechanical | Decoration | Total |
| --- | ---: | ---: | ---: | ---: | ---: |
| Morning market | 10 / 10 | 0 / 0 | 2 / 2 | 0 / 0 | 12 |
| Rose walk | 0 / 0 | 2 / 3 | 0 / 0 | 6 / 17 | 20 |
| College quadrangle | 7 / 12 | 2 / 5 | 2 / 2 | 2 / 8 | 27 |
| Pump yard | 10 / 11 | 3 / 3 | 1 / 1 | 3 / 4 | 19 |
| Bell and wheel yard | 11 / 14 | 0 / 0 | 5 / 5 | 0 / 0 | 19 |

The clear space has a different use in each. A buyer can cross between the stalls, a visitor can
see the bower from the birdbath and the meridian runs beneath the quadrant. The cobbler works on dry boards
beside the wet yard. A smith can take a wheel away without crossing the forge.

## The market basin after the quay was fitted

The [harbour fittings](../dev/authoring.md#furnishing-a-quay) bring the market and gatehouse to
25 kinds and 59 placements. The braziers still number 13. The middle terrace trades one of its
three carts for a fish auction. The landing has two barges, their posts and a capstan.
The lower street has a water butt, an anchor sign and a bracket lamp. Two trades advertise on
the high street, between the nets and the laundry.

| Place | Functional | Comfort | Mechanical | Decoration | Total |
| --- | ---: | ---: | ---: | ---: | ---: |
| City quarter | 15 / 40 | 2 / 3 | 6 / 11 | 2 / 5 | 59 |

## A second walk through the four places

The market and gatehouse now have twelve kinds of fitting. The eight awnings face a common lane or the
basin. The high street keeps its lights at the stairs. A counting board and a balance stand between the two
upper stalls, and the seats at the fountain stand on grass, leaving the paving free. Braziers account for
13 of 37 fittings. The ten roofed blocks that preceded the stalls counted as architecture.

Each cell gives **distinct fixture kinds / placements**. The same four samples appear in both tables.

| Place | Functional | Comfort | Mechanical | Decoration | Total |
| --- | ---: | ---: | ---: | ---: | ---: |
| Stately home | 13 / 66 | 11 / 37 | 3 / 3 | 5 / 44 | 150 |
| Four temples | 16 / 74 | 7 / 12 | 3 / 3 | 19 / 379 | 468 |
| Palace | 5 / 29 | 6 / 36 | 1 / 1 | 7 / 132 | 198 |
| City quarter | 6 / 23 | 2 / 3 | 2 / 6 | 2 / 5 | 37 |

- In the house the kneading board moves beside the hearth. Crockery and bread stand on opposite
  sides of the kitchen. The stillroom has phials between the herbs and the still, and a table for cutting roots.
- A lectern and a reliquary flank the ice altar, with a kneeler on each side of the approach.
  In the tide temple, follow the causeway down from the island of names to find a dry bed and a washstand.
  The grove keeps its clearings.
- In the palace, folding screens frame the throne. The game has its own end of the library and a seat
  on either side. The north-west garden tells the hour. The other three keep their fountains.

## The first review

**Start in the market.** A handcart is the only sign of a mechanism in the whole comparison.
Twenty of the market and gatehouse pair's 31 fittings are braziers. A balance on a merchant's counter,
a cloth stall and somewhere to sit would make a trading street legible without a label.

### A count at the time of the review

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

### First passes, in order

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
- The first city sample came from `8f9bf6335e`. The picker now calls the city builder at [17, 11]
  in `city 180` for the same pair. The other two pairs in `test/city-ward.test.ts` have the same layout.
  Other wards may differ.
- The records count explicit fixtures. Scenery in the architecture, light from windows, cloth on walls,
  tabletop details and objects placed during play are separate. No frequency of player encounters is inferred.
