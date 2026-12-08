# The script dialect: a guide, line by line

A scene script (`.scene`) is written for its author to read aloud (OR-8097; the design,
[doc/design/proposal-2026-12-09-script-dialect.md](../design/proposal-2026-12-09-script-dialect.md)). It lowers to
ordinary Kyr, one line to one declaration, and no Kyr is written on a page: a predicate on a page is an error at its
line, and a Kyr fence is an error unless [doc/architecture/scene-fences.json](../architecture/scene-fences.json) names it
with the gap it stands in for. The oubliette (`data/openings/oubliette/opening.scene`) is the reference: every form below
is used there.

## The front matter

```
---
id: oubliette
title: The mill at the ford
description: A life that begins in the dark, in the toll-pit under the mill …
cast: captain (Captain Morrow), wenna (Wenna Hale), miller (Aled Hale)
carries: 3 matches
gear: taken from you and thrown in a heap in the cellar
---
```

| Line | Means |
|---|---|
| `cast: id (Name), …` | who the script names, and the name each is found by (a part of it, `ALED`, finds Aled Hale) |
| `carries: 3 matches` | a count the company keeps, set at the start; a choice spends it (`a match spent either way`) |
| `gear: …` | an opening's: the company's gear taken from it and heaped where the opening's manifest holds it |

## The glossary

```
## Glossary
the pit is dark: unlit(pit)
the pit is lit: not unlit(pit)
Aled is free: freed(you)
Aled is still bound: not freed(you)
your gear lies in the heap: {held_lying}
```

Each line is `<words>: <condition>`, the one place a predicate is written; `you` in it is the company (or whoever acts,
in a choice). A page says its conditions in these words, joined by `and`, `or` and `not`; each is written in place as
its definition. Give a phrase its natural opposite where a page would say `not <phrase>` (the lint warns, `script
words`, and names the opposite). A phrase of facts alone is also an act: `(Aled is free)` makes it so. An opening's slot
(`{held_lying}`) may stand for a condition; the world fills it for each life.

## The cast

```
## Cast
CAPTAIN MORROW: Captain Morrow, a sell-sword captain who rode all night for the toll-silver (in the yard)
    a human warrior of the second level, in leather; he; territorial, keeps the yard; yields; worth 60 experience
    warns: Captain Morrow turns from the wheel, his axe already out.
    comes: Morrow comes at you across the cobbles.
    pleads: Morrow throws down his axe. 'Enough! Enough. Take your mill.'
MORROW'S RIDERS: Morrow's riders, his band of sell-swords (nowhere)
    six human warriors of the first level; they; territorial, keeps the yard; yields; worth 30 experience; beside Morrow
    arrives in the yard when you are in the yard and the bell can ring and Morrow is unbeaten
```

The head: `NAME: Their Name, what they are (in the cellar)`, or `(nowhere)` for one who comes on later. The parts, on the
lines below, `;` and `,` apart:

| Part | Means |
|---|---|
| `a human warrior of the second level` | their people (or kind, `rats`), their calling, their level |
| `two rats`, `six human warriors` | how many there are |
| `in leather` | what they carry |
| `he`, `she`, `they` | their pronouns |
| `peaceable` | never starts a fight |
| `territorial`, `wary`, `tame` | their temper: how they meet the company |
| any other single word (`grim`, `stoic`) | their manner: how they speak and bear themselves |
| `keeps the yard` | their lair |
| `yields` | beaten, never killed: a bout |
| `worth 60 experience` | what besting them teaches |
| `beside Morrow` | they stand with someone from the start |
| `joins:`, `warns:`, `comes:`, `pleads:`, `arrives:` | their lines when they join, warn, come on, plead, arrive |
| `arrives in the cellar when …` | when they come |

## The sets

