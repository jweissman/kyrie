# The first dungeon, floor by floor (30 December 2026)

The plan of OR-13787 (DR-628), before anything of it is built. Shapes are written in the words of [Graphs from
children](2026-12-30-graphs-from-children.md); the module that draws them is OR-13782's.

## What stands today

**The depth is there already, and nobody comes to it.** Under the crypt every first dungeon has six floors or seven,
read in thirteen drawn countries: three or four its makers dug, then the old dark, then two of four written below it.
Each has a purpose, a landmark, a gate, a leader and something laid by. Twelve lives that began in the village were led
for a hundred moves each: eight or nine came to the second floor, one to the third, none lower.

Four things are wrong with it:

1. **The makers' floors are lines with stubs:** three to five dead ends of eight rooms, and often no way round.
2. **The lower floors are all of one size and two shapes,** six rooms, a ring or a run, and any kind has any of them.
3. **The danger goes down and up again.** The second gate is held at level 5. The third, in three kinds of four, is held
   at 1 or 2, with the king of level 12 beside it. The old dark's warden is level 8, and rats of level 1 live beside
   him.
4. **Nothing sends a company home but its wounds,** and nothing got at home opens the next floor.

So the work is shape, evenness and a reason between floors. Few new rooms are wanted.

## How a floor's shape is said

The six words are `place`, `path`, `split`, `hub`, `behind` and `down`; a `wing` is a cell, a chapel behind a hidden
door, a cloister or a court. **A seventh is wanted, `back(kind, g)`:** a way from a floor's end to its beginning, gone
one way (a chute) or barred from the near side until it is opened from the far one. The run's chute, the rope left
hanging in the dead-shaft and the climb up from a camp are all of them this, and a sheer drop (`down` by a way of no
return) may be drawn only onto a floor that has one.

**Today's floors are read by the same words, and are not written twice:**

| `DeepLevelSpec` has | It is read as |
|---|---|
| `spine: [a, b, c]` | `path(a, b, c)` |
| `branches: [{at, roles}]` | `hub(at, roles…)` in that place of the path; `?role` an arm drawn one time in two |
| `loops`, `round` from x to y | `split(x, [what lay between, the long way], y)`, the long way always or by its chance |
| `shaped`, a ring | `split(arrival, [path(first, second), path(aside, side)], worst)` |
| `shaped`, a run | `back('chute', path(arrival, split(first, [straight on, path(aside, side)], second), worst))` |
| the walled-up cache | `behind('hidden', its room, cache)` |

A spec with none of the new words draws the floor it draws now.

**For every draw, or the floor is refused and drawn again:** the leader's room is on every way down but one that
is hidden or goes one way; the
cache can be come to without passing the way down; a barred door's key, or word, or lever, is on the near side of it or
outside the dungeon, where the floor says so before the door does; the camp, where there is one, is not past the leader;
from every room there is a way up. The least and most rooms below are counted without the cache's chamber.

## The run of each kind

In the shapes, a name in italics is drawn, and all others are fixed by what the floor was for.

### The barrow (`bone`): one king's dead, and what they were laid over

