# The Kyr corpus's anatomy (1 December)

The owner, 1 December: "Is the language track progressing? Is Mercy or the script transformation yielding gains at
all yet? … what kinds of machines are they building in there, what concepts should we lift into language?"

This note is the answer, measured. Every number below is reproduced by a script under `scripts/kyr-corpus/` from the
parsed corpus (the real parser, `ModuleParser.parseWithin` among the canon's kinds, as `bin/kyrie lint` and the corpus
digest read it). The census is kept in [kyr-corpus-census.json](../../../../doc/architecture/kyr-corpus-census.json); `test/small/kyr-corpus-census`
holds the detectors to a fragment that writes each idiom once and holds this note's idiom table to the census kept.

```
bun scripts/kyr-corpus/census.ts [forms|idioms|machines|leftovers|twins] [--under=data/adventures] [--write]
bun scripts/kyr-corpus/raised.ts [--top=20]          # what the scene raiser lifts, per adventure
```

The census reads 982 modules (all of `data/**/*.kyr`) in about 20 seconds and 0.7 GB, one module at a time. The parser
refuses 14 of them alone: 9 adventure files whose items' kinds another file of the adventure declares, and 5 origins
that are templates. Their words are counted as alive in the dead-code cut, and they are left out of the other cuts.
Templates (`.kyrt`, 78 files) are not parsed: they are Kyr only once Deem fills them.

## In short

- **Half the corpus is prose, and the raiser can already lift half the adventures.** Of 11.9 MB of non-space text,
  7.5 MB (63%) is strings. The scene raiser can write 52% of the adventures' declaration lines as script (40,826 of
  78,852), but 16,157 of those lines still keep Kyr inside the script. Only 31% would become Kyr-free script.
- **What is left is a few machines, built thousands of times.** The authors are not inventing new mechanisms. They
  rebuild five by hand: an act's memory of having happened (a flag asserted where its absence was the guard), phases
  stepped by flags or numbers, a person's day by the clock, a price paid out of a purse, and a person present for an
  act. Each is a lift of its own, listed below.
- **The high-level forms are barely used.** Occasion is declared 10 times and Promise 17. Route has 14, Situation 5,
  and Riddle none in `.kyr` (one in a template). Against these stand 405 phase ladders, 89 phase counters and 155
  hand-stepped `state(…)` machines.
- **The language track has moved the runtime more than the corpus.** In two days the transition IR took 23 of the
  host's 97 host-only fields into the language (97 → 74), with no measured slowdown. On the corpus side, Mercy's macros
  are used 134 times and the scene script covers one adventure (682 lines). The one corpus-wide codemod (`at <place>`
  on an act) retired 1,333 copies of a four-conjunct guard. Lifts of that kind, a form that absorbs a shape thousands
  of times, are what the corpus most needs next.

## 1. Who writes what

| Family (data/…) | Declarations | Lines | Prose bytes | Machinery bytes |
|---|---:|---:|---:|---:|
| adventures (49) | 40,903 | 97,578 | 6,471,901 | 3,603,979 |
| goings-on | 3,933 | 9,011 | 525,159 | 364,122 |
| situations | 3,163 | 6,945 | 405,840 | 259,461 |
| rules (the canon) | 1,283 | 2,825 | 22,175 | 91,230 |
| kits | 480 | 1,137 | 34,918 | 35,186 |
| the rest (imbar, openings, origins, standing, assembly, sites) | 620 | 956 | 30,697 | 27,900 |
| **all** | **50,382** | **118,452** | **7,490,690** | **4,381,878** |

The largest owners are the Book of Faces (12,713 lines), Quittance (8,479), Gosse's Company (6,801), the circus
(goings-on, 5,669), Tallow (4,615) and the Parliament of Books (4,142). There are 105 owners in all.

By form (a declaration runs from where the parser says it begins to where the next begins; its form is the keyword it
is written with):

