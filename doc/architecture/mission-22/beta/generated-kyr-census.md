# Generated Kyr in the core: a census (OR-8360)

9 December, the maturity track (scene-traps-1209). Measured only: nothing changes here.

The owner, 12 December: "less generated code, certainly none in the parser/runtime core", and the same evening, "I
really meant no generated Kyr, not generated Ohm". So the core must not write Kyr as text in order to read it back.
This census counts the places that do. It covers the language (packages/kyr-lang/src) and the runtime's core
(src/campaign, src/world, src/session).

Run it with `bun scripts/census/generated-kyr.ts [--list] [--json]`.

## What it counts

A site is a string or template literal in code (not in a comment) that begins the way a Kyr declaration or statement
begins: a declaration word followed by its name and a Kyr mark (`Entity ${dc}: difficulty …`, `Rule ${id} when …`,
`Observe ${id} at …`), or a statement word followed by a call or a value (`Assert at(${who}, ${place}).`,
`Requires ${…}.`, `On success { … }`). Two kinds of literal look like Kyr and are left out:

- diagnostics: an Error's words, and English after the name (`Situation ${r.name} has no Turn`);
- labels: a declaration's name on its own (`` `Rule ${r.id}` ``), handed to Guards.read or ModuleCompiler for its
  messages.

Each line that names a Kyr template (`*.kyrt` in data/generation, filled as text) is counted apart, as a second figure.

The count is a floor. A generator that builds a declaration out of fragments (`when ${…}`, `${q(text)}`) counts once,
at the literal that begins it. The runtime figure, how many declarations a drawn world writes as text and then parses,
is the quality gate's GeneratedText (scripts/quality/generated-text.ts): on 7 December it was 3 738 of 10 915 on s0.

## The numbers (main at ec0dabefb, with this branch)

| area | sites | files | lines naming a .kyrt |
|---|---:|---:|---:|
| kyr-lang | 120 | 17 | 0 |
| campaign | 1 | 1 | 0 |
| world | 76 | 30 | 89 (66 files) |
| session | 0 | 0 | 0 |
| **core** | **197** | **48** | **89** |

The kyr-lang sites, grouped:

| group | sites | read back? |
|---|---:|---|
| the scene lowering (scene-pages 27, scene-options 19, scene-cast 14, scene-lowering 4, scene-sets 4, scene-acts, -claims, -glossary, -told 2 each, scene-aims, -counters, -stakes 1 each) | 79 | yes: SceneModules.lower hands the text to ModuleParser (module-files.ts:18, stock-openings.ts:122) |
| module-writer.ts, the printer of a Module as Kyr | 34 | no: its users are tools and the handbook (inspect-tool, kyr-doc, why-process, fate-chain-lint), plus Guards' messages |
| mercy-phrases.ts (3), mercy-macros.ts (1): a phrase or macro's use written as a one-act module, then parsed | 4 | yes |
| module-source.ts: the Kyr twin of a declared value (Observe, Entity) | 2 | no: written beside the value for inspection and the differential harness (test/generated-ir), never parsed |
| template-shapes.ts: a template's lines wrapped in `Module t "t" { … }` and split | 1 | yes |

In campaign the one site is single-module.ts:24, the tiny world's `Module ${id} …` wrapper (test/support/tiny). It is
read back, but it wraps an author's text and generates no content.

The world's 76 sites are its writers. The most are in reference-settlement.ts (12), settlement-writer.ts (6),
region-writer.ts, region-gates.ts, region-stock.ts and deep/deep-rivals.ts (4 each), and deep-argument.ts,
deep-rooms.ts, deep-sites.ts, region-works.ts and tract-values.ts (3 each). The 89 `.kyrt` lines are where the
world's templates (78 in data/generation) are filled as text. Everything the world writes reaches the bundle, and is
parsed there except what ModuleSource hands as values (DeclaredValues).

So **161** sites write Kyr that the core reads back: 197, less the 34 of the printer and the 2 twins. Then come the 89
template fills.

## Findings

1. **The scene lowering is the language's own generated Kyr, and the largest family in the parser's package.** It
   writes every page as World Kyr text (`Action …`, `Topic …`, `Observe …`, `Event …`), then the module's head
   declarations, which have no script line of their own (map line 0): the difficulties
   (`Entity dc_…: difficulty …`), the eased rules (`Rule dc_…_eased when …`), the counters (`Measure … Initially Set
   …`), the glossary's flags and queries (`Relation … private.`, `Query said_… means …`), the claims and facts
   (`Entity …: claim|fact …`) and the open and done flags. SceneMap then has to map the parser's errors back to the
   script line by line, and the lint knows a page only by lowering it to text and parsing that.
