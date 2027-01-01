# kyr-cartographer

Floors laid out flat and painted. Rooms and the ways between them go in, as plain values; where every wall, door,
stair and thing of them lies comes out, by the square, and a lit picture of it where one is asked for.

It depends on nothing: not the game, its language or a browser (`test/small/layers`). It has no words for a player in
it and no chance of its own: whatever is asked for the same is laid the same, by its seed.

## The entry

The package exports one entry, `kyr-cartographer` (`src/index.ts`). Code outside it imports it by that name.

```ts
import { FloorPlanner, PlanChecks, PlanInk, PlanRelief, PlanWalked, type UseBook } from 'kyr-cartographer';

// What a room of each use is like is the asker's to say; `plain` is a room nothing is said of.
const plain = { long: [4, 6], short: [3, 5], shapes: { built: ['square'], cut: ['cut'], cave: ['cave'] }, pieces: [] } as const;
const nave = { ...plain, long: [9, 11], short: [6, 7], pieces: [{ kind: 'bench', how: 'pews' }] } as const;
const book: UseBook = { uses: { plain, nave } };

const plan = FloorPlanner.plan({ seed: 'the old chapel', made: 'built', age: 1, wet: 0,
  // `at` is a cell among the others, a column and a row, and no distance. The first place is where it is come in by.
  places: [{ id: 'porch', at: [0, 1] }, { id: 'nave', at: [0, 0], use: 'nave', has: [{ id: 'font', kind: 'altar' }] }],
  ways: [{ id: 'west_door', a: 'porch', b: 'nave', kind: 'door' }], leaving: [] }, book);

const wrong = [...PlanChecks.wrong(plan), ...PlanWalked.wrong(plan)];          // [] of a plan that is true
const picture = new PlanRelief(plan, 16).picture('porch');                     // rgba, 16 points to a square
const { names } = PlanInk.marks(plan, { names: { nave: 'The nave' }, here: 'porch' });
```

`test/readme.test.ts` runs that.

## What is asked, and what answers

| Asked | By | Answer |
|---|---|---|
| A floor from its rooms and ways | `FloorPlanner.plan` | a `FloorPlan` |
| A floor of a building kept as a record, drawn by its own lines | `StructurePlan.of` | a `FloorPlan` |
| Buildings on one ground as one record | `StructureJoined.of` | a `Structure` |
| A building stood up from its rooms and what joins them | `StructureStood.of` | a `Structure`, or none |
| Only what is known of a floor | `PlanKnown.of` | a `FloorPlan` with nothing else in it to give away |
| What can be pointed at, and what is at a point | `PointedAt.all`, `Pointing.at` | `Pointed` values |
| Where one can stand, and what stops a step or a bolt | `PlanStops.of`, `Reach`, `Runs` | grids over the plan |
| What is loose and may be thrown or broken | `LooseThings.apart` | the floor, and the things |
| The picture of it | `new PlanRelief(plan, unit).picture(here)` | `Picture`: points, and the box of the plan they are of |
| The names and marks over it | `PlanInk.marks` | `InkMarks`, for whoever draws them |
| Its fires, its coloured glass, what is overhead | `Fires.of`, `PlanGlass.of`, `Overhead.of` | values to light and lay over it |

A square is one number, `y * width + x`; a side is 0 east, 1 south, 2 west, 3 north; every other measure is in squares.
The values are told in `src/plan-types.ts` and `src/structure-types.ts`.

## What holds of a plan

Each says in words what is wrong, and nothing where all is right.

- `PlanChecks`: it can be walked as it was asked for, and shows nothing that is not there.
- `PlanWalked`: the same, by walking the floor as it is painted.
- `PlanBuilt`: it is a place somebody built: one wall about it all, nothing in a doorway, each thing where it is of use.
- `PlanKept.moved`: one plan is another with something added, and nothing that was there has moved.
- `StructureWalked`: a building's ways go through its walls, before it is let into the world.

## Proving a change

`bun run test:cartographer`, at the root, is the package alone: its types, and its specs from its own folder, where
nothing of the game is loaded. `bun run test:for` runs the nearest of them first. A spec whose subject is a plan or its
picture belongs in `test/`, importing nothing of the game; its kept time goes into `test/timings.json` by hand.

The game tells the package of its world in `src/topology` (`floor-plans`, `stood-places`, `room-uses`), and keeps what it
has laid.
