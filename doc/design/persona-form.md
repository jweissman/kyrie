# The persona form: one file for one person

*4 December 2026. The owner: "We might want to go ahead and reduce risk or even spike into a '.persona' script form
for a companion/npc with lots of dialogue and scenes to make it easier to include them", and "push along the scripts
transformation so that we can re-enable authoring". The opening spike of the script lift (OR-7445).*

## Why

A person with much to say was written in several places: a PERSON page among other people's in a `.scene`, their talk
and offers in pages of that file and others, what their scenes assert in a companion `.kyr`, and nothing at all of
who they are as the persona measures it. An author adding a companion had to know all of them. A name that bound to
nothing was not said: of four names planted unbound in leaven's folk.scene (a speaker, a place, a relation in a guard,
a discovery learned), the script lint caught only the speaker.

## The form, by example

Ysmay Dreel, the pilot of the Mild Intention, has the most dialogue in the lifted corpus (26 lines). She is
data/adventures/leaven/ysmay.persona:

```
// Ysmay Dreel, who pilots the Mild Intention across the Pan …
---
person: ysmay
name: Ysmay Dreel
at: deck
role: who pilots the Mild Intention
people: human
pronouns: she
manner: acerbic
peaceable: yes
persona: wit 6, demeanor 2, integrity 5, worldliness 5, acuity 5
---
*A woman in a leather cap sits at the tiller of a sloop that is not going anywhere …*
YSMAY DREEL. Passengers pay. Crew work. Which are you? Quickly. The wind does not wait for the answer.
AGAIN:
YSMAY. Well?
FAREWELL:
YSMAY. Mind the gangway. It has opinions.
---
SCENE ysmay-pan
> [once] Ask Ysmay how she reads the Pan
YSMAY. It rings. Where it rings high it will hold you. …
(learn ring_known)
…
---
SITUATION berth-pay
> [when avertHired(actor) and not berthed(actor)] Pay Ysmay fifteen coin for a berth
…
```

- **Who they are** is front matter, a key a line: `person` (their id), `name`, `at` (a place, or `nowhere`), `role`,
  `people`, `calling`, `pronouns`, `manner`, `peaceable`, `likeness` (a painting's id, data/paintings/likeness.json),
  and `persona`: any of the twenty-six persona words, each graded 1 to 6. The person template draws the rest.
  `module` and `title` are needed only where no script stands beside the file.
- **What they say on meeting** comes next, before any page: their first lines, then `AGAIN:` and `FAREWELL:`.
- **Their pages** follow, each `---` apart, written as in any script. A SCENE or SITUATION that names neither `with`
  nor `at` is with them, so their talk and offers no longer repeat whose they are.

## What it lowers to

Nothing new runs. A `.persona` is read by Scene's own grammar (Scene.ohm's `persona` rule) into the script it stands
for: the front matter becomes their PERSON page, at the line of `person:`, with each key a part of the Person at its
own line. That script is lowered with the module's other scripts by SceneLowering, through Mercy's phrases, to a
`Person`, `Topic`s and `Action`s in Kyr. Every reader of scripts takes it alike: the loader, the lint, the prose and
speech ratchets, `kyrie scene lower`, `lint` and `play`, and the page's bundle.

