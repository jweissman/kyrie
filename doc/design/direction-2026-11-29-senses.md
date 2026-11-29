# The narration's senses (the owner, 29 November)

The owner, after playing the Spectrum:

> It might be interesting to explore sensory tagging of narrative elements too, so that we can vary the senses
> automatically, and disable ones that don't make sense (visual stimuli in darkness, magical silence).

This note is the design. The first proving slice (the barrow's first level in the dark) is built beside it; the syntax
below is a proposal to the language lane, which owns the grammar (Kyr.ohm), and is not built until it agrees.

## 1. Where it stands

Kyr already says how some lines reach the company, but in the wrong slot:

- An observation's aspect (`Observe x at p as <aspect>`) mixes two things. Most aspects say what part a line plays in a
  scene: `fixture` (what the place is), `feature`, `sign` (noticed by a skill), `ambience`, `weather`, `reading`,
  `hearsay`, `revelation`, `event`. Two say how it is perceived: `sound` (90 in the corpus) and `felt` (8).
- In the dark, LocalObservations keeps only `sound` and `felt`, and GlanceLines tells a line heard or felt in the dark
  alone, without "It is pitch dark" over it (OR-2310).
- Everything else carries no sense: a rule's words (`Rule … says`), a thing's state (`State still "…"`), an act's
  result, the deep's generated rooms, the engine's own strings. So the ledge under the fallen stones told its sight in
  the pitch dark: "your light goes out into nothing. Below you is a hall that could hold the whole of Oakhythe" (the
  reference first hour, 29 November, before the torch was lit).
- A place opens on what is seen, every time: the glance leads with the place's first fixture, which is almost always
  sight.

## 2. What a narrative element carries

Each narrative element (an observation, a rule's words, a state's line, a room's scene) carries the sense it reaches
the company by:

| Sense | Reaches by | Lost to |
|---|---|---|
| `sight` | light, or darkvision | the dark (benighted), blindness |
| `sound` | air | magical silence, deafness |
| `smell` | air | (a stopped nose, a condition the rules may add) |
| `touch` | the body: cold, a draught, a floor underfoot, stone under the hand | (paralysis, the rules' say) |
| `taste` | the mouth | — |
| `beyond` | a sense past the five: a ward felt by the arcane, a presence by second sight, a dream | a company without the capability |

It is declared in Kyr where the text is, with a new clause `by <sense>` (distinct from `noticed by <skill>`, which
says who notices, not how):

```kyr
Observe ledge_scene at ledge as fixture by sight when true "A ledge over a hall of pillars. Far down, still water.".
Observe ledge_drip at ledge as ambience by sound when true "Far below, water drips into water.".
Rule ledge_awe heard at ledge when at(party, ledge) once says by sight "The hall below could hold the whole town." { }
Thing doorstone "the humming stone" at stones { State still by sight "Moss will not grow on its face.". }
```

An element with no sense declared takes its aspect's: a seen aspect (`fixture`, `feature`, `sign`, `ambience`,
`weather`, `reading`) reaches by sight; told knowledge (`hearsay`, `revelation`, `event`) by none, as a thing known.
Today's `as sound` and `as felt` stay as shorthands (`as ambience by sound`, `as ambience by touch`), rewritten by a
codemod once the clause exists, never by hand.

A rule's words and an act's result say what happened, so their sense is optional. One is declared only where the words
are of a sense and could be told where that sense is lost (the ledge's awe).

## 3. Variants: one element, several senses

An element may say itself in several senses, in the order its author prefers:

```kyr
Observe passage_scene at passage as fixture when true
  by sight "A passage of upright slabs, cut with spirals, roofed so low you go bent."
  or by touch "Upright slabs either side, close enough to touch. The roof brushes your hair."
  or by smell "The passage smells of cold earth.".
```

The engine tells the first variant whose sense the company has now. With none, the element is not told; a place with
no fixture told in the dark says it is pitch dark, as today.

## 4. The company's senses now

The engine works out which senses the company has where it stands (one place: a `Senses` reading beside PlayerView,
from the rules' own predicates, never the narrator's guesses):

- **sight:** unless benighted (underground, or out at night, with no light carried lit and no darkvision among the
  company: the rules' `benighted`), or every member blinded;
- **sound:** unless within magical silence (the Silence spell's area, a fact of the place) or every member deafened;
- **smell, touch, taste:** always, until the rules give a condition that takes one;
- **beyond:** only with a capability that grants it (second sight, a spell of detection in force).

A sense lost to some of the company but not all is still the company's: someone tells the rest.

## 5. Varying the sense a scene leads with

Where a place's lead line has variants in more than one sense the company has, the engine chooses which leads, keyed by
the place's stable identity and the visit (never one sequential draw), weighted toward sight but not always it: so that
not every place opens on what is seen. A deliberate look tells the sight first, then the rest. The choice is the
narration's alone: it never changes what the place is, what can be done there, or what the company knows.

## 6. What it is not

- Not an Atlas indicator. Facets stay inferred from what Kyr does (AGENTS.md); a sense says how words are told, never
  what an act offers. No row, mark or colour reads a sense.
- Not a rule of what can be done: acts that need sight already say `not benighted(actor)`; a sense tag never makes an act
  possible or not.
- Not more words. A variant replaces another, it does not add one: the axe's measures (words a first hour reads,
  scripts/quality) hold.

## 7. Generated text

Text the writers draw from tables (the deep's rooms, barrow.json's roles) carries its senses in the table, a bronze
source: a role's `scenes` (seen) beside its `dark` (touch, sound or smell, told when the company cannot see). The writer
emits the element with its variants; until the clause exists, as two observations (`as fixture when true`, `as felt
when benighted(party)`).

## 8. The proving slice: the barrow's first level in the dark

Built now, within today's grammar:

1. Each room of the barrow's first level has its dark telling in barrow.json (`dark`), written by the deep's writer as
   `as felt` or `as sound` observations `when benighted(party)`: in the pitch dark the passage-grave is told by the hand,
   the ear and the nose, not by "It is pitch dark" alone.
2. A rule's words of sight on the way down (the ledge's awe, in the reference country and under a town) wait for a
   light: `and not benighted(party)` in their condition, so the hall is beheld when it can be seen.
3. Pinned: on s0, a company walking the barrow's first level with a light and without one is told different senses, and
   nothing seen is told in the dark (test/features/world/the-barrow-in-the-dark.pin.test.ts). A spec over the corpus
   holds that no sight-tagged element (a seen aspect) is told where the company cannot see
   (test/small/sight-in-the-dark.test.ts).

## 9. Next, in order

1. The language lane: the `by <sense>` clause on observations, rule words and states, and `or by` variants (Kyr.ohm,
   module.ts's Observation gains `sense` and `variants`); the codemod for `as sound`/`as felt`.
2. The engine's `Senses` reading (sight, sound, smell, touch, taste, beyond), with silence and deafness from the rules.
3. The lead sense varied by identity (§5), with a pin that a walk of ten places does not open on sight at all of them.
4. The deep's tables given their variants room by room; then the woods (by night: what is heard in the old ride).

Register: OR-3130 (the clause), OR-3131 (the Senses reading), OR-3132 (the lead sense varied), wanted in
doc/features/IV-experience/narration.feature.