| Floor | For, and who lives there | Leader; cache | Its shape (least to most rooms) | The way down |
|---|---|---|---|---|
| 1 the passage-grave | the first dead; robbers, bats | the burned man or two others (4); on him | `path(forecourt, passage, hub(chamber, recess, recess), back-stone)`, *robbers' camp*, *light-box* (6–9) | the portal stone, by a winch |
| 2 the halls of the dead | the king's people; the restless dead | the groom, the hound or the mourners (5); walled up off the hall of bones | `split(foot, [path(hall of bones, ossuary), the robbers' crawl], hub(gallery, embalmers, *well*))`, then the king's door (8–11) | the king's door, sealed; or the robbers' tunnel, once found |
| 3 the king's grave | his guard and his hoard; no strays | the champions (6), at the crack; the treasury, `behind` the king | `hub(antechamber, guard-room, path(king's hall, wing))`, the wing a chapel or a cloister of those laid beside him (6–9) | the crack under the guard's benches |
| 4 the old dark | nobody dug it | the wyrm or the old one (8); its hoard | *a ring or a run* round the pool (6–9) | past the den |
| 5 the mould-forest | fed by the dead above; spiders, hook-claws | the mould-mother (9); in the heart | `court` of groves, each side a wing (7–12) | a chimney of roots, or a sheer drop |
| 6 the black water | halls that sank; eels, crocodiles | the hydra or the water-wyrm (10); in the grotto | `split(shore, [causeway, path(dry ledge, wreck)], grotto)` (6–9) | the last floor today |

### The workings (`deep`): iron, and digging too far

| Floor | For, and who lives there | Leader; cache | Its shape (least to most rooms) | The way down |
|---|---|---|---|---|
| 1 the adit level | hauling out; goblins, bats | the goblin chief, wolf or render (4); on him | `path(mouth, adit, hub(crossing, winze, race), stope, shaft head)`, `split` by the vent's crawl (8–11) | the cage, the ladders or the ore pass, which goes one way |
| 2 the haulage level | loading and eating; ghouls, haulers | the shift-boss or the pale pack (5); walled up off the hall | `split(shaft bottom, [path(tub-road, stores), old heading], hub(hall, pump, *shrine*))` (8–11) | the walled stair |
| 3 the drowned level | smelting, till the water came | the overseer (6); the strongroom, `behind` a door whose key is on the second floor | `path(stair foot, split(sump, [lode, *stope*], furnace), rough cut)`, under water till the wheel above is set going (6–8) | the rough cut |
| 4 the breach | the wall broken through; the vein-born | the vein's warden (7); in the last gallery | `hub(vault, last gallery, *hollow*, path(heart, rift))` (5–8) | the crack the firing opened |
| 5 **another people's floor** | halls the miners broke into: the singers', or the king's | that floor's leader, at this depth (8) | that floor's own, come into in the middle | that floor's own gate |
| 6 the burning deep | an old smithy; mephits, smoke | the forge-keeper or the forge-wyrm (9); in the forge | `path(ledge, split(flues, [bridge, dead flue], slag), forge)` (6–9) | the cleft in the forge |
| 7 the road under the world | an older people's carts | the toll-keeper or the road's master (10); the toll | `path(steps, hub(road, waystation, shrine), gate, toll-hall)`, long and straight (6–10) | the road goes on, out of this dungeon |

### The cisterns (`waterworks`): keeping water, and being afraid of it

| Floor | For, and who lives there | Leader; cache | Its shape (least to most rooms) | The way down |
|---|---|---|---|---|
| 1 the gatehouse | opening the springs; snakes, frogs | the snake-keeper and three others (4); on them | `path(mouth, hub(gate-hall, race, *store*), reading-room, stair)` (5–8) | the bronze gate, or the great pipe, which goes one way |
| 2 the galleries | storing the valley's water; the drowned | the warden of the wheel and three others (5); walled up | `split(foot, [path(colonnade, wheel), dry conduit], hub(pipe-gallery, *cell*))` (7–10) | the sealed gate |
| 3 the deep cistern | shut and left to drown | the cold or the old crocodile (6); *a vault* `behind` its water | `path(landing, court(pillars), archive)`, dry only once the wheel turns (5–9) | the steps in the wall |
| 4 the still water | one pool they feared to drain; the salt | the salt-warden (7); in the source | `split(shore, [causeway, *drained bed*], pool)` (5–7) | the fall at the causeway's end |
| 5 the old dark | as above | (8) | the shape the floor above has not (6–9) | past the den |
| 6 the black water, or the road | as above | (9) | as above (6–10) | the last floor today |

### The singing halls (`singing`): stone opened by song

| Floor | For, and who lives there | Leader; cache | Its shape (least to most rooms) | The way down |
|---|---|---|---|---|
| 1 the porch | strangers, so far and no further | the door-dragons or two others (4); on them | `path(mouth, hub(hall of doors, listening-room, *dormitory*), gallery, stair)` (6–8) | the pivot-door |
| 2 the choir | singing the rock open; cantors, voices | the first cantor and three others (5); walled up | `cloister(choir-hall: cantors, *school*, tuning-room)`, `split` by the passage behind (7–10) | the singing door, opened by a note |
| 3 the still halls | where the song failed | the keeper of the chorus (6); in the root | `path(landing, court(chorus, echoes), nave, hub(heart, root))` (7–10) | the split in the unfinished wall |
| 4 the old dark | as above | (8) | the shape the floor above has not (6–9) | past the den |
| 5 **another people's floor** | a cistern or a grave the singers opened | that floor's leader, at this depth (9) | that floor's own | that floor's own gate |
| 6 the burning deep, or the mould-forest | as above | (10) | as above | the last floor today |

The floors under the makers' own stay drawn. What is new is that each kind draws among those that suit it, and that one
may be a floor of another kind's makers, drawn at the depth it is come to. The workings then want no old dark: their
breach is one. **That one change gives each kind as many as three more floors, and nothing of them is to be written but how the
wall was broken through.**

## Why a company goes home first

The first two floors ask for nothing, and are the first outing or two. From the third gate on, what opens the way on is
not in the dungeon, or not enough of it; it is told of by the floor above, plainly, before the gate is come to; it is
had in more ways than one; and none of it is a number or a level.

| Before | It asks for | Got from | Stands today? |
|---|---|---|---|
| 3, by the sealed door | the words round it read, in the old script | anybody who reads it: one of the company, or a scholar in the next town, shown a rubbing | the reading does; the rubbing and the scholar's answer are to be written |
| 3, by any other way | main force, and it is dearer: what was shut in comes up after them | one of the company strong enough, or a crowbar from the shop | yes (`seal`, `loosed`) |
| 4 | a way back up from a long drop: two ropes, or a climber, or three hours' work | the village shop | in part: one rope does, and the three hours' work is there in two kinds of four |
| 5, past the wyrm | proof against its breath. One ring lies by its pool; it serves one | the rest at home, from a smith or an apothecary, once its scorched or frozen stones have told which | the ring and the sign do; the rest is to be written |
| 6, the black water | a boat, or a floor above let dry | a carpenter, paid in timber or coin | to be written |
| 6, the burning deep | an hour when the flues do not blow, or wet hides | the forge's own tablet; a tanner | to be written |
| 6 or 7, the road | the toll, in the dead's own coin | the mint of the dead, or whoever in the country has some | the coin does (`mint.json`); the toll taken in it is to be written |
| the mould-forest | a draught against the dust, or a long way round | the herb-woman, who already steeps one thing | to be written |

Two of these send a company to another town and not only to the village, and that is wanted: lives meet no more towns
than the floor asks (3 of 3), so depth has to send them out. Whoever wants none of it can still go down by a dearer way.

## What is composed, and what has to be written

- **Composed as it is:** every purpose, landmark, gate, leader, keeper and camp above; the seals, the winch, the drowned
  floors, the shortcuts; the walled-up cache.
- **Composed anew, no words:** the makers' floors read as graphs; which floors suit which kind; a floor of one kind
  drawn at another's depth; a leader at each gate one level above the last, and whoever lives on a floor within three of
  them.
- **To be written:** how each people's wall was broken into (three sentences for each of four); the asks marked so
  above, each with the person who has the answer; caches for the floors that have next to nothing (a third floor worth 0
  to 30, a sixth worth 0).
- **To be measured:** all six floors of a barrow are 586 of a country's 15,194 things and 7 in 100 of its first facts,
  the lowest three under 3 in 100. Drawing those when they are come near would save a new life little today; it is worth
  doing once floors grow, and not before the first kind is proved. The start is timed before and after each step
  (OR-7850).

## In which order

The barrow first, whole, as the proof: four countries of the thirteen have it, and its danger is the least even. Its
shapes; its dangers made even; the rubbing and the scholar; the two ropes; the breath; the boat. A tool prints each
floor and refuses a bad one, over twenty countries. Then the workings, for another people's floor.

It is right when the acceptance of OR-13787 is met, and when a led life's second outing goes a floor below its first
because of something it did in between.