Leaven's 189 lowered declarations are the same before and after, bar one: her Person. It reads the same parts, one a
line, and gains `Persona wit 6, demeanor 2, integrity 5, worldliness 5, acuity 5.`. That is a new part of a Kyr
Person (Kyr.ohm's PersonPersona), carried by the cast to her creature, kept over the draw: she is acerbic, proud,
solid, wise and incisive. The persona is kept on her record, not in the world's facts, so no digest moves. Kyr holds
a world person's persona as facts only for the company (OR-7421).

What she does in the crossing (`Sail on as Ysmay calls it`, sloop.scene) and her fate at Corsey (fates.scene) stay
with the adventure. They are the voyage's and its epilogue's, ordered with everyone else's, and are not hers to
carry. So do the relations the whole crossing reads (berthed, ysmayYields, ysmayCold) and the discoveries several
people teach (sloop.kyr).

## Binding

Every name the file writes binds to one identity, or is an error at its line and column. The binding is read off the
installation's symbol table (OR-700), built from the parses of the module's files (its manifest's sources, the
persona lowered among them) and of the shared rules. It never reads their text. Unbound or bound twice, each of these
is said where the persona wrote it:

- the place she is at (`at: decks`);
- a persona word (`persona: demeaner 2`): each is a personaword of core.kyr;
- a likeness, against the paintings' ids (a people or calling the cast refuses as the module loads);
- a relation, measure or query in a guard (`[when not avertHird(party)]`);
- a fact learned or anything else an act names (`(learn avert_knwon)`);
- an act.

`bin/kyrie lint` reports these as `script bind` errors (`ysmay.persona:33:13: avertHird binds to nothing …`). The
persona's own reading refuses a key that is no part of a person, and one that is not a part yet (`standing:`), at its
line. The language had read a Person's id as two declarations, an entity and a person, and called every reference
to anyone ambiguous. The table now counts the names one declaration makes as one identity.

## What authoring needs next to reopen

1. **The next people, in order** (OR-7447): leaven's Avert Maugh and Holin Odiot (24 and 19 lines, the same module,
   the path proven); glassfall's Nim Sark, Dame Isaut Pyrrh and Ruel Kettle (18, 17 and 18 lines; Nim's events are
   hers); latethunder's Gert, Evert and Hawin; candlewing's Ennor Tillet, once her movement rules leave their fenced
   block for a form of their own. Then the unlifted adventures' people, as the raiser lifts each adventure to scripts.
   The Lull's Wenna is first: she is named in nineteen files of it and others.
   On 5 December the eight of leaven, glassfall and latethunder moved (avert, holin, nim, pyrrh, ruel, gert, evert
   and hawin .persona), each module's lowered declarations the same bar each Person's parts, one a line, and
   persona words. What a person does with nobody (pulling Nim under the felt), the fight with Holin's sled-hand and
   the call at the third dusk stay with their adventures: a page in a persona with neither `with` nor `at` is theirs.
2. **Binding for every script** (OR-7448, 5 December): PersonaLint's binding runs on every scripted folder, a
   `.scene`'s names bound as a persona's are, with the canon its manifest names (candlewing's region is within
   imbar) among the shared declarations. It found that one name, and nothing else unbound
   (test/small/script-binding).
3. **A standing** (OR-7446): a Person cannot say its standing yet. A `Standing <id>.` part, carried to the creature as
   a life's standing is, would let a persona say `standing: aristocrat`.

## The companion audit

A hireable companion (one whose Joins says how they join, or whom an act makes willing to) is owed three stories, a
paragon quest, a turn in their arc and an exit (OR-7452). Kyr has no form for these yet, so the author's lint reads
them off what the module does, and advises (never errs) on what one lacks: their own topics, an act of theirs that
opens a perk, an act offered only once they travel with the company, their Leaves or an act that parts them
(src/cli/companion-audit.ts). On 5 December it advised on 71 companions: every one lacks a paragon quest, 48 a turn, 29 an exit and 12 a third story.

## The rest of the script lift

- **Page endings** (OR-7449, from direction-2026-12-03-scene-flow.md): every page says where play goes, `-> page`,
  `-> next`, `-> back` or `-> roll [Table]`, each an ordinary Kyr transition, each link bound by the same table.
- **Typed phrases** (OR-7450): a phrase's holes typed by what they bind to, so that two phrases never read the same
  words (test/small/phrase-collisions holds thirty such sites) and the binding error names the phrase's hole.
- Then the language plan's `once` / `done`, `with`, price and consumption.

## The admission rule

A language change is admitted only if it does two of six (DIRECTION.md). This one does these two:

- **It strengthens semantic tracing.** Every name a persona writes is bound to its declaration's identity through
  the symbol table, with the persona's own line and column. A Person's references are no longer ambiguous with
  themselves.
- **It improves a current situation of the product.** Authoring is paused until the new forms land. A person with
  much to say is now one file, and a name that binds to nothing is said where it is written, not found by a cold
  player.

It does not end inference from text (the cast still finds a role by its words), and it removes little repeated
machinery beyond each page's `with`.