| Form | Declarations | Lines | Prose share of its bytes |
|---|---:|---:|---:|
| Action | 3,178 | 25,365 | 59% |
| Topic | 4,993 | 20,321 | 77% |
| Rule | 7,204 | 14,628 | 43% |
| Person | 1,550 | 8,215 | 75% |
| Observe | 6,163 | 8,209 | 76% |
| Relation | 6,949 | 7,819 | 0% |
| Spec | 429 | 3,570 | 54% |
| Place | 3,242 | 3,484 | 30% |
| Thing | 698 | 3,423 | 76% |
| Initially | 2,906 | 3,274 | 0% |
| Discovery | 2,187 | 3,005 | 86% |
| Passage | 2,162 | 2,620 | 31% |
| Measure / Query | 1,833 | 2,316 | 0% |
| Use (Mercy macros) | 134 | 376 | 85% |
| Occasion / Promise / Route / Situation / Stage / During | 79 | 1,067 | — |

Rules carry the least prose and the most machinery (1.07 MB). Relations are the purest bookkeeping (6,949
declarations), and most of them exist to name a flag one of the idioms below needs.

## 2. Prose and machinery; what the raiser lifts

63% of the corpus's non-space bytes are strings. Within machinery, Rule (1.07 MB), Action (0.96 MB), Topic (0.60 MB)
and Observe (0.40 MB) dominate.

The scene raiser's own census, per adventure (`raised.ts`; declaration lines as the raiser cuts them, specs aside):

| | Declarations | Lines |
|---|---:|---:|
| In 49 adventures | 35,659 | 78,852 |
| Raised to a page (talk, act, rule, observation, person, thing, ending) | 16,408 (46%) | 40,826 (52%) |
| … of which Kyr kept in place inside the page | | 16,157 |
| Kept as fenced Kyr | 19,251 | 38,026 |
| Speakers' lines the convention raises | 4,568 | |
| Scene scripts written | 1 adventure (the Mild Intention, `leaven`) | 682 |

Some adventures lift less than the rest: Gosse's Company 41%, then Romance, Raingourd, Quittance, Skeel, Wrongboat and
Wetdrusilla at 43 to 47%. What stays fenced is the ontology (Relation, Measure, Query, Initially), places and ways,
Discoveries, Milestones and Specs. Most of what stays in place inside a raised page is the condition and the change of
an act, and the idioms below are most of those.

## 3. Idioms by structure

A unit is an act, topic, rule, observation or objective, with the condition it is read under and the changes it
makes. The census counts only units their author wrote (a unit the lowering made, such as a Thing's Change or a once
latch, is flagged, and so is a relation it declared). In the table:

- *owners* are the adventures, kits, situations and other folders that use the idiom;
- *lines* are the lines of the declarations it is written in, prose included (an upper bound);
- *clauses* are the conjuncts read, the changes written and the declarations of its own that the idiom costs there;
- *example* is the first instance found.

