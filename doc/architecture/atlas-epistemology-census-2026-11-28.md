# The Atlas provenance and epistemology census (28 November 2026)

The owner's commission of 28 November: for a representative first-act play sequence, trace every coloured action
row and folded-lens indicator to its claim and aspect, its witness, the fact or act in the world, the character's
knowledge of it, the source of that knowledge, and the words the interface is entitled to. Engine truth is kept apart
from character knowledge, each signal is classed, and the census marks the exact point where a claim stops being
justified. The acceptance question: **can the engine explain, for every coloured opportunity the player sees, why this
particular character is justified in seeing it?**

**Answer: yes, on this sequence, once three claims are mended.** Before the mends, three claims were unjustified. All
three were blue questions: one named a place by a name only its answer gives (OR-2030), one asked after its own answer
(OR-2031), and one named a thing the character had never met (OR-2032). After the mends, all 78 claims the sequence
draws carry a ground, and the strict mode passes over every step (test/atlas-epistemology). One gap remained, and it
was not an unjustified claim but an absent one: the aim the player follows had grounds for gold from step 5 onward,
and no row was gold until step 22 (OR-2036). Mended on matrix-1128: every step at a place from step 5 has a gold row
on to the stair (the sequence's gold column; held by test/atlas-epistemology).

## The proving ground

- **The life:** s0, "A new life, at once" (`set-out` rolled, the page's own EngineHost). The life is Oswy, on the
  brothers' errand (data/origins/order), at the shrine of Lugh in Oakhythe, the reference game's first town.
- **The sequence:** 23 moves a careful player makes, listed in the first table below and kept in
  `AtlasCensus.steps` (scripts/atlas-census.ts). It runs through the priestess and the letter, the landing,
  Finnan's house (the woodwright and Thea, the soldier, hired), and the store, then up the old ride to the fallen
  stones and down to the stair.
- **The world map:** unearned at every step (`Screen.surfaces` never holds `the_map`; checked by the spec). The
  compact opening reaches the stair through the scene's ways alone. The map's unlock stays with the surface
  progression (Earned).
- **The folded-lens indicator:** at every step the rail holds no lens (`rail.lenses: []`, act I, no perk lens on the
  rolled life), so the diamond is dim throughout. The census has no folded-lens claim to trace on this sequence. The
  diamond's grounds are proved on the kernel instead: a keen eye's look lens holding a tablet to read
  (test/small/atlas-grounds, `Rail.why`).

## How a claim is traced

Each claim is one aspect of one indicator the page draws: a row of the one menu (at the place or in a talk) or a
likeness. Each is traced through six columns:

1. **The displayed claim and Atlas aspect:** the row's words, and the aspect with the tone it is drawn in (blue
   knowledge, green payoff, gold undertaking, violet wonder; exploration and companionship are icons).
2. **Its authoritative witness:** the Attest witness id the row's mark folds (Fold.mark).
3. **The world fact or act:** the command the row does.
4. **The character's knowledge:** the known fact the ground rests on (an id in the company's knowledge), or who it
   came from.
5. **The source:** perception, testimony, reading, memory, inference or background (`Ground.source`).
6. **The entitled words:** `Ground.said`. This is the most the interface may say of the claim.

The signal class is `Ground.signal`:

- **immediate:** before the company now.
- **latent:** held, and waiting on a step.
- **distant:** perceived off along a way.
- **inferred:** worked out from what the company holds.
- **uncertain:** possible, and no more.

The grounds are computed by the engine, never written by hand. They come from the reasons the glance gives an act
(`Promoted.whys`) and the marks it bears, read against the projection: Knowing, PlayerView, CompanySenses and the aims
held (src/presentation/ground-rules.ts). How each reason grounds:

- **A way not yet taken:** perception (the way is seen), with memory (not been).
- **A way on to somewhere known and unseen:** memory (LeadsOn, by the known ways).
- **An aim held, or a lead saying whom to ask:** memory.
- **Gold:** the aim followed, else the company's own errand, as the opening's charge leads it: memory.
- **A danger:** perception for a fight seen or a sound heard (heard is distant); testimony for a warning.
- **A topic's knowledge:**
  - put on a fact the company holds: the fact's own source, inferred;
  - put to one who told it what the matter is: testimony;
  - an answer to one who asked: testimony, immediate;
  - put for an aim that names them: inference;
  - a question anyone may put, a hook offered only for the company's not knowing what it tells among them: uncertain
    ("may tell you something");
  - a question whose words name what nothing the company has met names: **unjustified** (GroundWords, census and
    strict modes).