2. **The values channel already exists.** ModuleSource's Declared (observation, action, passage, initial, field)
   carries a value with its provenance, and DeclaredValues declares it in its place among the text's declarations.
   The world's writers use it, so far for an Observe, a Topic, a tract's Passage and Place, and Initially. The scene
   lowering does not use it at all.
3. **The printer is not the problem.** ModuleWriter (34 sites) prints a Module for people and tools. It is a
   presentation, and nothing reads it back in play. It can stay as the author's tool the requirement allows.
4. **Mercy's phrase and macro checks** write a one-act module as text to parse a phrase's use (4 sites). They are
   small and local, and they go once the act parts can be handed as values.

## Recommended first cut

The first cut is **the scene lowering's head declarations, handed as values** (scene-options.ts's difficulty and
eased rule, scene-counters.ts, scene-claims.ts, the glossary's flags and queries, and the lowering's open and done
flags: 9 sites):

- They are already kept apart from the page text, in `PageWhere.declared` and in the `flags` that head each module,
  with no script line, so no diagnostic depends on where they sit in the text.
- Each is one declaration of a kind the parser already makes: an Entity, a Relation, a Measure with its Initially
  Set, a Query, a Rule. Each becomes a `Declared` `field` value (or an `initial`) with provenance
  `{ generator: 'scene', construct }`.
- It proves the channel for the scene dialect without touching the page lowering or SceneMap. The difficulty strings
  are the known case (`Entity ${dc}: difficulty …. Initially Set toBeat(${dc}) to ${n}.` and the eased `Rule`), so
  OR-8360's acceptance can begin there.

The order after that, by sites:

1. The page declarations (scene-pages and scene-options, the other 44 sites), each a Declared `action`,
   `observation` or `field` with the script's line as its provenance. SceneMap's line mapping then becomes the provenance itself.
2. The cast and sets (scene-cast and scene-sets, 18 sites): a Person and a Place are already DeclaredField kinds.
3. Mercy's phrase and macro checks (4 sites).
4. The world's writers, by bytes, following the GeneratedText ratchet (reference-settlement first, the reference
   game's own), then the `.kyrt` families. Those need a template form that fills values, not text (OR-8055).

A ratchet that only falls fits once the first cut lands: this census's 161 read-back sites, held in ratchets.json.
It is not held yet, because this round changes nothing.

## The first cut, landed (scenevalues-1209)

The scene lowering's head declarations are now handed to the compiler as values (packages/kyr-lang/src/scene-values.ts,
through ModuleSource's `Declared`). That covers the difficulty and its easing (scene-options), the counter
(scene-counters), the claims, facts and their Initially facts (scene-claims), the glossary's flags (scene-glossary),
and the open and done flags (scene-lowering). The glossary's `queries()`, which nothing called, is gone.

- **How the values reach the compiler.** A value stands in the lowered text as one marked line. Every reader parts
  that line where the parser is entered (DeclaredLines, in ModuleParser), so the loading, the composition, the canon
  and the lints read the values as the compiler does, and every line keeps its number.
- **What reads them as Kyr.** `kyrie scene lower` prints each value as its Kyr (DeclaredLines.text), from a twin
  written beside the value, which is never parsed in play.
- **Proof.** test/small/scene-values lowers a fragment both ways, as values and as their Kyr (ModuleSource.asText).
  The two modules are the same fact for fact, line for line. Only two things differ: where each declaration's
  characters begin, and where a value's place is said (its generator, where a parsed line had its line and column).
  test/kyr-corpus-digest is unchanged.
- **The census's fall.** The Kyr read back went from 161 to **152** (kyr-lang 84 to 75), held by the ratchet
  `generated-kyr.<area>` in ratchets.json (test/small/generated-kyr). The census sets scene-values.ts apart as a twin,
  as it does module-source.ts.
- **The quality gate's measure is another count.** "Generated declarations handed the bundle as Kyr text" counts, at
  s0's start, the declarations in the files the world's generators write (scripts/quality/generated-text.ts). No
  scene lowering is among those files on s0, so this cut leaves it at 3741, before and after. That measure falls with
  the world's writers (reference-settlement first), which are this census's world rows.

