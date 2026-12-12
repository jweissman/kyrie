# The product's critical path, read from the feature map (15 December)

The owner, 15 December: "What verticals are we doing well in? Where are we falling short? What would help us move
forward globally most quickly? What is the 'product critical path' as opposed to the architectural/platform one we've
been trying to identify?" The lead's reading, from the feature files and the buglist at main of 15 December.

## Where the map stands

| Aspect | Capabilities | With no met scenario | Met scenarios | Wanted, open | Open P0/P1 rows |
|---|---|---|---|---|---|
| I. Play | 39 | 7 | 398 | 280 | 8 |
| II. World | 54 | 30 | 195 | 184 | 2 |
| III. Simulation | 163 | 117 | 69 | 50 | 0 |
| IV. Experience | 25 | 1 | 502 | 273 | 6 |
| V. Language | 14 | 6 | 67 | 127 | 1 |
| VI. Platform | 27 | 0 | 140 | 186 | 10 |

**Doing well:**
- **The way in:** openings (86 met), creation (73), the title (50).
- **The page:** the Spectrum (126), rows (82).
- **The platform:** every capability represented, and since today a runtime free of the setting.

These are the verticals the owner's play has pressed hardest, and the effort shows.

**Falling short:**
- **Simulation is mostly unrepresented:** 117 of 163 capabilities have no met scenario.
  - That is by design, not by neglect: the world is simulated only as deep as play reads it.
  - It does mean "the world goes on of itself" is mostly a promise.
- **World is half unrepresented:** 30 of 54 capabilities.
  - The country (2 met, 32 wanted) and the visual atlas (4 met) are thin.
- **Within Play, the weakest verticals are what comes after the first fight:**
  - spellcasting: 12 met, 43 wanted;
  - perks unlocked: 3 met, 16 wanted;
  - belongings: 18 met, 28 wanted;
  - markets: 10 met, 15 wanted;
  - companions: 18 met, 20 wanted.

## The product's critical path

The platform's path has been the spine: one action identity, receipts, one offer, ports, values. The product's path is
the reference loop's, and its test is the owner's: **would a player willingly make a fifth expedition?** (AGENTS.md,
"The reference game"). Read as a chain, the loop is only as strong as its weakest link:

| Link | Its capabilities | Reading |
|---|---|---|
| 1. A quick, legible way in | openings, creation, title | strong (the doors and roster fixed today) |
| 2. A town worth a look, its jobs uncovered | markets, trade, settlements | thin: markets 10 met; trade apart from buying (OR-8628) |
| 3. A lead that connects forward to the dungeon | gold-thread, wayfinding | **broken in places**: the gold ends at the deep's mouth (OR-8094), wayfinding 4 P1 |
| 4. A dungeon with stakes | dungeons, fights | **weak**: "combat is trivial" (OR-8129, the owner, 9 December); fights 41 wanted |
| 5. A reward that matters | expedition economy, holdings, belongings | **weak**: rewards undesigned (OR-8617), no safe-house (OR-8622) |
| 6. A character who grows | perks, spellcasting, the sheet | **weak**: a perk at every level is ruled, but perks have 3 met scenarios, spells 12 |
| 7. A reason to go again | the economy's loops, the company core, the town's next lead | **missing**: designed only as directions today |

The platform path is nearly done for beta: ports, layers 0, values, cycles 0. The product path's weak links are 3 to
7, everything after the way in. Links 4 to 7 are design-heavy, which is why they stalled behind the defect queue.

## What would move it most quickly, globally

1. **Make the loop's chain measurable end to end.** One seeded walk, the "fifth expedition walk", plays the reference
   life through five expeditions. At every link it records whether the player had a reason to go on: a lead, a stake, a
   reward, a growth. Measuring the purse alone is not enough. The quantity gate's careful player is most of it already;
   what it lacks is the links' readings. The loop's weakest link is then a number that can fall.
2. **Fix link 3 before links 4 to 7:** the errand at the dungeon's mouth hands on the next aim (OR-8094). A broken
   lead hides every later link from play.
3. **Design links 4 to 7 together, on paper, before code.** Stakes, reward, growth and return are one economy:
   - the owner's five resources and fatigue processes (OR-8617);
   - the company core and the safe-house (OR-8622);
   - a perk at every level;
   - the SRD's arithmetic for the fights (srd-arith2-1215, landing once CI holds).

   Each link built alone has stalled. One design page, proved on a tabletop as the owner asked, then built as slices,
   each lowering the walk's weakest-link number.
4. **The menu specification** (doc/design/menu-items.md, OR-8098) runs beside this. It is the page every link is played
   through, and its census is cheap.
5. **Leave Simulation's unrepresented capabilities unrepresented** until a link of the loop needs one. Promote it then,
   with its representative, as the census asks.

## What it is not

Not a call to stop the platform's or the language's work. Those tracks are near their beta ends (OR-8067, OR-6503,
OR-5201), and each is a builder's stream. It is a call to give the Game stream one measurable target, the loop's
weakest link, in place of the defect queue's next row.
