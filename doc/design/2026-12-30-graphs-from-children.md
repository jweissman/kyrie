# Graphs from children (30 December 2026)

For whoever builds OR-13782 or a place with it. A throwaway trial, to learn whether a Deem template can make a large place
out of smaller ones: **it can, with no change to Deem.** Nothing of it is in the game yet.

## What there was

A floor of a deep can be drawn as a shape first and given positions after (`src/world/deep/deep-shapes.ts`, OR-10896).
The table holds two shapes, `ring` and `gauntlet`, each a fixed list of six beats. Neither can hold another.

## What was tried

A graph as a value: its places, its ways, the place it is come in by and the place it goes on from. Because every graph
has those two ends, any graph can stand where a single place could. Six functions make them, given to Deem as `Expressions`
gives its own:

| Function | Makes |
|---|---|
| `place(role)` | one place |
| `path(a, b, …)` | one after another |
| `split(a, ways, b)` | parted and met again: a way round |
| `hub(middle, arms…)` | arms gone out to and come back from |
| `behind(door, a, b)` | something shut off by one door, locked or hidden |
| `down(kind, floors…)` | floor over floor |

A wing may then be a cell, a chapel behind a hidden door, a cloister or a court; and the sides of a court are wings again.
In a template:

```
court: _s = mapGenList(wing, [#left, #left], 'left')
       g  = split(place('court'), concat(dig(#_s,0,'g'), dig(#_s,1,'g')), place('hall'))
floor: g  = path(place('stair'), dig(#_w,0,'g'), behind('locked', place('leader'), place('cache')))
```

Three seeds gave deeps of five floors with 38, 47 and 40 places and 4, 3 and 2 ways round, drawn in 2 to 48 ms, the first
the slowest. The solver there is (`GraphSolver.lay`) gave every one of the fifteen floors positions, in 19 to 41 ms a deep.

## What was learnt

- **A child keeps what its parent has worked out** under the same name. A wing in a wing then took its parent's choice, and
  its parent's again, without end. A key written `>name` is always the child's own (Deem has this already): every key of a
  template that may stand inside itself wants it.
- **Nothing bounds how deep one goes into another.** The depth left is handed down (`mapGenList(wing, [#left - 1], 'left')`),
  and a table for the last step holds only what ends.
- **Floors came out uneven,** 4 rooms to 14. A floor wants a least and a most, by drawing again or by what is left to spend.

## What it has to have to be built

- Ids from where a place stands in the whole (`floor2.court.left`), not a running number, so that a new option moves no
  other draw (DR-013).
- Ways with their minutes and kinds, one-way drops and barred doors, as `PlaceGraph` has them: one representation, and no
  second map (DR-627).
- Something to read a drawn one by: a tool that prints a floor's shape, and refuses one whose leader can be walked round
  or whose cache cannot be come to.
- What stands in a place is told by its role; what happens there is drawn apart from it (OR-13789).