```
## Places
THE PIT: The oubliette
THE ROAD: The road below the mill
---
## Ways
the wall of the oubliette, up to the grate: a stair from the pit to the cellar, open when the grate is forced
    shut: The grate is shut far above. One bar of it is rusted through.
the ford road down into {town}: a road from the yard to the road, 20 minutes, open when the mill is free of Morrow or you are out of the yard
    shut: Morrow stands between you and the ford gate.
---
## Things
THE ALARM-BELL ROPE: the alarm-bell rope (in the cellar)
    taut: The ford-keepers' bell-rope, rung when a toll-dodger ran.
    cut: The bell-rope hangs cut, a yard above the floor.
    * Cut the bell-rope [taut to cut; when the rats are dealt with; refused: The rats are between you and the rope.]
```

| Line | Means |
|---|---|
| `THE PIT: The oubliette` | a place, the script's own by its words (the pit) |
| `<its words>: a stair from the pit to the cellar` | a way between two places (stair, road, path, door, gate, passage, way, track) |
| `…, 20 minutes` | how long it takes |
| `…, open when <words>` and `shut: …` | open only while that holds, and what is said where it is not |
| `THE ALARM-BELL ROPE: … (in the cellar)` | a thing, named in the front matter (`things: bellrope (the alarm-bell rope)`) |
| `taut: …` | a state of it and how it looks; the first is how it begins |
| `* Cut the bell-rope [taut to cut; when …; refused: …]` | a change of state, made while the condition holds |

## Pages

```
SCENE THE PIT, LIT at pit when the pit is lit
```

A page is named in its own words, in capitals; `at` its place; `when` its condition, which a link to it makes true. A
page of beats alone (`SCENE AS THE DAY GOES ON`) needs no place.

## Lines on a page

| Line | Means |
|---|---|
| `*A bottle-shaped pit of wet stone and old straw.*` | what is there, told while the page holds |
| `[when you have the straw rope] *The straw rope reaches the grate.*` | told only while that holds |
| `[as felt] [when one match is left] *Pitch dark.*` | felt, not seen |
| `MORROW (through the grate). Forty years of ford-pennies!` | said; a manner of hearing (through, overhead, far off, in the dark) makes it a sound |
| `[teaches hanged] *Aled Hale hangs from the rim of his own wheel.*` | seen, and so known |

## Choices

```
* Strike a match [woodcraft against the draught 25; 1 minute; a match spent either way; press long on the last; about: A sulphur match, dry in its oilcloth.]
    success: *The straw takes.* -> the pit, lit
    failure: *The match flares blue, and the draught snuffs it.* -> again
```

| Bracket item | Means |
|---|---|
| `woodcraft against the draught 25` | a check; the difficulty named where its number is first written |
| `brawn against the grate 15, or 10 when Wenna is with you` | a difficulty eased while a condition holds |
| `10 minutes`, `an hour` | the time it takes |
| `once` | offered until done once |
| `a match spent either way` | spends a count the front matter keeps; its row names what is left ("Strike a match, two left") |
| `press long on the last`, `press hold` | how the row is pressed |
| `when <words>` | its condition, in the glossary's words |
| `cost: …`, `about: …` | what the row says of it before it is taken |
| `speaker Wenna` | who answers it |

Lines under a choice are told and done; `success:` and `failure:` are its check's outcomes. An act is said in words, in
parentheses: a glossary phrase (`(the grate is forced)`) or a phrase of [data/rules/scene.mercy](../../data/rules/scene.mercy)
(`(Wenna joins you)`, `(+30 gold)`, `(the draught against 16)`, `(the grate easier by 2)`).

## Where a line leads

| Link | Means |
|---|---|
| `-> the pit, lit` | to that page, its condition made true |
| `-> next` | to the page after this one |
| `-> back` | back to the place and its offers |
| `-> again` | the choice offered again |

A page of choices that leads nowhere is named by the lint (`script flow`).

## Beats

```
* when no matches are left:
    WENNA. Stop. You'll wake the whole barn.
    *Steel rings on flint.* -> the pit, lit
```

A bullet `* when <words>:` is something the page plays itself when it comes to hold: said by whoever speaks in it,
`[teaches <fact>]` what it teaches. One with no words at all is a rule of the world's
(`* when Morrow's side is broken and Morrow is unbeaten:` / `(Morrow is beaten)`).
