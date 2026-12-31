# Graphs from children (30 December 2026)

For whoever writes a place with it. A throwaway trial, to learn whether a Deem template can make a large place out of
smaller ones: **it can, with no change to Deem.** What was then built (OR-13782) is [the words](#the-words-as-built) below;
the ring and the gauntlet, which every floor below the makers' works is, are written in
them (`data/generation/deep/shapes.json`), and each floor is as it was.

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

## The words, as built

They are functions of a Deem expression (`src/topology/place-forms.ts`), given by `PlaceTemplates` when it is made. Each gives a form: its places, its ways, where
it is come in by and where it goes on from.

| Word | Makes |
|---|---|
| `place(role, size)` | one place; its size, where it matters: `closet`, `room`, `great` or `vast` |
| `path(a, b, …)` | one after another |
| `split(a, [x, y, …], b)` | parted and met again; `nihil` among them is the straight way |
| `hub(middle, x, y, …)` | arms gone out to and come back from; it is gone on from by its middle |
| `behind(door, a, b, key)` | `b` shut off from `a`; it is gone on from by `a` |
| `down(going, a, b, …)` | floor over floor, `floor1`, `floor2` |
| `back(going, a)` | a way from its end to its beginning: one way (`chute`), or opened from its end alone (`rope`, `ladder`) |
| `gate(going, a, door, key)` | how it is gone on from, whatever comes next: the way down a floor has |
| `way(going, x, y, a, door, key)` | one more way between two of its places, each said by its role or by where it stands |
| `by(going, a)` | come to and gone along otherwise than at a walk |
| `at(name, a)` | called by its author's name for where it stands |
| `past(role, a)`, `kept(role, a, but)`, `rooms(least, most, a, but)` | what must hold of every draw |

- **Goings:** `walk` (2 minutes), `long` (6), `chute` and `drop` (1, one way), `stairs`, `ladder`, `shaft` and `rope` (5). A
  caller may give others.
- **Doors:** `hidden` till it is found, `barred` till it is worked open, `locked` till its key is had. A key is the role of
  the place where it is had (a key, a word, a lever), the nearest there is; or `'outside'`. A gate or way needs no door.
- **Names.** A place's id is where it stands: `floor2_wing_left`, a name Kyr and a row's command have as they have any
  other (a dot is not). A role or an `at` is one word in small letters. In a `path`, and at either end of a `split`, a part goes by
  its role; one drawn by another template must be named there with `at`, and is refused if not. Arms, sides and floors are
  named by which they are.
- **What a template draws is its key `shape`;** beside it, a template drawn by itself has a `plain`: one shape made of the
  words alone, with no chance in it and no other template, as sound as any draw must be. It is proved as the file is read.
- **`PlaceTemplates.draw(key, template, {depth, up})`** is for a life, and never throws for a floor. It gives the
  `PlaceGraph`; `cells`, where each place stands on its floor; the template's other keys as `told`; why each draw before it
  was refused; and `plain: true` where all were, and the plain shape was given. **`strict`** is for an author, and throws
  instead, with every reason.

```json
"wing":  { ">_kind": "=lookup(wings, #left > 0 ? 'deep' : 'last')", ">_one": "=gen(#_kind, {left: #left - 1})",
           ">shape": "=#_one.shape" },
"court": { ">_sides": "=mapGenList(wing, [#left, #left], 'left')",
           ">shape": "=split(place('court'), [#_sides[0].shape, #_sides[1].shape], place('hall'))" },
"floor": { "_wing": "=gen(wing, {left: 2})",
           "shape": "=gate('stairs', rooms(3, 9, kept('cache', past('leader', path(place('stair'), at('wing', #_wing.shape), behind('hidden', place('leader'), place('cache'))))), 'cache'), 'barred')",
           "plain": "=gate('stairs', path(place('stair'), place('hall'), behind('hidden', place('leader'), place('cache'))), 'barred')" }
```

## To see one

`bin/kyrie deem place <file.json> [<template>] [--keys a,b,c] [--given name=value]` prints what each key draws, side by
side, and what 200 keys come to. `*` is where it is come into.

```
b: rooms 7, ways round 0, dead ends 3

[*antechamber]-----[ guard_room ]-----[   crack    ]
      |
[    king    ]-----[   chapel   ]--?--[ reliquary  ]
      ?
[   cache    ]

200 keys: 200 drawn at the first asking, 0 after more, 0 never
```

This is [the king's grave](../authoring/examples/kings-grave.json), written so that no draw of it is ever refused for its
size. **Bounds are met by what is drawn, not by drawing again:** its four rooms are always there, and beside them one
wing, which has two rooms or four. A wing two deep has from one room to twelve, and most
draws of a floor of 6 to 9 rooms are then refused.

## What holds of every draw

A draw that breaks one of these is refused and drawn again, up to 24 times; then a life has the plain shape, and an author
every reason (`src/topology/place-checks.ts`). `bin/kyrie lint` draws each template with a `plain` 200 times: it warns where
one falls to it, and refuses one that falls oftener than twice.

- Every place can be come to, and from every place there is a way home, whatever keys were had on the way. So a fall onto a
  floor wants a way that climbs again to where it was fallen from: `back('rope', down('drop', a, b))`. A `back` of the lower
  floor's own climbs only to that floor's beginning, and is not enough.
- No locked door has its key behind it, by itself or by way of another.
- `past(role, a)`: neither the end of `a`, nor what comes after it, nor any floor below is come to but by that role's place,
  or by a way that is hidden or goes one way.
- `kept(role, a, but)`: a place of that role is in `a`, come to without going further down; and without passing the place of
  the role `but`, where that is said.
- `rooms(least, most, a, but)`: how many places `a` has, those of the role `but` left out. Give bounds most draws meet.
- Each floor can be laid. One of twelve rooms or fewer stands on a grid four rows high, those a way joins beside each other,
  two cells of stretch at the most (`GraphSolver`), and is refused where it cannot. Every floor of the first dungeon's plan
  can be, within the sizes the plan gives. A larger one is laid by its parts, and is never refused.

Refused before anything is drawn, by `bin/kyrie lint` too: a key without its `>` in a template that may stand inside itself,
or a `_key` or `shape` that the template it is drawn in has worked out already. One that goes into itself without end is
refused with its name.

## A large place

[The great house](../authoring/examples/great-house.json) is written so (DR-664, OR-13971): four floors of 40 to 80 rooms, some 235
in all, each floor of quarters, and in each quarter wings, whose own wings are drawn by what the quarter is for.

- **It is laid by its parts** (`src/topology/part-layout.ts`): the innermost first, each part one block, which is then turned and
  set down whole where its ways are shortest and the floor most compact. What the parts are is read from the form: whatever
  stands in an `at`, an arm, a side or a wing. So name with `at` what is to be seen as one quarter.
- **Its rooms are of four sizes,** and a great one takes several cells: 2 by 2, a gallery 2 by 1, a vast one 3 by 2. Where nobody
  says, one to three of a floor are vast, those of most ways among its halls, dens, pools and chapels; some are great; cells,
  stores and caches are closets (`src/topology/place-sizes.ts`). `place('hall', 'vast')` says it. A small floor has its rooms as
  they were, unless one of them is said to be great or vast: that floor is then laid by its parts too.
- **It takes** some 15 ms to draw the whole, and 30 to 60 to lay a floor of 60 rooms. Floors of 80 to 157 rooms were laid too. Of its ways, one in eleven goes past the next room.

## What the first dungeon's plan has otherwise

Two things in [the plan](2026-12-30-first-dungeon-by-floors.md) are to be written another way, or no draw of them will do:

- **The rope goes round the fall, not inside the floor below.** A floor's own `back` climbs to that floor's beginning, and
  whoever fell there is no nearer home. Write `back('rope', down('drop', a, b))`.
- **An arm is not gone on from.** A `hub` is gone on from by its middle. Where the way down leaves from an arm, that room
  is no arm but what comes after. The king's grave, whose crack is under the guard's benches, is
  `path(hub(antechamber, path(king's hall, wing)), guard-room)`; the breach is
  `path(hub(vault, last gallery, hollow), heart, rift)`.

## What it does not do

- A floor is come into at its beginning. Another people's floor broken into in its middle is written from its middle out,
  `hub(middle, …)`, or given a second way in there with `way`.
- Two places have one way between them, and a second is refused.
- A door opened from outside is not checked to be told of before it is come to.
- Deem draws in one stream, so a new row in a table may change what is drawn after it in the same place; it calls nothing
  by another name.
- Places that are never to be laid (a town's quarter) say so: `new PlaceTemplates(tables, templates, { laid: false })`.
