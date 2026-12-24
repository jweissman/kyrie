# A shape first, positions second: the first hex and its deeps

Proposal of 28 December, for DR-380 (OR-10896, OR-10950, OR-9202 to OR-9205, OR-9521, OR-8128). The owner: "less
wandering/circularity in general -- more structure"; and a hex is the world map zoomed in, its topology first and
then its space (DR-313, DR-314, DR-315).

## What the shapes are now

Read on ten seeds by `bun scripts/place-shapes.ts`; `ratchets.json` keeps the sums (`place-shapes.*`).

- **A deep** has 36 to 49 rooms and 9 to 13 dead ends. Its deepest place is 20 to 28 rooms in, and the way home is
  the way in: 231 of the 241 ways home were gone along already. The ropes and wheels the company sets up save four
  ways on one purpose of four, none on the others. Each level is one line with stubs.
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

One solver, `src/topology`: a graph and a seed in, a place for each on a grid out. It lays the longest run first,
bends each ring round, and puts stubs in free cells beside their place; ways that join are neighbours, and none cross
where that can be had. For a hex, a way's length follows its minutes and its bearing where one is said (OR-9521: the
side a province lies on, made a fact). A graph it cannot lay is an error that names the shape, the level and the way,
and a spec draws hundreds so that none is. Meaning is no longer read off a coordinate: five readers take `y === 1` for
"on the run" or the largest `x` for "the far end" (`deep-placement`, `deep-pacing`, `deep-order`, `town-tally`,
`region-undertown`), and will ask the graph.

## What the page asks and draws: one scale of four

The owner, 28 December: "nav eventually just becomes unified with scrolling in/out", the scene, the hex, the hexes
about and the region, "the same actions are shown in both places" (OR-10939). The hex view is the second of those
scales and no map of its own. Neither the scroll nor the other three is built here. For them to join it, the
engine's projection, `HexView`, exposes:

- **its scale, and its joins**: the map's cell it lies in, for the hexes about; the place the company stands at, for
  the scene. Scrolling out or in keeps the same thing under the eye;
- **places** by the world's own ids: name, kind, position within the hex from 0 to 1, where the company is, its aim;
- **ways** by their passages' ids: their two ends, kind and minutes, only those the company knows. An unknown way is
  neither drawn nor counted;
- **the act of each**: the very row the menu offers, by its command, as `MapWays` gives a hex's (`go`). A place with no
  act is drawn and cannot be chosen, and no act is on the map alone;
- **the going**: a journey's legs by passage, as the engine unfolds them, so that it is drawn along the ways as the
  world map draws one, and stops where the company is stopped.

Every client draws those rows: the painted page's board, the Spectrum's cells, the terminal's list. Until there is a
scroll, the map as it is opened now and the compass as it stands lead to it: no new mark goes on the rail. From a deep
the compass points outdoors within a bound of ways. A place's page keeps its four rows at most, the way back last.

## Slices, in landing order

| Slice | What changes | What it could break |
|---|---|---|
| A | nothing a player sees: the graph, its reading, the numbers kept | the ratchets refuse a branch that adds dead ends to a deep |
| B1 | the solver; the three floors below the makers' works drawn by shape (below) | the walks that go so far down; the wardens' fights |
| B2 | the five readers ask the graph; the four purposes' own levels drawn by shape, the first level last | kept traces, the golden route, the gold's rounds, the gate's `routine` and `delved`, the way known through (`DeepKnown`), one-act descents, the cache's hidden room, rumours that name a room |
| C1 | the wild drawn as rings of open places, each with a few ways in; bearings as facts | all 59 adventures findable, their order of waymarks, the painted board's marks, words of the corpus |
| C2 | places outside walked between in their own minutes | journeys' legs and pace; rations; Kyr rounds a way of ten minutes or more up to a whole ten, so 15 said is 20 walked |
| C3 | the hex view, on every client, its acts the menu's by id, opened by the map and the compass there are | map images, the travel contract, DR-033's rule that another hex is reached only by the map |

B1 lands alone, B2 a purpose or a level at a time, and C whole. Nothing is put behind a switch.

## B1: what it was to move, said before it was built, and what it moved

The floors under the makers' works are on every first deep, three to a world, far past the first hour, and no gear
nor story of the makers is laid out in them, so the way of drawing is proved there. Each is now one line of four rooms
with stubs, an outlying camp among them. Read on the ten seeds' thirty floors:

| Measure | Before | What would show it worked | Built |
|---|---|---|---|
| dead ends within a floor | 69 | none | none |
| floors gone round: in by one way and home by another, no room between crossed twice | 0 of 30 | 30 of 30 | 30 of 30 |
| floors with a choice of way before their way down | 9 of 30 | 30 of 30 | 30 of 30 |
| and something told of each of its ways before one is taken | 5 of 30 | 30 of 30 | 30 of 30 |
| the way home from the deepest place, all ten deeps | 241 ways | 210 or fewer | 215 |
| of those, gone along on the way in | 231 | 200 or fewer | 187 |
| ways walked again, seeing everything | 582 | 530 or fewer | 456 |

The way home missed its mark by five ways: the deepest place is now a room on the ring's far arm, not the den.

Two shapes: a **ring** (two arms from the arrival to the warden's den, one short and held, one long, by the camp) and
a **gauntlet** (a line to the den with a side arm, and a drop from the den back to the arrival, seen from under it at
the start and gone down at the end). The hub waits for a way that a key opens.

Because of the drop, one rule of the setting changed: a noise draws a dweller out only by a way the company could go in
by itself (data/rules/inhabitants.kyr). Before that, a company at the foot of the stair could call the floor's warden
down the drop.

And one gap in the page's lead showed on the new floors: where the way on goes through a lair, the page said that the
way was held by more than the company can take, and led in all the same; a led life died of it. No lead goes into such a
lair now (Guarded.lairs, OR-10952), but by the aim's own way, marked.

The band that a shape sets graver than its floor keeps its post, as the wardens do: met by the way that tells of it, and
never come upon elsewhere on the floor.

## Calls made, each of which can be taken back

1. **Shapes are per level, not per deep.** A level is what a company takes in one go. The cost: no loop that spans
   floors, except the made short ways.
2. **Roles stay the purposes'.** Shapes order the rooms that are written; no new prose is needed. The cost: a shape can
   only be as long as its purpose has rooms.
3. **A deep is one place of its hex,** its shape its own, seen by its own structure view (OR-9204), not on the hex map.
4. **The ways in stay in the first hex** (DR-166), spread over about a dozen open places where three carry them now.
5. **Positions are worked out when the world is made for a deep, and when it is drawn for a hex.** A hex's
   marks may be laid better later without touching a kept world.
6. **The hex view waits for no scroll.** It is reached as the map is now, and the scroll replaces that way in later.