## The pages' declarations: the first of them, and what the rest need (pagevalues-1210, OR-8390)

**Handed as values now:** the two page declarations that carry nothing an author wrote, a talk's beat
(`Measure <page>_beat()`) and a predicament played once (`Relation <page>_taken(group)`). SceneValues writes them as
it writes the head's. Their line in the lowered text stays a value's line, so the script's lines keep their numbers.
- test/small/scene-values's fragment now holds a talk and a once-played situation, the same fact for fact as their
  Kyr.
- The census's read-back count goes from 152 to **150** (kyr-lang 75 to 73), and its ratchet is lowered to it.

**Why the other page declarations wait.** Each of them (the Actions, Topics, Observes, Events and Rules, the Persons
and Things) holds an author's words: a condition said in the glossary's words or as Kyr, an act read by Mercy's
phrases, a text with slots. An error in those words is said today at the script's file, line and column
(test/small/scene-diagnostics: `[when knowz(party, ledger)]` at `street-debts.scene:40:9`). That works because the
parser makes each call's span, and SceneMap maps the lowered text's line and column back to the script's.

A value has no such span: its place is said by its generator (DeclarationSites), not by a line and column. Handed
over as they are made today, the pages' declarations would lose the author's column, and the line too where an error
names no act or rule. So the next cut is not the 42 sites themselves, but what they need first:
1. **Values with their spans.** A condition or an act the dialect reads from the author's words is read with its
   spans relative to the script's line and column (ModuleParser's predicate and change with callSpans, offset where
   the words begin). Each value's sites then name the script's line and column, as a parsed line's do.
2. **Then the pages in order:**
   - the Observes (one site, their conditions only);
   - the Events and Rules;
   - the Topics;
   - the Actions, whose acts are Mercy's phrases written as Kyr statements: they need the phrases to give their changes
     as values (SceneActs), the largest step;
   - the Persons and Things, whose parts are their own dialect.

That is the order for OR-8390's remainder, behind scene-diagnostics' file:line:col as the oracle.

## Values placed by their twin, and the Observes (spans-1210, OR-8391)

A value carries no spans, and none are needed: a lowering that holds values is kept with its twin (each value's line
its Kyr again), and only a fault's path reads the twin again, with every call's span, to say where the fault was
(SceneMap.placing). The pages' Observes are values now, and a fault in an Observe's condition is said at the script's
line and column as before (scene-diagnostics: street-debts.scene:37:7). Read back 150 -> 149. Events and Rules come
after SceneActs gives an act's changes as values: what they do is Mercy's phrases, written today as Kyr statements.

## Mercy's phrases as values, and the pages' beats (actvalues-1210, OR-8392)

