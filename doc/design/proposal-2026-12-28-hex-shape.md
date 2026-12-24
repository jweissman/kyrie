# A shape first, positions second: the first hex and its deeps

Proposal of 28 December, for DR-380 (OR-10896, OR-9202 to OR-9205, OR-9521, OR-8128). The owner: "less
wandering/circularity in general -- more structure"; and a hex is the world map zoomed in, its topology first and
then its space (DR-313, DR-314, DR-315).

## What the shapes are now

Read on ten seeds by `bun scripts/place-shapes.ts`; `ratchets.json` keeps the sums (`place-shapes.*`).

- **A deep** has 36 to 49 rooms and 9 to 13 dead ends. Its deepest place is 20 to 28 rooms in, and the way home is
  the way in: 231 of the 241 ways home were gone along already. The ropes and wheels the company sets up save four
  ways on one purpose of four, and none on the others. A walk that sees every room goes six ways in ten twice. Each
  level is one line with stubs.
- **The first hex** is one star on every seed: 74 places, 68 of them dead ends, one way round or none. 59 are the
  adventures' ways in, hung half an hour off three places of the wild.

## The model

`src/topology` (beneath the setting and the player): a graph of **places** (an id, storeys down) and **ways** (a kind,
minutes, one way or both, open at once or found or made). No position is in it. `DeepGraph` reads a deep's layout as
one, `ModuleGraph` a module's own places and ways, and `ShapeReading` counts either.

## What draws a shape

A Deem table, `data/generation/deep/shapes.json`: the template says how a shape is built and the tables which one is
chosen (DR-306). A shape is a list of **beats** and the ways between them:

| Shape | Beats | The way back |
|---|---|---|
| gauntlet | arrival, trial, trial, worst, way down | a drop or bar from the worst to the arrival, opened from its far side |
| ring | arrival, two arms that meet, way down | whichever arm was not come by |
| hub with keys | arrival, hub, two or three spokes, a shut way | the hub, one way from everything |

Each beat has a threat, one step more for every third beat, as Orsino's room sequences rise, and a guide (mob, trap,
treasure, elite) from the sequences we have. A shape declares one **pair**: a thing met at an early beat (a shut door,
a mark, a sound below, someone who asks) and the beat that answers it. A purpose goes on saying what its rooms are, by
role; the shape says where each stands in the run. No level has the shape of the one above it. Deem itself is not
changed unless a table cannot say this.

## Positions

One solver, `src/topology`: a graph and a seed in, a place for each on a grid out. It lays the longest run first, bends
each ring round, and puts stubs in free cells beside their place; ways that join are neighbours, and none cross where
that can be had. For a hex, a way's length follows its minutes and its bearing where one is said (OR-9521: the side a
province lies on, made a fact). The same graph and seed always give the same answer. A graph it cannot lay is an error
that names the shape, the level and the way, thrown as the world is made, and a spec draws hundreds so that none is.
Meaning is no longer read off a coordinate: five readers take `y === 1` for "on the run" or the largest `x` for "the
far end" (`deep-placement`, `deep-pacing`, `deep-order`, `town-tally`, `region-undertown`), and will ask the graph.

## What the page asks and draws

The engine gives one projection of the hex, `HexView`: the places the company knows, with name, kind and position, the
ways it knows between them, minutes, where it stands, its aim. The map's question gains its nearest scale: choose a
place, and the walk unfolds leg by leg. Every client draws those rows: the painted page's board zoomed in, the
Spectrum's cells, the terminal's list. The compass opens it, and points outdoors from a deep within a bound of ways. A
place's own page is unchanged: at most four rows, the way back last. An unknown way is never drawn, nor counted.

## Slices, in landing order

| Slice | What changes | What it could break |
|---|---|---|
| A | nothing a player sees: the graph, its reading, the numbers kept | the ratchets refuse a branch that adds dead ends to a deep |
| B | the five readers ask the graph; the solver; every level of the four purposes and the floors below drawn by shape | kept traces, the gate's `routine` and `delved`, the way known through (`DeepKnown`), one-act descents, the cache's hidden room, rumours that name a room |
| C1 | the wild drawn as rings of open places, each with a few ways in; bearings as facts | all 59 adventures findable, their order of waymarks, the painted board's marks, words of the corpus |
| C2 | places outside walked between in their own minutes | journeys' legs and pace; rations; Kyr rounds a way of ten minutes or more up to a whole ten, so 15 said is 20 walked |
| C3 | the hex view, on every client, and the compass that opens it | map images, the travel contract, DR-033's rule that another hex is reached only by the map |

B lands whole, and C whole. Neither is put behind a switch.

## Calls made, each of which can be taken back

1. **Shapes are per level, not per deep.** A level is what a company takes in one go. The cost: no loop that spans
   floors, except the made short ways.
2. **Roles stay the purposes'.** Shapes order the rooms that are written; no new prose is needed. The cost: a shape can
   only be as long as its purpose has rooms.
3. **The ways home are ratchets, the numbers of rooms are not.** Bigger is allowed; walked twice is not.
4. **A deep is one place of its hex,** its shape its own, seen by its own structure view (OR-9204), not on the hex map.
5. **The ways in stay in the first hex** (DR-166), spread over about a dozen open places where three carry them now.
6. **Positions are worked out when the world is made for a deep, and when it is drawn for a hex.** A deep's rooms never
   move; a hex's marks may be laid better later without touching a kept world.
