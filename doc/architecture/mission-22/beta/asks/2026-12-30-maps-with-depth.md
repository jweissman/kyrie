# The maps, over again: light, height, layers, and a very large dungeon (the owner, 30 December, night)

Said of the sheet of floor plans, and then of each trial of a new drawing as it was made.

> Maybe good to take another quality pass over the aesthetics of the maps -- they still look a bit rough to me

> And I guess I'll just say -- none of these maps seem deep (all are tiny?), or to reflect topological/recursive architectural pattern language we've been developing -- it would be nice to have an example of a very large dungeon

> Maybe this will be addressed but -- I guess another obvious thing is just layering, ie we need to draw the floor first, then highlight areas (e.g. the current area which is outlined in white), _then_ draw walls, then objects etc (currently the highlight cuts off a column). More generally I guess we should try to reify/compose/assemble this structure as a visual artifact -- even a single room should look rich and deep. The visualizer should be free to introduce nonfunctional objects, especially if they reinforce a theme (and could potentially even feedback generated objects back to narrative engine so they can be described but the idea is they're "not worth mentioning")

> I think the rooms need a lot more differentiation here too -- some should be large, and there should even be huge/cavernous rooms with a ton of things in them sometimes. Currently they all look about 15-20 units. Although too big could make layout/pathing harder I guess

Of the first trial, lit well and seen flat from above:

> Hmmm, it's lost a lot of the apparent depth which made the top one interesting though

> There's this gunky 'mud' that shows up and is just rendered as kind of blobby gray -- not very visually interesting, I'd prefer a slightly more careful rendering

> There's also still very hard cutoffs (eg where angled walls meet stairs) and "overhangs" (walls jutting out further than the wall they meet/intersect)

What was made of it is DR-663 and DR-664; the rows are OR-13968 to OR-13975.

## What the trial showed

Tried outside the tree, on the same four floors and on one large place written for it.

- **The forms were never the limit; the layout was.** `GraphSolver` has four rows, sets one room down at a time, and refuses
  a floor whose ways stretch more than two cells. Every floor drawn so far has eleven rooms or fewer.
- **Laid part by part, a large place comes out at the first asking:** 224 rooms on four floors, 42 to 68 on each, written as
  quarters within quarters in the forms there are. Each part is laid as one block, the innermost first, then turned and set
  down where its ways are shortest. It takes a quarter of a second for the largest floor, and `PlanChecks` found nothing wrong
  with any of the four.
- **Great rooms can be had** where a room may take several cells of the grid. When it had to stand in one, its whole column was
  as wide as it was. Rooms of 9 squares and of 438 then stand on one floor.
- **Furnishing by a room's use does not grow with the room:** a hall of 438 squares had one table in it. Filled by an aisle,
  ranks of pillars and bays, it had ten. In one hall of the four floors the furniture then stood across the way through,
  which the package's own check caught.
- **The drawing is a height for every point, and light over it.** The trial took 3 to 12 seconds a floor in Python, with
  nothing done to make it quick.
