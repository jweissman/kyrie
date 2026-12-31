# Structures laid out flat and drawn (the owner, 30 December)

> One thing that seems important is being able to draw proper visualizations (not just diagrams) of complex structures --
> ie lay everything out flat on a big grid and present it to the player. There should be a branch that tries to explore
> some of this, ie a layout maker and svg renderer for dungeons, we should see if compatible and how we could
> integrate/upgrade it

And, asked nothing further, of where it might be: that a separate cartographer had not got very far, that a branch here
may have tried to add its parts, and that there may be things to use in another project of the owner's.

## What was found

- **Here:** no branch by any such name or subject, nor among those removed today. The page's plan of a floor is a diagram:
  `PlanLayout` gives each room a cell of its own, worked out from the ways alone, and `web/reader/plan-view.tsx` draws dots
  and curves. No room has a size, a wall, a door or a corridor.
- **In the owner's other project:** the whole of what is missing. Rooms carved to a shape on a grid of squares (square,
  eight-sided, round, crossed, pillared, a cave), corridors between them, doors by their kind (plain, open, locked, hidden,
  a portcullis), and an SVG drawn in ink on squared paper. Plain TypeScript, with nothing it depends on.

## Whether they fit

Tried on 30 December outside the tree: floors drawn by Kyrie's own templates (OR-13782), their rooms set by `PlanLayout`,
then carved and inked by the other.

| | |
|---|---|
| Floors asked for | 200 |
| Refused by the templates before any drawing (being mended, OR-13782) | 4 |
| Laid out, carved and joined, of the 196 left | 196 |
| Ways among them that did not run between neighbouring rooms | 0 of 1,459 |
| Time to draw, carve and join all of them | under half a second |
| Size of one plan | 17 to 19 KB |

They read as places at once. What the trial does not show: the floors authors wrote by hand, whose ways may not all run
between neighbours; and a floor known only in part.

**What must not come over:** the graph the other project chooses for itself. Here the world says what rooms there are.

## The furniture and the look (the owner, the same day, on seeing the first plans)

> I mean, I think it's okay for [the other project] to suggest furniture and other things. Ideally we'd give it hints etc but -- a
> plain map would be boring. That said I think it should sculpt the floor into a grid, and maybe work a little harder to be
> aesthetically interesting

This answers the lead, who had held that nothing should be drawn that the world does not have. The rooms are dressed, by
hints; what the world has is drawn first, and only that is pressed.