- **A payment:** inference, where an aim the company holds is an errand for them. Otherwise uncertain ("may have
  something for you"): Owed reads what the world would pay, which the company cannot foresee (the wagoner's thanks
  included).
- **Someone who might join:**
  - they said so: testimony;
  - a known fact names them: its source, latent;
  - present: uncertain;
  - perceived a place off: the declared reach, uncertain (OR-2037).

Production draws only grounded aspects. The census mode keeps each unjustified claim with its reason
(`Glance.unjustified`). The strict mode fails the glance. The census and strict modes also read each blue question's
words against everything the company has met (GroundWords, OR-2039): a word that nothing it met names is more specific
than its grounds.

## Headline

| | count |
|---|---|
| claims traced after the mends (rows 36, likenesses 42) | 78 |
| justified | 78 |
| unjustified before the mends (each mended at its own level) | 3 |
| by signal: inferred, latent, immediate, uncertain, distant | 44, 17, 14, 3, 0 |
| by source: testimony, reading, perception, background, inference, memory | 21, 15, 13, 12, 10, 7 |
| by aspect: knowledge, companionship, exploration, payoff, undertaking, wonder | 42, 17, 10, 5, 3, 1 |
| folded-lens (diamond) claims | 0: the diamond is dim at all 24 frames |

**Re-read over batch4 (28 November, afternoon).** Finnan's question on the old woods is now asked as "Ask what the old folk say of the old dead under the beeches"; the sequence's tenth step follows it. Over the same 23 steps the census traces 86 claims, every one grounded. The table below is the first reading's. **Re-read on matrix-1128 (28 November, evening),** with the gold mended (OR-2036): 88 claims, every one grounded, the gold among them from step 5 on; the sequence and the census at the foot of this page are this reading's, the headline and the mends above the first's.

## Where claims became unjustified, and the mends

| step | row (claim, aspect) | witness | what the engine knew | what the company knew, and how | the point it became unjustified | mend |
|---|---|---|---|---|---|---|
| 11 to 12 | "Ask about the king-barrow" in Finnan's talk (knowledge, blue) | `region__s1_ud_rumour` | the topic tells `region__s1_ud_named` and `_found`; the deep place is a barrow purpose whose hook is "the king-barrow" (data/generation/deep/barrow.json `hook.topic`) | Finnan had told it the matter (toldMatter, testimony). Samwise had told it the way into the woods (`region__s1_wood_door`, heard). The letter called the place "the old dead under the beeches" (reading). | its words: "king-barrow" names what only Finnan's answer tells ("The king-barrow at the old dead under the beeches?"). src/world/deep/deep-sites.ts `hooks`, `Ask {keeper} about ${purpose.hook.topic}` | asked by the name the company heard: "Ask about the old dead under the beeches"; and Levan's "what is buried in" likewise (OR-2030, closed) |
| 7, 14 | "Talk to Thea" and in it "Ask about the road toll" (knowledge, blue) | `region__e1_echo` | the topic tells `region__e1_named`, a road station two hexes off, of which Thea is the teller (RegionWorks.tellers) | nothing: not the toll, not the station, not her road; the question's condition was only `not knows(actor, e1_named)`, so it was offered for not knowing | its words: "toll" names what nothing the company met names (data/generation/works/roadstation.kyrt `--- echo toll`), on a hook with no ground of its own | asked only once she has said what brings her (`toldMatter`, asserted by her "would you come along"), in words that presuppose nothing: "Ask Thea what is on the road" (OR-2031, closed) |
| 16 | "Ask about the old forts" after Thea joined (knowledge, blue) | `region__s1_traveller_knows` | the topic tells `region__w7_named`, a site where she stood watch | she is a soldier (the inn's word, `arrival__hire`, background; her role in the scene, perception) and has told her story (testimony); nothing of forts | its words: "forts" (data/generation/scenes/fellows.json, the soldier's `knows.label`) | "Ask Thea about soldiering", the answer unchanged (OR-2032, closed). The other callings' questions: OR-2034, OR-2035 |

## Notes on claims that hold, and on what each needs to hold

- **"To Finnan's house" (step 6, the companion icon).** The engine reads Perception.reach, a possible companion one
  place off for anyone, and the way's reason `companion` (Affordances). It does not read a percept. The company's
  ground is the inn's word, known before it set out: the arrival module's `Initially Assert knows(party, hire)`
  (src/world/region-recruits.ts), "At the inn at Oakhythe, Thea, a soldier, is looking for work". This is background
  and latent. The fact carries no source of its own: CompanyKnowledge finds no learnedFrom, toldBy or witnessed for
  it. It becomes unjustified for any company that has no such fact (one of two or more). There it holds only as
  "perhaps someone that way who might go with you", uncertain (the owner's 17 November ruling kept, its percept left
  to OR-2037).