| Idiom | Count | Owners | Lines | Clauses | Example |
|---|---:|---:|---:|---:|---|
| `once-latch/its-own-memory` | 2,021 | 83 | 9,740 | 6,063 | data/adventures/book-of-faces/bard.kyr:223 |
| `once-latch/action/pure` | 589 | 55 | 5,407 | 1,178 | data/adventures/book-of-faces/bard.kyr:171 |
| `once-latch/rule/pure` | 409 | 58 | 996 | 818 | data/adventures/book-of-faces/cisterns.kyr:99 |
| `once-latch/topic/pure` | 341 | 51 | 1,583 | 682 | data/adventures/book-of-faces/bard.kyr:404 |
| `once-latch/action/read-elsewhere` | 1,783 | 70 | 15,094 | 3,566 | data/adventures/book-of-faces/bard.kyr:223 |
| `once-latch/rule/read-elsewhere` | 3,227 | 77 | 7,604 | 6,454 | data/adventures/book-of-faces/bard.kyr:123 |
| `once-latch/topic/read-elsewhere` | 839 | 62 | 3,673 | 1,678 | data/adventures/book-of-faces/bard.kyr:231 |
| `once-latch/action/until-known` | 199 | 33 | 1,625 | 398 | data/adventures/book-of-faces/bard.kyr:146 |
| `once-latch/topic/until-known` | 119 | 33 | 526 | 238 | data/adventures/book-of-faces/bard.kyr:188 |
| `once-latch/told-words` | 945 | 47 | 2,485 | 1,890 | data/adventures/book-of-faces/bard.kyr:337 |
| `once-latch/topic/language-once` | 4,630 | 81 | 18,983 | 0 | data/adventures/book-of-faces/bard.kyr:166 |
| `once-latch/rule/language-once` | 1,548 | 73 | 2,606 | 0 | data/adventures/book-of-faces/aftermath.kyr:6 |
| `phase-ladder/3` | 253 | 36 | 1,283 | 2,277 | data/adventures/book-of-faces/bard.kyr:419 |
| `phase-ladder/4-or-more` | 152 | 32 | 724 | 2,184 | data/adventures/book-of-faces/bard.kyr:341 |
| `meter/phase-counter` | 89 | 26 | 677 | 1,384 | data/adventures/book-of-faces/bard.kyr:793 |
| `state-machine/state/hand` | 155 | 46 | 696 | 967 | data/adventures/book-of-faces/cisterns.kyr:43 |
| `state-machine/own-relation/values-set-without-steps` | 489 | 66 | 2,315 | 489 | data/adventures/book-of-faces/chapel.kyr:85 |
| `meter/threshold` | 420 | 53 | 2,254 | 3,462 | data/adventures/book-of-faces/bard.kyr:171 |
| `schedule/person-moved-by-the-clock` | 637 | 25 | 948 | 1,765 | data/adventures/book-of-faces/bard.kyr:71 |
| `schedule/inline-window` | 1,074 | 42 | 2,345 | 2,278 | data/adventures/book-of-faces/bard.kyr:71 |
| `schedule/window-query` | 100 | 24 | 156 | 227 | data/adventures/book-of-faces/bard.kyr:22 |
| `schedule/clock-and-state-query` | 109 | 21 | 158 | 411 | data/adventures/book-of-faces/cleric.kyr:46 |
| `schedule/gated-rule` | 2,095 | 45 | 3,517 | 3,115 | data/adventures/book-of-faces/bard.kyr:71 |
| `schedule/gated-observation` | 393 | 33 | 547 | 576 | data/adventures/book-of-faces/bard.kyr:25 |
| `schedule/gated-action` | 249 | 29 | 2,032 | 357 | data/adventures/book-of-faces/bard.kyr:793 |
| `schedule/gated-topic` | 64 | 14 | 248 | 79 | data/adventures/book-of-faces/cleric.kyr:36 |
| `presence/person-here-action` | 1,185 | 69 | 9,799 | 1,821 | data/adventures/book-of-faces/bard.kyr:133 |
| `presence/person-here-rule` | 550 | 56 | 1,416 | 597 | data/adventures/book-of-faces/cisterns.kyr:377 |
| `presence/person-here-observation` | 285 | 43 | 465 | 288 | data/adventures/book-of-faces/bard.kyr:318 |
| `presence/rule-place-in-condition` | 405 | 54 | 994 | 405 | data/adventures/book-of-faces/bard.kyr:966 |
| `price/guarded-gold` | 323 | 54 | 2,381 | 646 | data/adventures/book-of-faces/bard.kyr:133 |
| `price/gold-from-one-purse-to-another` | 168 | 34 | 1,260 | 336 | data/adventures/book-of-faces/bard.kyr:133 |
| `price/unguarded-gold` | 54 | 23 | 276 | 54 | data/adventures/book-of-faces/drip.kyr:352 |
| `consume/guarded-quantity` | 76 | 14 | 617 | 152 | data/adventures/book-of-faces/cisterns.kyr:348 |
| `knowledge/taught-by-assert-topic` | 1,612 | 74 | 6,878 | 1,779 | data/adventures/book-of-faces/bard.kyr:180 |
| `knowledge/taught-by-assert-action` | 418 | 49 | 3,458 | 519 | data/adventures/book-of-faces/bard.kyr:146 |
| `knowledge/gated-topic` | 1,344 | 69 | 5,774 | 1,528 | data/adventures/book-of-faces/bard.kyr:184 |
| `knowledge/gated-action` | 647 | 58 | 5,548 | 723 | data/adventures/book-of-faces/bard.kyr:133 |

The census JSON has the rest (knowledge read by rules, observations and objectives; consumption without a guard;
the remaining state-machine kinds).

What each idiom is:

- **Once-latch.** A unit whose condition needs a flag absent and whose change asserts it. It is *pure* where nothing
  else reads the flag, so the `once` that Rule and Topic already have would say it (Action has no `once`). It is
  *read elsewhere* where the flag is a fact other units read. *Its own memory* is the narrower case: a flag asserted by
  this unit alone and read by others, so it means "this act happened" and nothing more. *Until known* is a
  `not knows(actor, X)` guard on a unit that teaches X. The *language-once* rows count the latches the lowering already
  writes for `once` (4,630 of 4,993 topics use it), for comparison: the language form exists and is used where it
  exists.