A phrase's body (the library author's words, data/rules/scene.mercy) is read once with a mark for each hole; a use of
it is its marks replaced by what fills them, the parser's own changes, with no Kyr written between (MercyPhrases.changes,
held to the text fill for every phrase by test/small/phrase-values). A page's acts are changes wherever each is a
phrase's or a glossary phrase made so; an author's own Kyr in place (`(Assert …)`) stays text. On that, a page's beats
(SceneOptions' `* when …:`) are Events and Rules of values. Read back 149 -> 147. Next: the Topics, then the Actions,
whose parts (Resolve, Time, a cost, a press) and checks are the dialect's own and come next to the acts' changes.

## The talk's rows (topics-1210, OR-8393)

A talk page's rows and a script's own turns are Topics of values, what discussing each does its moves, its acts'
changes and its pages opened. A value that stands for several lines (a Topic's) is padded with empty ones
(DeclaredLines.padded), and its twin takes them back, so every line keeps its number. A row that puts a check
(Resolve) stays its Kyr until the Actions' parts are values. Read back 147 -> 140.

## A page's choices (actions-1210, OR-8394)

A page's `*` choices are Actions of values, their parts assigned as ModuleParser.Action assigns them. A scene's value
is now placed by its line and column as a parsed line is (no generator on its site), so an act's identity keeps the
line its author wrote; only its calls' and types' spans are its twin's. Read back 140 -> 132. Next: a SITUATION's `>`
choices (ScenePages.situation), then the Persons and Things.

## A predicament's choices, the sets, and the count of what is still Kyr (situations-1210, OR-8395)

A SITUATION's `>` choices are Actions of values, and so are the sets' places and the things that only have states.
Read back 132 -> 123. What the corpus hands over, counted by scripts/census/scene-values.ts (49 folders, an author's
fenced Kyr apart):

| Kind | As values | As Kyr | Why the Kyr |
|---|---:|---:|---|
| Action | 77 | 231 | 203 do what is not all values (Kyr in place, a cut, a guarded change); the rest a part a phrase gives |
| Topic | 1437 | 447 | a check (Resolve) or what is not all values |
| Observe | 2542 | 1 | a slot the world fills |
| Event | 32 | 0 | |
| Rule | 2 | 2554 | an EVENT page's and a talk's opening Rule, not yet handed over |
| Place | 4 | 0 | |
| Thing | 0 | 317 | a THING page's own Kyr, or a thing that changes |

3550 written as Kyr of those kinds, held by a ratchet that only falls (ratchets.json's scene-values.fallbacks,
test/scene-values-census). The largest next cuts by that count: the EVENT pages' Rules (2554), then the acts' Kyr in
place and guarded changes as values, then the cast's Persons.

## The rules pages tell by (rules-1210, OR-8396)

An EVENT page's rule and a talk's opening rule are Rules of values where all they do is. Counted again:

| Kind | As values | As Kyr |
|---|---:|---:|
| Action | 77 | 231 |
| Topic | 1437 | 447 |
| Observe | 2542 | 1 |
| Event | 32 | 0 |
| Rule | 864 | 1692 |
| Place | 4 | 0 |
| Thing | 0 | 317 |

Written as Kyr, of these kinds: 3550 -> 2688. Read back 123 -> 121. What is left of the Rules (1692), and most of the
Actions and Topics, is one thing: an author's Kyr written in place as an act (`(Assert …)` 1938 times in the corpus,
`(Retract …)` 780, `(Increase …)` 445, `(Set …)` 387, `(Decrease …)` 149, `(If …)` 34), the raised adventures' way of
saying what an act does. The dialect keeps it as text by design. Reading it into values would be reading only what an
author wrote, so it is allowed, and it would retire most of what is left: the decision for the next cut, before the
cast's Persons.


## An author's Kyr in place (inplace-1210, OR-8397)

An act's Kyr in place (`(Assert lit(cell).)`, `(If lit(cell), Assert seen(actor).)`) is read where it stands by the Kyr
statement grammar, exactly as the author wrote it, into the parser's own changes: nothing is generated around it, and
its spans are the author's line and column in the .scene file. What the grammar refuses as one statement stays Kyr and
is counted. Counted again:

| Kind | As values | As Kyr |
|---|---:|---:|
| Action | 189 | 119 |
| Topic | 1884 | 0 |
| Observe | 2542 | 1 |
| Event | 32 | 0 |
| Rule | 2555 | 1 |
| Place | 4 | 0 |
| Thing | 0 | 317 |
| Entity | 16 | 0 |
| Relation | 21 | 0 |
| Measure | 1 | 0 |

Written as Kyr, of these kinds: 2688 -> 438 (the ratchet scene-values.fallbacks recorded at 438). Read back 121
unchanged. What is left: the Things (317: a THING page's own Kyr, or a thing that changes), and 119 Actions whose
acts the statement grammar does not take as one statement or that carry a part a phrase gives, not yet sorted by cause.

## The Actions sorted, the Things, and the cold cost (things-1210, OR-8399, OR-8410, OR-8403)

The 119 Actions still written as Kyr, sorted by cause:

| Cause | Actions |
|---|---:|
| a part `Time N.` (watches said bare: Time 1 44, Time 0 22, Time 2 21, Time 6 13, Time 36 9, Time 12 4, the rest 6) | 119 |
| several statements in one act | 0 |
| the statement grammar refusing an act | 0 |
| a Resolve the dialect cannot hand over | 0 |

The one cause is the cheapest: a bare `Time N.` is the parser's own time, as StatementParser.Time reads it (OR-8399).
Then the Things: a THING page's head, states and own lines, and a set's thing that changes, each read as the grammar
reads a ThingSite or a ThingPart where it stands (OR-8410). Counted again:

| Kind | As values | As Kyr |
|---|---:|---:|
| Action | 189 -> 308 | 0 |
| Topic | 1884 | 0 |
| Observe | 2542 | 1 |
| Event | 32 | 0 |
| Rule | 2555 | 1 |
| Place | 4 | 0 |
| Thing | 0 -> 317 | 0 |
| Entity | 16 | 0 |
| Relation | 21 | 0 |
| Measure | 1 | 0 |

Written as Kyr, of these kinds: 438 -> 2 (the ratchet scene-values.fallbacks recorded at 2: an observation whose
condition is a slot the world fills, and one rule). Read back 121 unchanged.

The cold cost. inplace-1210 failed test/adventure-library twice on CI (30.9 s against 30 s). The in-place reading
itself is 3842 grammar matches, 0.26 s of a cold lowering of the corpus, one match each already. The rest was the
values: 2341 more conditions read whole, each made of pieces the head had already read to check them. Each condition
is now read once and kept (SceneConditions), and a line's joined conditions are made from what each piece was read as.
On a fresh parse store, the spec takes 10.0-10.2 s on base, 10.9-11.1 s on inplace-1210 and 9.9-10.4 s here. On CI the
spec is bimodal whatever the branch: suite shards run their files `--parallel`, so it took 15.5-16.2 s on two runs and
27.3-29.6 s on four others. inplace-1210's 30.9 s was its slow mode plus 8%, not a doubling.

And a differential oracle over the whole corpus (test/scene-values-corpus; `scene-values.ts --differences`): every
script lowered with its values and as their Kyr, both parsed, fact for fact. It found OR-8406 on main: 121 rows whose
phrase's Give the values counted in gifts where the Kyr hands it over. It also found OR-8407 (two scripts that were all
values placed by the first one). Columns are read apart (OR-8408, wanted).

## Persons as values: the design (persons-1210, OR-8413)

**What the parser makes of a Person.** It makes one field, `person`: `PersonParser.person` reads the head (id, name,
where) and folds each part's own field into a Person. Each part is one action of the parser's: `Ancestry elf.` is
`raceId`, `Pronouns she.` is a haunt `pron_she`, `Manner proud.` is a haunt `manner_proud`, `Greets "…"` is words of
the kind Greets, `Arrives at x when …` is an arrival, `Role "…" when …` is a role while it holds. The fold also makes
the person's states and changes (a ThingSpec), their manner list and the fields they authored.

**What depends on the vocabulary.** None of the parse does. What the vocabulary holds is read later, where the field
is declared into a module (`PersonParser.declare(context, module, value)`). That is where the facts are asserted that
`pron_she` and `manner_proud` are their pronouns and manner, which the canon's vocabulary must hold. It is also where
an entity is made of each of their words (`moll_greeting`), and where their stock is checked against the vocabulary's
kinds (`context.kind`). A value runs through that same declaration, so the vocabulary is read where it always was.

**How a value carries it, without text.** Each part's field is made once, by one function (`PersonFields`), and the
parser's actions call it. A scene's cast (`## Cast`: `two midden rats of the second level; they; grim; keeps the
yard`) and a persona's keys make the same fields from the author's words. An author's own lines on a PERSON page
(`Pronouns he. Manner stoic.`) are each read where they stand as a PersonPart (StatementsInPlace.each: the line is cut
after each full stop outside a quotation). The sections a page tells (GREETS, AGAIN:, FAREWELL: …) are made as their
words. The Person is folded as the parser folds one (`PersonParser.made`, which `PersonParser.person` now calls). What
the cast says only at the start (`yields`, `worth 20 experience`, `beside`) is an `Initially` of values. A Kyr twin is
written from the same words for inspection and the differential harness, and is never parsed in play.

**Built.** All 810 of the corpus's Persons are now values, and none is written as Kyr. Read back 121 -> 119
(kyr-lang 44 -> 42, ratchet lowered). The corpus oracle (test/scene-values-corpus-1 to -4) still finds 0
differences. test/small/scene-values has a fragment with a cast of two, a PERSON page with several parts to a line
and its sections, and a persona; it compares them fact for fact. test/small/scene-diagnostics places a fault in a
PERSON page's own line at that line.

## The country's writers, by what they write as text (values-1214, OR-8360)

The owner, 14 December: "getting rid of generated Kyr in the runtime would be good if only to enable authors to make
experiences as connected and powerful as the deepworks". The quality gate's measure (scripts/quality/generated-text.ts,
the declarations a world's start on s0 writes as Kyr text and parses back) was 3 796 of 11 011 on the base (6e4eee000).
Why each family was text, and what moved it:

| Cause | Families | Fix | On s0 |
|---|---|---|---:|
| A template line holding several declarations (`Relation a(group). Relation b(group).`, the word's `Initially Assert knows(…). Initially Assert testimony(…).`) failed the shape layer's spans, and its whole section was written as text | the woods, the waterside's pleasures, the ties, the undertown, the deep's company, the astray | TemplateShapes groups the declarations that share lines, filled together or not at all; DeclaredLines.several writes them as the one line they were (the first carries the Kyr, the rest are joined to it), so every line after keeps its number | 3 796 -> 3 152 |
| Code that wrote Kyr in strings | RegionGrowth's stands and crops, RegionZones' paths and its pairs straight across, RegionGates' ways into the provinces | the parser's field or element for each line, its line beside it (as TractValues); ModuleSource.sharing for two facts on one line, ModuleSource.set for an initial value | -> 2 009, then 607 -> 297 |
| A module filled with KyrTemplates.fill, never ModuleSource | ScenarioWord (each placed story's word, 875 declarations) and the first town's window table | declared from the template's shapes; the word's file parted with its values beside it (word.kyr.ir.json, named by its manifest) for the assembler, a renewal and a lazy unit alike | -> 1 134 |
| A Relation was "read with the module's fields" so that a fault in its types was said at its column | every template's relations | filled from the shape like any declaration, its fault said by its generator as every value's is | -> 739 |
| A word of Kyr's (outdoors, stair) or a time the parser counts in watches cannot be a hole | the deep's rooms and ways | put in as they are (`{!air}`, `{!kind}`, `{!minutes}`): a shape for each such word or time | -> 607 |

One hazard found on the way: a declaration that keeps where it was written (a Riddle's span, for its semantic record)
filled from its holed reading kept the template's line and column. Such a declaration is now always read where it is.

**Proof.** Two checks, each on s0 and the generated-ir corpus (a1, kite, thorn, wren, kahitude, mere, ember, iscoed):
each world begun on the branch is byte for byte the same campaign module and the same canonical game as on the base,
and each begun with the values written as their Kyr (ModuleSource.asText) is the same as with the values. No trace
moved.

**What is left: 297**, of which 52 are a country's own kinds (`Kind … is treasure …`, read before anything else the
module declares, by design), and the rest the reference town's own lines and the settlement writer's (region.kyr's
head, its places, people and facts), the deep's few, origin.kyr (40, a prologue filled as text) and arrival.kyr (11).
Those are the next cuts, by file, with a writer each.

Parsed at a fresh start (scripts/performance/fresh-start.ts rounds, against the base): s0 546 -> 219 KB, a1 641 -> 139
KB. The start's time moved by less than this machine's noise (warm s0, six interleaved runs each: medians about 4.7 s
here and 4.5 s on the base, the spread 4.1-9.1 s).

**Main went red, and why the proof missed it (14 December, night).** The branch landed and was reverted (def61f331):
four specs failed in CI, and three more in the night's lanes. None was the game: on a1 the campaign module and
the canonical game are byte for byte main's (the worktree's path aside), the green's stands and crops among them.
Each was a reader of the writers' words:

- test/natural-history, test/bestiary and test/community matched `RegionGrowth.lines` with regexes for its Kyr
  (`Thing … is scenery`, `Item …_1 "…" is herbs`), and found a value's line in its place;
- test/stock-opening-off read the country's files as text, and the company's line (` at s1_green.`), now a value
  of the company's template, stood beside its file, not in it;
- test/small/declaration-shapes counted the shapes known after two countries, a count that included whatever the
  parse store had kept from earlier runs: 193 or more on a warm machine, 90 in CI's shard, 30 cold.

The proof compared what the game is made of, never what is read of the words, and the branch's own run took the
specs reached by the writers only in part: the lazy placements', renewal's and the kept country's, not natural
history or stock-opening-off (CI's push lane), nor the bestiary or community (the night's); declaration-shapes passed
on a warm store. Mended: the readers read the words as Kyr (ModuleSource.text for a
writer's lines, ModuleSource.whole for a file and what was declared beside it); declaration-shapes reads cold, its
store set aside and no shape known before its first country (cold: 30 known and 50 filled, where the base had 281
and 1 617). The proof gains a third check, test/small/writers-words, on the push lane: a country's files read whole
are the files written as text, byte for byte; each writer's lines that hold values, read as Kyr, are its lines
written as text; and no spec reads such a writer's lines but as Kyr. The specs of the writers touched (natural
history, the bestiary, community, the wild country, stock-opening-off, the kept country, the lazy placements,
renewal, growth, the word's leads, the hidden way, composition and the drawn replay) are run before such a branch
lands, not left to the night.