- **"Talk to Samwise" (step 0, green).** The engine's payoff is Owed: the letter's topic gives the shrine's rope
  (origin.kyr `Give shrine_rope`). By Owed's own rule this is what the world would do, "never a guess from its words",
  and it is engine truth. The company's ground is the errand it holds, whose words name her ("Their letter is for
  Samwise, who will show you the way"). That is inference, inferred. The letter itself asks for a bed (reading). The
  entitled words are "an errand for Samwise". The rope is not entitled: no client may say what is given.
- **Finnan's three answers (step 8, blue).** Each answer is grounded "Finnan asked you" (`asks(innkeeper, party)`):
  testimony, immediate. The lie with its check included.
- **"Ask about the old woods" (step 9).** Grounded on `region__s1_wood_seen`, seen for yourself, from the landing.
- **"Ask what the old folk say of the old dead under the beeches".** Grounded on `region__s1_ud_named`, "from the
  brothers' letter" (reading).
- **The "what the matter is" questions.** These teach nothing here and are drawn plain. A question anyone may put
  that does teach is blue on an uncertain ground, "may tell you something": proved on the kernel, none on this
  sequence.
- **Lambert on the ledge at the stair (step 23).** He is present, and the company can ask him whether he would come
  down: "Lambert might go with you", uncertain. "Down to the stair" at the stones (step 22) carries the same reach
  along the way: perhaps.
- **The humming stone (step 22, violet).** Perception, immediate.
- **Gold (steps 22 and 23).** The aim followed (memory). The way down, the torch at the stair, and the next page
  holding the barrow's mouth.