- **Phases.** A *ladder* is a chain of flags P → Q → R…, where a unit needs P, lacks Q and asserts Q. A *phase counter*
  is a measure set to a number and read mostly as equal to one (`scene(pentrice) == 2`, `cl_stage`, `supperBeat`,
  `rival_step`). A *state machine* is a `state(x, v)` stepped from one value to another by a unit the author wrote (the
  Thing form's own Change is the language's).
- **Meter.** A measure raised or lowered by some units and read against a threshold by others. 413 distinct names are
  used as meters, and nearly all are local to one adventure or two: `regard`, `temper`, `heat`, `credence`, `arc`,
  `hum`. `shelf` (19 owners) is the canon's.
- **Schedule.** A unit gated on the clock, directly or through a query that reads it. The strongest shape is a
  person's day by hand: `Rule bd_ludd_day when hour(clock) >= 9 and hour(clock) < 20 and not at(ludd, stage_pit)
  { Assert at(ludd, stage_pit). }`, 637 times in 25 owners. An inline window is `hour(clock) >= a and hour(clock) < b`
  written in place, 1,074 times; a window query is the same thing named (`Query laundryHour() means …`), 100 times.
- **Presence.** An act gated on a person of the module standing where the act is done (`at(orme, site)`, usually
  beside `Speaker orme.`). Topic says this with `with orme`; Action cannot. Separately, 405 rules write
  `at(party, place)` in their condition instead of the Rule's own `at` clause.
- **Price.** `quantity(actor, gold) >= N` read and `Decrease quantity(actor, gold) by N` written, by hand. In 168
  units the gold goes from one purse to another (decreased in one, increased in another), which is the gold-continuity
  trust contract kept by hand. In the one unguarded case checked (drip.kyr:352), it is an NPC paying the company.
- **Knowledge.** `On discuss { Assert knows(actor, X). }` teaches by a change, because Topic has no `teaches` clause
  (Rule, Observe and Riddle do).

### The hypotheses checked

- **Hand-built schedules: confirmed.** They are the largest machine after latches: 2,095 rules are gated on the
  clock, and a person's routine is rebuilt in 25 owners. Day-numbered chapters (`Chapter day_two … when day(clock) ==
  2 and hour(clock) >= 6`) are a calendar kept by hand (the Book of Faces' Novena, Rejoinder's night).
- **Hand state machines: confirmed, but mostly not through `state(…)`.** `state(…)` is stepped by hand 155 times.
  Ladders of flags (405) and phase counters (89) are the bigger share, and they are what Occasion's phases should
  absorb.
- **Rumour propagation (`spread`): refuted.** In this corpus `spread(x)` is a told-once latch (Winter in Carth:
  `not spread(row_struck) … { Assert spread(row_struck). }`) and not propagation. Word travelling is the assembler's
  work (`data/scenarios`, `frameworks`), not the authors'.
- **Disguise (`masked`): ad hoc, in six owners.** `masked`/`unmasked`/`disguised`/`aliased`/`metMasked` are declared
  separately by the Book of Faces (whose faces are a whole economy: `wears(actor, face_moth)`), Winter in Carth,
  Wrongboat, Quittance, Gosse's Company and the Silent Lord. No two adventures share a relation. An infiltrator calling
  would need these unified first, as a rules package (a kit), not a language form: a guise worn, who sees through it,
  and what it lets one into.
- **Reputation ledgers: local.** Quittance, the circus and Gosse's Company each keep their own `regard` (97 changes
  and 36 thresholds among them). The canon's `standingWith`, which the scene script's `liked`/`disliked` phrases write,
  is used 12 times in the corpus. `heat` and `temper` are each kept separately by the Book of Faces, Wrayford, the two
  foundries and Gosse's Company.

## 4. The dead and the redundant

- **Relations and measures declared and read by nothing:** 325 of 8,002 (4%). "Read by nothing" means no module of
  the corpus, no template or Deem table, no scene script or Mercy, and no word of the engine's TypeScript reads them.
  Quittance has 37, the Book of Faces 28, the Grand Tour 24 and the Parliament of Books 22. Most are flags written for
  a reading that was never written (`bd_flagged`, `hearingCalled`, `gt_cast_asked`). They are cheap to remove, but
  each is better read first: some are a promise the adventure forgot to keep.
- **Rules that can never fire** (a condition needs a relation that nothing makes true: no fact, no change, no query,
  kind, entity or person of that name, no template and no engine word): **none**. A first pass found 43, and all of
  them were written by a situation's Deem templates (`templates.json`) or by a refused file. Whether rules fire in
  play is not checked here (see below).
- **Near-duplicates across owners are rare at the level of a unit.** Of 13,712 distinct shapes of hand-written units
  (four clauses or more), 19 are written by three owners or more, covering 193 units and 546 lines. The largest are:
  - the *seat witness* topic, one in each of 37 adventures (`Topic seat_reflection … once { … Assert knows(actor,
    seat_witness). }`): an integration convention, a kit or form of its own;
  - Going Bank's counting-house acts, copied into 6 owners;
  - `visitedNow` → `visitedBefore` bookkeeping in 7 owners, which belongs in the canon's rules;
  - a dawn counter (`dayN`, `dawned`) in 5;
  - chapters opened by day in 6;
  - a person kept somewhere by the clock in 5.

  The repetition is in idioms (§3), not in copied blocks, so it belongs in the language and not in kits.

## 5. The lift list

Each lift is ranked by the clauses it retires, weighted by how many owners use it. *Where* says whether it belongs in
the language (a form or clause of World Kyr), in a kit or the canon's rules, or in Deem. Clause counts are upper
bounds from the census. Every lift is lowered to what the corpus writes today and proved the same by the corpus digest
(`scripts/kyr-corpus-digest.ts`), as `at <place>` was.

### 1. An act's own memory: `once` on Action, and `done(<act>)` (language, OR-6500)

- **Absorbs:** pure once-latches (589 acts, 409 rules, 341 topics: 1,339 units), *its own memory* (2,021 units in 83
  owners), and *until known* (318).
- **Retires:** about 9,400 clauses, and up to 3,360 Relation declarations. That is up to half of the corpus's 6,949,
  so most of a fenced ontology goes with them, and what the raiser keeps in place shrinks with it.
- **Traceable:** the flag becomes the act's own record (Promise and Occasion's "causal history"). `inspect --why` of
  `done(bd_audition)` names the act and when it was done, not an anonymous `bd_auditioned`.
- **Sketch:** `Action bd_audition "Give her a speech" at stage_pit with orme once { … }`, and `… when
  done(bd_audition)` or `… when after bd_audition`. A topic's `once` already lowers to such a latch (`said_<id>`), so
  this names what exists and gives Action the same.
- **Risk:** low. Units that assert one flag from several acts (the flag a fact, not one act's memory) stay as they
  are, which is why the census separates *its own memory* from *read elsewhere*. Saves keyed by flag names change
  (there is no save-compatibility promise).

### 2. Phases: one form for a thing's, an occasion's and a riddle's stages (language, OR-6501)

- **Absorbs:** phase ladders (405 in up to 68 owners), phase counters (89 in 26), hand-stepped `state(…)` (155 in
  46), and arguably the 489 relations set to three or more values with no step between them (choices recorded).
- **Retires:** about 6,800 clauses (4,461 + 1,384 + 967), or 7,300 with the 489 choices.
- **Traceable:** this is Occasion's and Riddle's `phases`, already in the semantic record (`SemanticRecord.phases`).
  One concept for Thing's State/Change, Occasion's Matter and Riddle's phases is "fewer, stronger".
- **Sketch:** `Phases of the hearing: called, sitting, ruled.` with `… when the hearing is sitting` and `The hearing
  goes to ruled.` (or `Advance the hearing.`), and `… after the hearing is called`. The occasion's Matters become its
  phases.
- **Risk:** medium. Ladders are sometimes partial orders, not chains. The census finds chains, and the form must say
  what a branch is. Counters that go back (`Set scene to 1` after 3) need `goes back to`.

### 3. A person's day, and named hours (language for the routine; Deem or the setting for the calendar, OR-6502)

- **Absorbs:** the person moved by the clock (637 rules in 25 owners), inline windows (1,074), window queries (100),
  and day-numbered chapters.
- **Retires:** about 4,300 clauses, and most of the 2,095 clock-gated rules shrink to a name.
- **Traceable:** a person's whereabouts become an explainable schedule (`why is Ludd on the stage? his day: 22 to 1`).
  The planner, the Spectrum and a cold agent can read where someone will be without simulating rules.
- **Sketch:** `Person ludd "Orlick Ludd" at stage_pit { Keeps stage_pit from 9 to 20. Keeps bd_stage from 22 to 1. }`
  (a Person part, beside `Arrives`), and `Hours public from 9 to 20.` read as `when public hours`. A setting's
  calendar (feast days, a novena's named days) is a Deem table the setting installs, like its Atlas in Mercy.
- **Risk:** low for the routine (it lowers to the rules written today), medium for the calendar (where it lives).

### 4. `with <person>` on Action (language, OR-6503)

- **Absorbs:** 1,185 acts in 69 owners that write `at(person, site)` beside `Speaker person.`
- **Retires:** about 1,800 conjuncts and most `Speaker` lines.
- **Traceable:** the act's participants (the semantic record's `participants`), which the conversation page and its
  portraits want.
- **Sketch:** `Action bd_audition "Give her a speech" at stage_pit with orme { … }`, as Topic is written now.
- **Risk:** low. It is the `at <place>` codemod again, and the same proof applies.

### 5. A price, and gold handed over (language: a clause of Action and Topic, OR-6504)

- **Absorbs:** guarded prices (323 in 54 owners), purse-to-purse handing (168 in 34), and things used up (76 + 12).
- **Retires:** about 1,100 clauses (646 + 336 + 164).
- **Traceable:** the economy. It makes "the gold stays continuous to its destination" a checked property of the form
  rather than a pair of changes kept by hand, and the economy's numbers (`bun run quantity`) can read every price from
  one place.
- **Sketch:** `Action dr_repair "Have the Patience re-planked" at drip_yard with rill for 40 gold { … }` (paid to the
  one the act is with), and `… using up a lamp_oil`. Mercy's scene phrases `pay` and `spent` already read so.
- **Risk:** low.

### 6. Meters with bands (language, a Measure's parts, OR-6505)

- **Absorbs:** 420 threshold meters in 53 owners.
- **Retires:** clauses are the smaller gain here. The gain is that a meter's bands, and what is told at each, are
  declared once.
- **Traceable:** a meter's crossings become events (`heat rose to wary`) for the journal and the Atlas.
- **Sketch:** `Measure heat(group) at most 6 { Wary at 3 "…". Hunted at 6 "…". }`, with `when heat is wary`.
- **Risk:** medium. Meters are each adventure's own, and a form that fits one may not fit others.

### 7. `teaches` on Topic (language, OR-6506)

- **Absorbs:** 1,612 topics that teach by `Assert knows(actor, X)`.
- **Retires:** about 1,800 changes.
- **Traceable:** a topic's teaching joins Rule's and Observe's `teaches`, and the engine-owned dialectic (OR-149,
  OR-165) can read who teaches what without walking changes.
- **Sketch:** `Topic bd_orme_dark with orme "…" when … once teaches bd_dark_year { Says "…". }`.
- **Risk:** low.

### Kits and the canon's rules, not the language

- A **guise** package (the infiltrator's ground): `wears`, a guise and who sees through it. Today it is six local
  vocabularies.
- **`visitedBefore`** and the dawn counter belong in the canon's rules.
- The **seat witness** (37 adventures) is an integration convention, so it belongs in a kit or the assembler.

### What the raiser gains

Lifts 1, 4, 5 and 7 are exactly the Kyr the raiser keeps in place inside pages (conditions and changes). Each makes a
raised page's act line a phrase instead of Kyr: the 16,157 lines kept in place are what they shrink.

## 6. Progress, measured

| What | Before | Now | Source |
|---|---|---|---|
| Host-only fields of the module (the host reads what the language does not define) | 97 (30 Nov) | 74 | `packages/kyr-lang/src/kyr-coverage.json`, first version and today |
| … fields the reference interpreter reads | 38 | 54 | same |
| … fields lowered by the language | 14 | 25 | same |
| Act-place guard written out (`able, company, at, at`) | 1,333 acts | 0 (`at <place>`) | commit 6d111f81a; .kyrt 58 more, 5a616d286 |
| Mercy on main | 0 | 102 lines: Atlas 45 (the TypeScript tables it replaced deleted), scene phrases 42, voices 15 | data/rules/*.mercy |
| Mercy macro uses in the corpus | 0 | 134 (`Use voice` 94, `Use voice_kept` 40), each a five-conjunct rule | census, Use |
| Perks in Mercy | — | 120 lines on perkmap-1201, not on main | origin/perkmap-1201 |
| Scene scripts | 0 | 682 lines, one adventure (the Mild Intention: 540 lines of Kyr → 682 of script with 56 fenced, 47 in place) | direction-2026-12-01-authoring.md |
| Scene raiser's reach (nothing written) | — | 52% of 49 adventures' declaration lines; 31% Kyr-free | `raised.ts` |
| High-level semantic forms in the corpus | — | Occasion 10, Promise 17, Route 14, Situation 5, Stage 17, During 16; Riddle 0 in .kyr (1 in a template) | census, forms |

What the transition IR changed for processing, as its commits measured it (none of these were re-run here):

- **The cell walked (the reference interpreter):** an offer and its take went from 0.24–0.25 ms to 0.17–0.20 ms,
  because an offer's plans are committed instead of made again. A take alone was the same (36c4adee4).
- **`change_thing` grounded per world over the golden walk:** 0.111–0.122 ms through the Operator, 0.112–0.121 ms
  through the IR. Equal within noise (ea91b2813).
- **Talk grounded over the golden walk:** 14.07/13.74/14.27 µs through the Operator, 13.77/14.21/14.24 µs through the
  IR. Equal within noise (f7fd931bf).

So the IR has bought one authority and no regression, not speed. Its gain for processing is structural: the host now
reads time, cost, speaker, interruption, perception and talk from the transition, not from its own copies (OR-5290,
5292, 5381, 5382, 4919). Its gain for the corpus is still ahead. No corpus statement is shorter for it yet.

**Honestly:** Mercy and the scene script have not yet moved the corpus. Mercy is 0.1% of it, the scripts 0.6%, and
the Mild Intention's port grew its line count (540 → 682) while cutting the Kyr an author writes to 103 lines (56
fenced, 47 in place). The language track's real gains are in the runtime (one authority, the IR) and in one codemod
(`at <place>`). What would move the needle next, in order:

1. lift 1 (an act's own memory) as a codemod with the digest's proof;
2. lift 4 (`with`), the same proof;
3. lift 2 (phases), which is also Occasion's semantic tracing made real;
4. re-raising the corpus, measured by `raised.ts`'s Kyr-in-place count, the number those lifts should cut.

## 7. Rows

Wanted scenarios in doc/features/V-language/forms.feature:

| Row | Priority | Kind | Lift |
|---|---|---|---|
| OR-6500 | P2 | requirement | An act's own memory: `once` on Action, `done(<act>)` |
| OR-6501 | P2 | direction | Phases: one form for a thing's, an occasion's and a riddle's stages |
| OR-6502 | P2 | requirement | A person's day (`Keeps … from … to …`) and named hours |
| OR-6503 | P2 | requirement | `with <person>` on Action |
| OR-6504 | P3 | requirement | A price and gold handed over (`for N gold`, `using up`) |
| OR-6505 | P3 | direction | Meters with bands |
| OR-6506 | P3 | requirement | `teaches` on Topic |
| OR-6507 | P3 | requirement | The 325 unread relations and measures read or removed, adventure by adventure |

## 8. What this could not check

- **Rules that never fire in play.** There was no cheap walk over every adventure on this machine (the world walks
  are CI's). The static check above finds none that cannot fire. One that can fire but never does is unknown.
- **The `.kyrt` templates** (78 files) are not parsed. Their idioms are not counted.
- **The 14 refused files** (9 adventure files with a cross-file item kind, 5 origins) are counted by word only.
- **Each lift's clause count is an upper bound.** A unit can show several idioms, so the counts overlap (a latch on a
  timed rule is in both rows). The idiom table counts instances, not unique units.
- **The ladder detector reads chains.** A branch in a partial order is counted at its longest path only.
- **The IR's measurements are its commits', not re-run here.**