- **The absent gold (steps 5 to 21), mended.** The aim was followed at step 5 and its way told at steps 2, 9 and 12,
  yet the first reading drew no way gold before the stones. Over batch4 the gold was drawn from the landing on, but
  not at the shrine (the field path up from the town's heart was no part of the way the stones were told by) and, on
  the old ride, round by the burners' clearing. Both mended (OR-2036): the walk now keeps each step's gold rows, and
  every step at a place from step 5 has one, on to the stair.

## The diamond and its explanation

The diamond's colours are the folded lenses' aspects (Surfaces.rail). Each colour now comes with the ground of the
first row that bears it among those lenses: `Rail.why`, its aspect, entitled words, source and signal. A
near-diamond explanation reads that and nothing else, so its words cannot drift from the world. The page does not draw
it yet (OR-2038). On this sequence it would never show: a life starts with nothing behind the diamond, and the rolled
life earns no lens in act I. Its contact sheets at 1280 and 390 need a full worktree.

## Running it

- `bun scripts/atlas-census.ts` regenerates the tables below (the census mode). `--strict` fails on the first
  unjustified glance. `--more <step>...` plays further.
- `bin/kyrie play --world s0 --strict-atlas …` plays any life in the strict mode.
- `Grounds.mode = 'strict'` in a spec: test/atlas-epistemology (this sequence, about 13 s, off the push lane) and
  test/small/atlas-grounds (the rules, on the kernel).

## The sequence

| # | done | at | gold |
|---|---|---|---|
| 0 | set out | the shrine of Lugh | **none** |
| 1 | Talk to Samwise | the shrine of Lugh | (a talk) |
| 2 | Give the brothers' letter | the shrine of Lugh | (a talk) |
| 3 | Ask what the matter is in Oakhythe | the shrine of Lugh | (a talk) |
| 4 | Take your leave | the shrine of Lugh | **none** |
| 5 | The brothers want the old writing | the shrine of Lugh | To the landing at Oakhythe |
| 6 | To the landing at Oakhythe | the landing at Oakhythe | Into the old woods above Oakhythe |
| 7 | To Finnan's house | Finnan's house | To the landing at Oakhythe |
| 8 | Talk to Finnan | Finnan's house | (a talk) |
| 9 | Say you are going up to the old stones | Finnan's house | (a talk) |
| 10 | Ask what the old folk say of the old dead under the beeches | Finnan's house | (a talk) |
| 11 | Ask what the matter is in Oakhythe | Finnan's house | (a talk) |
| 12 | Ask about the old woods | Finnan's house | (a talk) |
| 13 | Take your leave | Finnan's house | To the landing at Oakhythe |
| 14 | Talk to Thea | Finnan's house | (a talk) |
| 15 | Ask whether she would come along | Finnan's house | (a talk) |
| 16 | Ask Thea to join the company | Finnan's house | (a talk) |
| 17 | Take your leave | Finnan's house | To the landing at Oakhythe |
| 18 | To the landing at Oakhythe | the landing at Oakhythe | Into the old woods above Oakhythe |
| 19 | To Levan's store | Levan's store | To the landing at Oakhythe |
| 20 | To the edge of the old woods | the edge of the old woods | To the old ride |
| 21 | To the old ride | the old ride | To the fallen stones under the beeches |
| 22 | To the fallen stones under the beeches | the fallen stones under the beeches | Down to the stair under the fallen stones |
| 23 | Down to the stair under the fallen stones | the stair under the fallen stones | Oswy: light a torch; Something else… |

## The census, every claim drawn (generated by `bun scripts/atlas-census.ts`)

| # | row (claim) | aspect (drawn) | witness | act in the world | known fact, or from | entitled words | source | signal |
|---|---|---|---|---|---|---|---|---|
| 0 | Talk to Samwise | exploration (green) | `region__s1_priest#talk` | `talk_to(region__s1_priest)` |  | an aim you hold: The brothers want the old writing at the stair under the fallen stones read and set down: who made the place, or how its makers ended. Their letter is for Samwise, who will show you the way. | memory | latent |
| 0 | Talk to Samwise | payoff (green) | `region__s1_priest#talk` | `talk_to(region__s1_priest)` |  | an errand for Samwise: The brothers want the old writing at the stair under the fallen stones read and set down: who made the place, or how its makers ended. Their letter is for Samwise, who will show you the way. | inference | inferred |
| 0 | Talk to Samwise | knowledge (green) | `region__s1_priest#talk` | `talk_to(region__s1_priest)` |  | an aim you hold: The brothers want the old writing at the stair under the fallen stones read and set down: who made the place, or how its makers ended. Their letter is for Samwise, who will show you the way. | inference | inferred |
| 0 | (likeness) region__s1_priest | exploration | `subject:region__s1_priest` | `region__s1_priest` |  | an aim you hold: The brothers want the old writing at the stair under the fallen stones read and set down: who made the place, or how its makers ended. Their letter is for Samwise, who will show you the way. | memory | latent |
| 0 | (likeness) region__s1_priest | payoff | `subject:region__s1_priest` | `region__s1_priest` |  | an errand for Samwise: The brothers want the old writing at the stair under the fallen stones read and set down: who made the place, or how its makers ended. Their letter is for Samwise, who will show you the way. | inference | inferred |
| 0 | (likeness) region__s1_priest | knowledge | `subject:region__s1_priest` | `region__s1_priest` |  | an aim you hold: The brothers want the old writing at the stair under the fallen stones read and set down: who made the place, or how its makers ended. Their letter is for Samwise, who will show you the way. | inference | inferred |
| 1 | Give the brothers' letter | exploration (green) | `origin__give_letter` | `origin__give_letter` |  | an aim you hold: The brothers want the old writing at the stair under the fallen stones read and set down: who made the place, or how its makers ended. Their letter is for Samwise, who will show you the way. | memory | latent |
| 1 | Give the brothers' letter | payoff (green) | `origin__give_letter` | `origin__give_letter` |  | an errand for Samwise: The brothers want the old writing at the stair under the fallen stones read and set down: who made the place, or how its makers ended. Their letter is for Samwise, who will show you the way. | inference | inferred |
| 1 | Give the brothers' letter | knowledge (green) | `origin__give_letter` | `origin__give_letter` |  | an aim you hold: The brothers want the old writing at the stair under the fallen stones read and set down: who made the place, or how its makers ended. Their letter is for Samwise, who will show you the way. | inference | inferred |
| 1 | Give the brothers' letter | knowledge (green) | `origin__give_letter` | `origin__give_letter` |  | an aim you hold: The brothers want the old writing at the stair under the fallen stones read and set down: who made the place, or how its makers ended. Their letter is for Samwise, who will show you the way. | inference | inferred |
| 1 | Give the brothers' letter | payoff (green) | `origin__give_letter` | `origin__give_letter` |  | an errand for Samwise: The brothers want the old writing at the stair under the fallen stones read and set down: who made the place, or how its makers ended. Their letter is for Samwise, who will show you the way. | inference | inferred |
| 1 | (likeness) region__s1_priest | exploration | `subject:region__s1_priest` | `region__s1_priest` |  | an aim you hold: The brothers want the old writing at the stair under the fallen stones read and set down: who made the place, or how its makers ended. Their letter is for Samwise, who will show you the way. | memory | latent |
| 1 | (likeness) region__s1_priest | payoff | `subject:region__s1_priest` | `region__s1_priest` |  | an errand for Samwise: The brothers want the old writing at the stair under the fallen stones read and set down: who made the place, or how its makers ended. Their letter is for Samwise, who will show you the way. | inference | inferred |
| 1 | (likeness) region__s1_priest | knowledge | `subject:region__s1_priest` | `region__s1_priest` |  | an aim you hold: The brothers want the old writing at the stair under the fallen stones read and set down: who made the place, or how its makers ended. Their letter is for Samwise, who will show you the way. | inference | inferred |
| 5 | To the landing at Oakhythe | undertaking (gold) | `exit:region__s1_green` | `go(region__s1_shrine_door,region__s1_green)` |  | your aim: The brothers want the old writing at the stair under the fallen stones read and set down. Find what is written there of who made the place, or how its makers ended. | memory | immediate |
| 5 | To the landing at Oakhythe | exploration (gold) | `exit:region__s1_green` | `go(region__s1_shrine_door,region__s1_green)` |  | a way you see and have not taken | perception | immediate |
| 6 | Into the old woods above Oakhythe | undertaking (gold) | `exit:region__s1_wood_edge` | `go(region__s1_wood_path,region__s1_wood_edge)` |  | your aim: The brothers want the old writing at the stair under the fallen stones read and set down. Find what is written there of who made the place, or how its makers ended. | memory | immediate |
| 6 | Into the old woods above Oakhythe | exploration (gold) | `exit:region__s1_wood_edge` | `go(region__s1_wood_path,region__s1_wood_edge)` |  | a way you see and have not taken | perception | immediate |
| 6 | To Finnan's house | exploration | `exit:region__s1_taproom` | `go(region__s1_inn_door,region__s1_taproom)` |  | a way you see and have not taken | perception | immediate |
| 6 | To Finnan's house | companionship | `exit:region__s1_taproom` | `go(region__s1_inn_door,region__s1_taproom)` | `arrival__hire` | At the inn at Oakhythe, Thea, a soldier, is looking for work, and would come with you for a few coins and their keep; the inns of Acornwood's other towns have others. | background | latent |
| 7 | To the landing at Oakhythe | undertaking (gold) | `exit:region__s1_green` | `go(region__s1_inn_door,region__s1_green)` |  | your aim: The brothers want the old writing at the stair under the fallen stones read and set down. Find what is written there of who made the place, or how its makers ended. | memory | immediate |
| 7 | Talk to Thea | companionship | `region__s1_traveller#talk` | `talk_to(region__s1_traveller)` | `arrival__hire` | At the inn at Oakhythe, Thea, a soldier, is looking for work, and would come with you for a few coins and their keep; the inns of Acornwood's other towns have others. | background | latent |
| 7 | Talk to Finnan | knowledge (blue) | `region__s1_innkeeper#talk` | `talk_to(region__s1_innkeeper)` | `region__s1_ud_named` | from the brothers' letter | reading | inferred |
| 7 | (likeness) region__s1_traveller | companionship | `subject:region__s1_traveller` | `region__s1_traveller` | `arrival__hire` | At the inn at Oakhythe, Thea, a soldier, is looking for work, and would come with you for a few coins and their keep; the inns of Acornwood's other towns have others. | background | latent |
| 7 | (likeness) region__s1_innkeeper | knowledge | `subject:region__s1_innkeeper` | `region__s1_innkeeper` | `region__s1_ud_named` | from the brothers' letter | reading | inferred |
| 8 | Say you have come for what grows there | knowledge (blue) | `region__s1_wood_why_herbs` | `region__s1_wood_why_herbs` | Finnan | Finnan asked you | testimony | immediate |
| 8 | Say you have come for what grows there | knowledge (blue) | `region__s1_wood_why_herbs` | `region__s1_wood_why_herbs` | Finnan | Finnan asked you | testimony | immediate |
| 8 | Say you are only passing through · an even chance · one try | knowledge (blue) | `region__s1_wood_why_lie` | `region__s1_wood_why_lie` | Finnan | Finnan asked you | testimony | immediate |
| 8 | (likeness) region__s1_innkeeper | knowledge | `subject:region__s1_innkeeper` | `region__s1_innkeeper` | Finnan | Finnan asked you | testimony | immediate |
| 8 | (likeness) region__s1_traveller | companionship | `subject:region__s1_traveller` | `region__s1_traveller` | `arrival__hire` | At the inn at Oakhythe, Thea, a soldier, is looking for work, and would come with you for a few coins and their keep; the inns of Acornwood's other towns have others. | background | latent |
| 9 | Ask what the old folk say of the old dead under the beeches | knowledge (blue) | `region__s1_ud_saying` | `region__s1_ud_saying` | `region__s1_ud_named` | from the brothers' letter | reading | inferred |
| 9 | Ask what the old folk say of the old dead under the beeches | knowledge (blue) | `region__s1_ud_saying` | `region__s1_ud_saying` | `region__s1_ud_named` | from the brothers' letter | reading | inferred |
| 9 | (likeness) region__s1_innkeeper | knowledge | `subject:region__s1_innkeeper` | `region__s1_innkeeper` | `region__s1_ud_named` | from the brothers' letter | reading | inferred |
| 9 | (likeness) region__s1_traveller | companionship | `subject:region__s1_traveller` | `region__s1_traveller` | `arrival__hire` | At the inn at Oakhythe, Thea, a soldier, is looking for work, and would come with you for a few coins and their keep; the inns of Acornwood's other towns have others. | background | latent |
| 10 | (likeness) region__s1_traveller | companionship | `subject:region__s1_traveller` | `region__s1_traveller` | `arrival__hire` | At the inn at Oakhythe, Thea, a soldier, is looking for work, and would come with you for a few coins and their keep; the inns of Acornwood's other towns have others. | background | latent |
| 11 | Ask about the old dead under the beeches | knowledge (blue) | `region__s1_ud_rumour` | `region__s1_ud_rumour` | `region__s1_wood_door` | Samwise told you | testimony | inferred |
| 11 | Ask about the old dead under the beeches | knowledge (blue) | `region__s1_ud_rumour` | `region__s1_ud_rumour` | `region__s1_wood_door` | Samwise told you | testimony | inferred |
| 11 | (likeness) region__s1_innkeeper | knowledge | `subject:region__s1_innkeeper` | `region__s1_innkeeper` | `region__s1_wood_door` | Samwise told you | testimony | inferred |
| 11 | (likeness) region__s1_traveller | companionship | `subject:region__s1_traveller` | `region__s1_traveller` | `arrival__hire` | At the inn at Oakhythe, Thea, a soldier, is looking for work, and would come with you for a few coins and their keep; the inns of Acornwood's other towns have others. | background | latent |
| 12 | Ask about the old dead under the beeches | knowledge (blue) | `region__s1_ud_rumour` | `region__s1_ud_rumour` | `region__s1_wood_door` | Samwise told you | testimony | inferred |
| 12 | Ask about the old dead under the beeches | knowledge (blue) | `region__s1_ud_rumour` | `region__s1_ud_rumour` | `region__s1_wood_door` | Samwise told you | testimony | inferred |
| 12 | (likeness) region__s1_innkeeper | knowledge | `subject:region__s1_innkeeper` | `region__s1_innkeeper` | `region__s1_wood_door` | Samwise told you | testimony | inferred |
| 12 | (likeness) region__s1_traveller | companionship | `subject:region__s1_traveller` | `region__s1_traveller` | `arrival__hire` | At the inn at Oakhythe, Thea, a soldier, is looking for work, and would come with you for a few coins and their keep; the inns of Acornwood's other towns have others. | background | latent |
| 13 | To the landing at Oakhythe | undertaking (gold) | `exit:region__s1_green` | `go(region__s1_inn_door,region__s1_green)` |  | your aim: The brothers want the old writing at the stair under the fallen stones read and set down. Find what is written there of who made the place, or how its makers ended. | memory | immediate |
| 13 | Talk to Thea | companionship | `region__s1_traveller#talk` | `talk_to(region__s1_traveller)` | `arrival__hire` | At the inn at Oakhythe, Thea, a soldier, is looking for work, and would come with you for a few coins and their keep; the inns of Acornwood's other towns have others. | background | latent |
| 13 | (likeness) region__s1_traveller | companionship | `subject:region__s1_traveller` | `region__s1_traveller` | `arrival__hire` | At the inn at Oakhythe, Thea, a soldier, is looking for work, and would come with you for a few coins and their keep; the inns of Acornwood's other towns have others. | background | latent |
| 13 | (likeness) region__s1_innkeeper | exploration | `subject:region__s1_innkeeper` | `region__s1_innkeeper` |  | something to be done here | perception | immediate |
| 13 | (likeness) region__s1_innkeeper | knowledge | `subject:region__s1_innkeeper` | `region__s1_innkeeper` | `region__s1_wood_door` | Samwise told you | testimony | inferred |
| 14 | Ask whether she would come along | companionship | `region__s1_traveller_brings` | `region__s1_traveller_brings` | `arrival__hire` | At the inn at Oakhythe, Thea, a soldier, is looking for work, and would come with you for a few coins and their keep; the inns of Acornwood's other towns have others. | background | latent |
| 14 | (likeness) region__s1_traveller | companionship | `subject:region__s1_traveller` | `region__s1_traveller` | `arrival__hire` | At the inn at Oakhythe, Thea, a soldier, is looking for work, and would come with you for a few coins and their keep; the inns of Acornwood's other towns have others. | background | latent |
| 14 | (likeness) region__s1_innkeeper | exploration | `subject:region__s1_innkeeper` | `region__s1_innkeeper` |  | something to be done here | perception | immediate |
| 14 | (likeness) region__s1_innkeeper | knowledge | `subject:region__s1_innkeeper` | `region__s1_innkeeper` | `region__s1_wood_door` | Samwise told you | testimony | inferred |
| 15 | Ask Thea to join the company | companionship | `recruit(region__s1_traveller)` | `recruit(region__s1_traveller)` | Thea | Thea said they would come | testimony | immediate |
| 15 | Ask what is on the road | knowledge (blue) | `region__e1_echo` | `region__e1_echo` | Thea | Thea told you what the matter is | testimony | inferred |
| 15 | Ask what is on the road | knowledge (blue) | `region__e1_echo` | `region__e1_echo` | Thea | Thea told you what the matter is | testimony | inferred |
| 15 | (likeness) region__s1_traveller | companionship | `subject:region__s1_traveller` | `region__s1_traveller` | Thea | Thea said they would come | testimony | immediate |
| 15 | (likeness) region__s1_traveller | knowledge | `subject:region__s1_traveller` | `region__s1_traveller` | Thea | Thea told you what the matter is | testimony | inferred |
| 15 | (likeness) region__s1_innkeeper | exploration | `subject:region__s1_innkeeper` | `region__s1_innkeeper` |  | something to be done here | perception | immediate |
| 15 | (likeness) region__s1_innkeeper | knowledge | `subject:region__s1_innkeeper` | `region__s1_innkeeper` | `region__s1_wood_door` | Samwise told you | testimony | inferred |
| 16 | Ask what is on the road | knowledge (blue) | `region__e1_echo` | `region__e1_echo` | Thea | Thea told you what the matter is | testimony | inferred |
| 16 | Ask about soldiering | knowledge (blue) | `region__s1_traveller_knows` | `region__s1_traveller_knows` | Thea | Thea told you what the matter is | testimony | inferred |
| 16 | (likeness) region__s1_innkeeper | exploration | `subject:region__s1_innkeeper` | `region__s1_innkeeper` |  | something to be done here | perception | immediate |
| 16 | (likeness) region__s1_innkeeper | knowledge | `subject:region__s1_innkeeper` | `region__s1_innkeeper` | `region__s1_wood_door` | Samwise told you | testimony | inferred |
| 16 | (likeness) region__s1_traveller | knowledge | `subject:region__s1_traveller` | `region__s1_traveller` | Thea | Thea told you what the matter is | testimony | inferred |
| 17 | To the landing at Oakhythe | undertaking (gold) | `exit:region__s1_green` | `go(region__s1_inn_door,region__s1_green)` |  | your aim: The brothers want the old writing at the stair under the fallen stones read and set down. Find what is written there of who made the place, or how its makers ended. | memory | immediate |
| 17 | (likeness) region__s1_innkeeper | exploration | `subject:region__s1_innkeeper` | `region__s1_innkeeper` |  | something to be done here | perception | immediate |
| 17 | (likeness) region__s1_innkeeper | knowledge | `subject:region__s1_innkeeper` | `region__s1_innkeeper` | `region__s1_wood_door` | Samwise told you | testimony | inferred |
| 17 | (likeness) region__s1_traveller | knowledge | `subject:region__s1_traveller` | `region__s1_traveller` | Thea | Thea told you what the matter is | testimony | inferred |
| 18 | Into the old woods above Oakhythe | undertaking (gold) | `exit:region__s1_wood_edge` | `go(region__s1_wood_path,region__s1_wood_edge)` |  | your aim: The brothers want the old writing at the stair under the fallen stones read and set down. Find what is written there of who made the place, or how its makers ended. | memory | immediate |
| 18 | Into the old woods above Oakhythe | exploration (gold) | `exit:region__s1_wood_edge` | `go(region__s1_wood_path,region__s1_wood_edge)` |  | a way you see and have not taken | perception | immediate |
| 18 | (likeness) region__s1_traveller | knowledge | `subject:region__s1_traveller` | `region__s1_traveller` | Thea | Thea told you what the matter is | testimony | inferred |
| 19 | To the landing at Oakhythe | undertaking (gold) | `exit:region__s1_green` | `go(region__s1_shop_door,region__s1_green)` |  | your aim: The brothers want the old writing at the stair under the fallen stones read and set down. Find what is written there of who made the place, or how its makers ended. | memory | immediate |
| 19 | (likeness) region__s1_traveller | knowledge | `subject:region__s1_traveller` | `region__s1_traveller` | Thea | Thea told you what the matter is | testimony | inferred |
| 20 | To the old ride | undertaking (gold) | `exit:region__s1_wood_ride` | `go(region__s1_wood_into,region__s1_wood_ride)` |  | your aim: The brothers want the old writing at the stair under the fallen stones read and set down. Find what is written there of who made the place, or how its makers ended. | memory | immediate |
| 20 | To the old ride | exploration (gold) | `exit:region__s1_wood_ride` | `go(region__s1_wood_into,region__s1_wood_ride)` |  | further in, not yet gone | perception | immediate |
| 20 | (likeness) region__s1_traveller | knowledge | `subject:region__s1_traveller` | `region__s1_traveller` | Thea | Thea told you what the matter is | testimony | inferred |
| 21 | To the fallen stones under the beeches | undertaking (gold) | `exit:region__s1_wood_stones` | `go(region__s1_wood_slope,region__s1_wood_stones)` |  | your aim: The brothers want the old writing at the stair under the fallen stones read and set down. Find what is written there of who made the place, or how its makers ended. | memory | immediate |
| 21 | To the fallen stones under the beeches | exploration (gold) | `exit:region__s1_wood_stones` | `go(region__s1_wood_slope,region__s1_wood_stones)` |  | further in, not yet gone | perception | immediate |
| 21 | (likeness) region__s1_traveller | knowledge | `subject:region__s1_traveller` | `region__s1_traveller` | Thea | Thea told you what the matter is | testimony | inferred |
| 22 | Down to the stair under the fallen stones | undertaking (gold) | `exit:region__s1_ud` | `go(region__s1_wood_down,region__s1_ud)` |  | your aim: The brothers want the old writing at the stair under the fallen stones read and set down. Find what is written there of who made the place, or how its makers ended. | memory | immediate |
| 22 | Down to the stair under the fallen stones | companionship (gold) | `exit:region__s1_ud` | `go(region__s1_wood_down,region__s1_ud)` |  | perhaps someone that way who might go with you | perception | uncertain |
| 22 | (likeness) region__s1_wood_doorstone | wonder | `subject:region__s1_wood_doorstone` | `region__s1_wood_doorstone` |  | something uncanny before you | perception | immediate |
| 22 | (likeness) region__s1_traveller | knowledge | `subject:region__s1_traveller` | `region__s1_traveller` | Thea | Thea told you what the matter is | testimony | inferred |
| 23 | Oswy: light a torch | undertaking (gold) | `light:region__party_1__torch` | `light_item(region__party_1__torch)` |  | your aim: The brothers want the old writing at the stair under the fallen stones read and set down. Find what is written there of who made the place, or how its makers ended. | memory | immediate |
| 23 | Talk to Lambert | companionship | `region__s1_ud_waiting#talk` | `talk_to(region__s1_ud_waiting)` |  | Lambert might go with you | perception | uncertain |
| 23 | Something else… | undertaking (gold) | `exit:region__s1_ud_barrow_mouth` | `focus:page:1` |  | your aim: The brothers want the old writing at the stair under the fallen stones read and set down. Find what is written there of who made the place, or how its makers ended. | memory | latent |
| 23 | (likeness) region__s1_ud_waiting | companionship | `subject:region__s1_ud_waiting` | `region__s1_ud_waiting` |  | Lambert might go with you | perception | uncertain |
| 23 | (likeness) region__s1_traveller | knowledge | `subject:region__s1_traveller` | `region__s1_traveller` | Thea | Thea told you what the matter is | testimony | inferred |
