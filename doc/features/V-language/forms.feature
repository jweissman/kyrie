# V. Language › Kyr and Deem.
# A capability of the feature map (doc/architecture/feature-map.json): its words, then its proof. A met
# scenario names the spec that proves it (Spec, In, Test); a wanted one says what we add and how
# (doc/architecture/registers.md). Run: bun scripts/features.ts run <this file's name>.
Feature: Authoring forms and their lint

  Scenario: An aim the page cannot lead by is advised by the lint
    Spec: test/small/aim-target-lint.test.ts
    In: an aim the page can lead by
    Test: is advised where it is about a fact alone, and not where it names someone or somewhere

  Scenario: A module that settles plays the same turn however its files are ordered (OR-8077, OR-8052)
    Spec: test/small/rule-fixed-point.test.ts
    In: a module of two files, in either order
    Test: plays the same turn either way where the module settles, said in a file without rules

  Scenario: A name holding a comma is raised quoted and lowered whole (OR-7827, OR-7833)
    Spec: test/small/scene-raise-shapes.test.ts
    In: the raise writes what its lowering reads
    Test: a thing or a person whose name holds a comma, quoted (OR-7827, OR-7833)

  Scenario: A person's or thing's name is never read as a guard (OR-7833)
    Spec: test/small/scene-raise-shapes.test.ts
    In: the raise writes what its lowering reads
    Test: a name is words, never a guard: a thing "with cold air under it" names no one it is with (OR-7833)

  Scenario: A topic put once only is raised as [once only] and lowered to it (OR-7828)
    Spec: test/small/scene-raise-shapes.test.ts
    In: the raise writes what its lowering reads
    Test: a topic put once only keeps it as its guard, and lowers to it (OR-7828)

  Scenario: A script's Give of a catalog item binds to the setting's kind (OR-7829)
    Spec: test/small/scene-raise-shapes.test.ts
    In: a Give of a catalog item binds (OR-7829)
    Test: to the kind the setting knows, where no module declares it

  Scenario: A script naming an ability of the setting where a fact is binds to it
    Spec: test/small/scene-raise-shapes.test.ts
    In: a Give of a catalog item binds (OR-7829)
    Test: and an ability the setting has, where a fact names it (Assert teaches(kestrel, hide))

  Scenario: A script naming a person's member entity binds to the person
    Spec: test/small/scene-raise-shapes.test.ts
    In: a script names the member a person of its module makes
    Test: as member_<id>_person, where the module declares that person

  Scenario: The adit is its script alone, its knot, things and risks in words (OR-7825, OR-9162)
    Spec: test/small/opening-scene.test.ts
    In: an opening in scene form
    Test: reads the adit as its script alone: its knot, its things and its risks in words, no Kyr beside it

  Scenario: Every act, beat and line the adit tells names its script line (OR-9162)
    Spec: test/small/opening-scene.test.ts
    In: an opening in scene form
    Test: names the script line of every act, beat and line the adit tells, and lints as the world fills it

  Scenario: A member the player picks put at risk, and an item of the catalog's kind, in the script's words (OR-9162)
    Spec: test/small/scene-risks.test.ts
    In: the adit's three statements, in the script dialect
    Test: lowers a risk to an act that takes one of the company, its hazard declared where it is written

  Scenario: A question theirs to put and its answers, a hoist, a harm and what holds from the start, in the script's words (OR-11080)
    Spec: test/small/scene-questions.test.ts
    In: a question put, in the script dialect
    Test: lowers the question, its answers, the hoist, the harm and what holds from the start

  Scenario: A risk mis-said or beside a check, and a thing's line no word reads, refused at the script's line (OR-9162)
    Spec: test/small/scene-risks.test.ts
    In: the adit's three statements, in the script dialect
    Test: refuses a risk mis-said, or beside a check, and a thing's line it cannot read, at the script's line

  Scenario: The member picked goes first, and bread and cheese is eaten, not used (OR-9162)
    Spec: test/small/scene-risks.test.ts
    In: the adit's three statements, in the script dialect
    Test: plays them: the member picked goes first, and the bread is eaten, not used

  Scenario: An item of a kind the catalog does not hold is refused as the module is made (OR-9162)
    Spec: test/small/scene-risks.test.ts
    In: the adit's three statements, in the script dialect
    Test: refuses an item of a kind the catalog does not hold, as the module is made

  @OR-1370 @P1 @requirement
  Scenario: A reference in the symbol table has only its containing declaration's position, not the…
    Wanted: A reference in the symbol table has only its containing declaration's position, not the identifier's own
      source span; generated references also need source mapping or an explicit no-authored-span origin | split from
      OR-700, 27 Nov: the first table records declaration spans while its reference walker is built from lowered IR
    How: the first-slice relation, kind and verb lowering references now carry exact whole/chunked/cached source
      spans; remaining acceptance is complete authored-reference provenance and explicit generator provenance
    When: M22, maturity
    Status: closed (8 Dec, record-1214, on its authored half; OR-7951): a reference the table walks is placed at its own
      identifier, not its declaration: a relation's call and each argument through whole, chunked and cached parses
      (test/small/kyr-symbol-table), an unresolved one reported there, `done(<act>)` at its own column
      (packages/kyr-lang/test/action-once, 95894fc00), and a script's reference at its authored line through the
      lowering (SymbolSource.lowered; test/small/script-binding). The remainder held elsewhere: a generated
      reference's origin, explicit where no author wrote it, by OR-8067 (one generated family through the binder); the
      spans of the reference families the walker does not yet inventory by OR-7968 (Action and Topic) and OR-8068 (the
      families after them) · before: open (27 Nov)
    Spec: test/small/kyr-symbol-table.test.ts
    In: the installation symbol table
    Test: keeps exact relation parameter positions through whole, chunked and cached parses

  @OR-1371 @P1 @requirement
  Scenario: The symbol table's reference walker does not yet inventory every name-bearing field or bind…
    Wanted: The symbol table's reference walker does not yet inventory every name-bearing field or bind every name to
      a declaration identity: imports are absent, and catalog/language names are status-only external bindings | split
      from OR-700, 27 Nov: prototype coverage is limited to common lowered calls, arguments, action uses and type
      signatures
    How: real manifest relation/measure imports and re-exports now bind identity and the slice rejects mismatched
      identities; remaining acceptance is complete grammar/lowering inventory, external provenance and corpus parity
    When: M22, maturity
    Status: closed (8 Dec, record-1214, on its imports; OR-7951): a manifest's relation and measure imports bind to the
      declaration of the installation named, through a re-export, and a mismatched, cyclic or equally spelled but
      distinct import is refused rather than bound to a local stand-in (test/small/kyr-symbol-table); a script's names
      bind within the canon its manifest names, catalog kinds and the setting's abilities among them (OR-7448, OR-7829;
      test/small/script-binding, test/small/scene-raise-shapes). The remainder (every name-bearing field of the grammar
      and its lowerings inventoried, catalog and language names bound with their external origin, the corpus at
      parity) is OR-8068's, one declaration family at a time, after OR-7968's Action and Topic · before: open (27 Nov)
    Spec: test/small/kyr-symbol-table.test.ts
    In: the installation symbol table
    Test: binds an imported relation to the specified installed declaration, through a re-export

  @OR-700 @P1 @requirement
  Scenario: Kyr's compiler as binding authority
    Wanted: Kyr's compiler as binding authority: every declaration and reference has one identity, kind, declaring
      module and source span; compiler, composition and lint consume it under a required explicit catalog context.
      Lint findings retain parity and spans; no regex dependency discovery, ambient fallback or compile-time
      regression. Research/prototype: doc/architecture/kyr-symbol-table-design.md | the owner, 26 Nov: commissioned
      symbol-table spike; implementation follows compilation-context slices 0–3
    When: M22, maturity
    Status: closed (8 Dec, record-1214, on its first slice; OR-7951): the installation symbol table
      (packages/kyr-lang/src/symbol-table.ts, 591148380 and after) gives each authored declaration one identity, its
      namespace, declaring unit, signature and span, read from the catalog context it is given; it binds each reference
      it walks or reports it unresolved at its identifier, keeps installations apart, prefers a module's declaration
      and reports its collision with the shared rules, and keeps the twins lint's findings exactly
      (test/small/kyr-symbol-table); an act's one identity answered for `done(<act>)` (packages/kyr-lang/test/
      action-once); the bind held by the experience gate (quality `bind`, local 8.1 ms;
      doc/architecture/perf/language-budgets-1205.md). The remainder held elsewhere: a reference's own span (OR-1370,
      closed on its authored half), every name-bearing field (OR-1371, closed on its imports), and the binding made
      authoritative, carried into the conformed module and read by the runtime without a name looked up again
      (OR-7968, Action and Topic; OR-8068, the families after them) · before: open (26 Nov)
    Spec: test/small/kyr-symbol-table.test.ts
    In: the installation symbol table
    Test: binds a reference to a declaration in another module

  @OR-8065 @P2 @requirement
  Scenario: A module's phases told apart by type
    Wanted: a module's phases declared as views without rewriting its storage: a parsed unit, a bound unit and a
      conformed module distinct types, an installed instance apart from a campaign's, each function taking the
      narrowest it needs, nothing added to what is serialized | the language track's gate 3, phase views (the external
      architecture review of 5 December; the analyst's consolidated audit of 2 December, Resolution 6.2:
      packages/kyr-lang/doc/reviews/kyr-lang-consolidated-audit-and-resolutions-2026-12-02.md (archived: docs-prune-2026-12-28)),
      filed by OR-7951
    When: M22-beta, Instruments
    Status: closed (8 Dec, record-1214, on f526d3ed7 of 4 Dec): ModulePhases (packages/kyr-lang/src/module-phases.ts)
      brands ParsedUnit, BoundUnit and ConformedModule, a fresh and a cached parse are each a ConformedModule
      serialized as the whole parse is, and ModuleInstallations.populate takes only an InstalledInstance
      (test/small/install-batched). The views are nominal, as the resolution asked first: a bound unit's references are
      not yet resolved into it, and a conformed module is a branded Module; making them real is OR-7968
    Spec: test/small/declaration-parses.test.ts
    In: a module parsed a declaration at a time
    Test: keeps phase types distinct without adding serialized fields

  @ST-08 @P1 @requirement
  Scenario: The adventure-structure brief (the owner, 17 November
    Wanted: The adventure-structure brief (the owner, 17 November; mission-22/adventure-structure-brief.md): a
      journey-review artifact (Phase A: a played opening read chronologically, each step's before scene, offer,
      choice, event, after scene, state delta and source provenance), then a bounded Story/Incident/Beat block in Kyr
      (Phase B) and DRAMA-01..05 as evidence findings; with ST-05's story form, one author-facing contract
    Status: open · progress (18 Nov)
    How: Phase A done. `bin/kyrie review` (record, replay, step, render) (src/cli/journey-review.ts) keeps
      JourneyReviewV1, and the reference route is cold play 6's 43 lines recorded live at f4daf813
      (doc/architecture/mission-22/review/drove-opening). It keeps every scene, offer, choice, event and delta. Each world change is
      put down to its act, rule, person, perception or the clock, and each line to its maker, known exactly from the
      engine's own records or else unknown. Narration: 91% of words exact, 7% producer only, 2% unknown (four
      ActionFeedback event lines). Choices: 72% exact, 28% producer only, none unknown. The §14 answers are in
      mission-22/review/README.md (test/journey-review). Phase B (Story/Incident/Beat) not begun
    When: M22, lead

  @AU-57 @P2 @direction
  Scenario: What an author of a craft could not say in Kyr (The Eel Bell, a bell cast, tuned and hung)
    Wanted: What an author of a craft could not say in Kyr (The Eel Bell, a bell cast, tuned and hung): no effect that
      depends on a condition (`If`/`When` in On success), so each outcome of the pour became a ladder of exclusive
      rules over a measure; a `Result … when` chooses words only, never an effect; measures cannot go below nothing
      (the alloy kept as 20 + 3·tin − copper); a fate that must fire before an ending needs a query hours earlier (no
      `before ending`); a thing needing two of something needs three states; and no form for a craft batch
      (ingredients, a test of the recipe, a result) that metal-working, brewing and baking could share (with PV-01's
      recipes). Kyr's few strong concepts (AGENTS.md): each weighed against what it would replace, proved on The Eel
      Bell, before any is added | The Eel Bell's friction (doc/adventures/the-eel-bell/friction.md (archived: docs-compact-2026-12-28),
      adventure/the-eel-bell, 23 November), checked against main by the lead, 24 November
    Status: open (24 Nov)
    How: direction; its first ask, a change that depends on a condition (`If` in On success), is answered by OR-1333's
      first slice (28 Nov: `If <condition>, <change>.`, test/small/if-in-consequences); the rest stand
    When: M22-beta, authoring, Kyr

  @OR-1105 @P2 @requirement
  Scenario: Slice 7: the round trip
    Wanted: Slice 7: the round trip: the effect language gains its missing modifiers (L4: half on a resisted save,
      remove by pattern, a trait filter, a weapon attack, half on a save first: 339 of 411) and a printer, the hand
      catalog written as sentences, the handbook and lint printing Kyr for every ability |
      doc/design/research-abilities-and-the-world-2026-11-26.md (archived: docs-prune-2026-12-28), with the owner's
      answers, 26 November
    Status: open (26 Nov)
    How: language (L4)
    When: M22-beta, Instruments

  @OR-2156 @P2 @requirement
  Scenario: The levels interoperate through strings, and the smaller depends on the larger
    Wanted: The levels interoperate through strings, and the smaller depends on the larger: a World item's ability is
      a string literal (`using "Heal (2d4) health to ally."`) matched later by the other grammar, unchecked by World's
      compiler, and Effect Kyr inherits World Kyr (KyrAbilities <: Kyr) | the owner, 28 November
      (doc/design/direction-2026-11-28-two-kyrs.md)
    How: acceptance: the grammars base first (KyrCore, Effect on it, World on Effect) with their recipes and
      KyrQuick's parity, every module and catalog compiling to the same result as before; World's act slots (an item's
      using, an On body, a rule's consequence) parse Effect in place, with one symbol table; lint fails an effect
      string in a .kyr; the catalogs stay strings compiled at ingest
    When: M22-beta, Instruments
    Status: closed (29 Nov, final-1129, on its layering; the interoperation is OR-2231): the grammars stand base first,
      each on the one below and naming none above: KyrCore (names, literals, the Deem slot, typed parameters:
      packages/kyr-lang/src/KyrCore.ohm), KyrEffect on it (once Abilities.ohm, `KyrAbilities <: Kyr`), Kyr (World) on
      KyrEffect, KyrQuick on Kyr at parity (test/small/kyr-quick), Mercy on World; the recipes made as one namespace,
      each holding those beneath it and starting from its own whole text (packages/kyr-lang/scripts/grammar-recipes.ts); every module of
      data/ and every effect sentence of the catalogs, 961 texts, makes what it made on main before
      (test/kyr-corpus-digest, scripts/kyr-corpus-digest.ts)
    Spec: packages/kyr-lang/test/grammar-recipes.test.ts
    In: the grammars loaded from their recipes
    Test: stand base first, each on the one below and knowing none above

  @OR-2231 @P2 @requirement
  Scenario: World's act slots still read an effect as a string
    Wanted: World's act slots still read an effect as a string: an item's `using "Heal (2d4) health to ally."`, a
      hazard's effect and the other slots are matched later by KyrEffect, unchecked by World's compiler, though World
      now stands on Effect (OR-2156's interoperation, split from its layering) | OR-2156, 28 November
      (doc/design/direction-2026-11-28-two-kyrs.md, first steps 2)
    How: acceptance: World's act slots (an item's using, an On body, a rule's consequence, a hazard's effect) parse
      KyrEffect's production in place, in one pass, its verbs and targets resolved against the one symbol table; lint
      fails an effect string in a .kyr; the catalogs stay strings compiled at ingest by the same production; every
      module and catalog makes what it made before (test/kyr-corpus-digest)
    When: M22-beta, Instruments
    Status: closed (29 Nov, lang-3f-1129): a hazard's `means { … }` and a kind's `using { … }` read KyrEffect's own
      Program in place as the module is read, its verbs among the module's, refused at its line; `bin/kyrie
      lint` refuses an effect written as a string in a .kyr; the corpus's 177 (176 hazards, the adit's bread and cheese)
      in 100 files written in place, all 865 modules making the same with source positions set aside; the .kyrt
      templates, a generator's text and the catalogs stay strings
    Spec: test/small/effect-in-place.test.ts
    In: Effect Kyr in a hazard's means and an item's use
    Test: makes what the string made

  @OR-2351 @P2 @requirement
  Scenario: Learning and promising are not checked against what they write
    Wanted: Learning and promising are not checked against what they write: a successful learn or teach that changes
      no repertoire or knowledge, and an NPC's "I will" that makes no promise or intention, acts at once in the future
      tense, or is not marked as talk | an external review shared by the owner, 29 November
      (doc/architecture/mission-22/beta/review-2026-11-29-fiction.md)
    How: acceptance: two lints in bin/kyrie lint, their counts over the corpus held as ratchets that only fall
    When: M22-beta, World
    Status: closed (29 Nov, lang-4-1129, landed with the language batch): src/cli/claim-lint.ts, two lints told by
      bin/kyrie lint as advice at the act: a lesson (Learn, Study, Teach) that, done, changes no repertoire or
      knowledge, and an "I will" asked for that makes no promise or intention the world keeps; over the authored
      adventures 7 lessons and 4 "I will"s, held as a ratchet that may only fall (test/claim-census,
      test/claim-census.baseline.json, CI's suite)
    Spec: test/small/claim-lint.test.ts
    In: what an act claims, against what it writes
    Test: finds a lesson that teaches nothing, and an "I will" asked for that the world does not keep

  @OR-2352 @P2 @requirement
  Scenario: No consequence census
    Wanted: No consequence census: the prose claims of an act are not compared with its settled writes. A strict mode,
      like the Atlas census, over the reference country first, classifying each claimed change as represented, shared,
      private, opaque or absent | an external review shared by the owner, 29 November
      (doc/architecture/mission-22/beta/review-2026-11-29-fiction.md)
    How: acceptance: the census over the reference country's acts, its counts by class held as a ratchet
    When: M22-beta, World
    Status: closed (1 Dec, consequence-1201): src/cli/consequence-census.ts reads each act's present-tense claims in
      the narrator's voice (quoted talk, the past and rumour claim nothing) by kind (custody, passage, capability,
      promise, bond, harm, freeing) and classes each by what the act writes: shared (the claim's own kind in the
      shared vocabulary), local (the adventure's own write that something else reads), private (a flag nothing else
      reads, or the talk's bookkeeping), opaque (resolved by the rules) or absent (words alone). Over s0, 133 claiming
      acts: 87 shared, 36 local, 9 private, 1 opaque, none absent, the reference loop's listed first
      (test/consequence-census.baseline.json); test/consequence-census holds each class below shared, by kind and in
      all, and fails at once on a new absent
    Spec: test/small/consequence-census.test.ts
    In: the consequence census
    Test: classes each act's claimed change by what it writes, and counts nothing told

  @OR-1112 @P3 @direction
  Scenario: A vessel that travels, for an author's voyage (Wet Drusilla's sand-ship
    Wanted: A vessel that travels, for an author's voyage (Wet Drusilla's sand-ship; the Dorothea's three days;
      NM-14's sea, with AU-04's named clocks and OR-781's repeating clock): a place whose rooms go with it, moving leg
      by leg on a clock from one site to the next, its ways off opened and shut where it lies, its rules heard aboard.
      Wet Drusilla wrote it as five states of a measure, four hand-set day-and-hour thresholds and a ladder on every
      way off; the engine's own journeys unfold leg by leg (the travel trust contract) but no authored place can be
      the thing that travels | doc/adventures/wetdrusilla/friction.md (archived: docs-compact-2026-12-28)
    Status: open (26 Nov)
    How: direction
    When: M22-beta, Instruments

  @OR-1113 @P3 @direction
  Scenario: A hidden measure's stages told as a quiet note when one is crossed, declared once with the…
    Wanted: A hidden measure's stages told as a quiet note when one is crossed, declared once with the measure (Wet
      Drusilla's `warmth()`, five sources and two thresholds the endings read; Over Exall's `lifted()`, three lifts of
      which two raise the whale; the same shape in Skerrow's love, Hessel's goodwill, Quittance's regard and
      Sallowfield's nerve). Each author who wanted it showed had to write a rule with words of its own for every
      threshold (both mended so at integration, 26 Nov), and one who did not leaves the player never told what the
      ending reads | doc/adventures/wetdrusilla/friction.md (archived: docs-compact-2026-12-28), doc/adventures/over-exall/friction.md (archived: docs-compact-2026-12-28)
    Status: open (26 Nov)
    How: direction
    When: M22-beta, Instruments

  @OR-1116 @P3 @direction
  Scenario: A way's own words told as it is crossed, written with the passage as a Thing's state is (Over…
    Wanted: A way's own words told as it is crossed, written with the passage as a Thing's state is (Over Exall's kite
      ride from the Windlass Field to the Lodger's back, the most wondrous way in the adventure, is told as "You leave
      the Windlass Field"; a ladder in wind, a rope bridge, a gutter over roofs). Travel unfolds leg by leg (the trust
      contract), and the words of a leg are the engine's, never the author's; an author who wants the crossing told
      must hang an Observe on its far end, which is told on every arrival, by any way |
      doc/adventures/over-exall/friction.md (archived: docs-compact-2026-12-28)
    Status: open (26 Nov)
    How: direction
    When: M22-beta, Instruments

  @OR-1212 @P3 @direction
  Scenario: For the author
    Wanted: For the author: a Rescue as one authored object: captivity, release and aftermath kept as one semantic
      thing (the Rose of Orlane's prisoners need three relations and two rules to be found, freed and moved) | The
      Rose of Orlane's friction (adventure/romance), integrated 26 November
    Status: open (26 Nov)
    How: a proposal for Kyr's semantic forms (with Occasion, Promise, Route), when the language's slices allow
    When: M22-beta, Instruments

  @OR-1213 @P3 @direction
  Scenario: For the author
    Wanted: For the author: which reader learned which spell: `Resolve teach` gives the spell to a caster and none to
      a non-caster, but the prose cannot name who learned it without parallel state | The Rose of Orlane's friction
      (adventure/romance), integrated 26 November
    Status: open (26 Nov)
    How: with OR-1097 (abilities as world writes) and the effect language's targets
    When: M22-beta, Instruments

  @OR-1215 @P3 @direction
  Scenario: For the author
    Wanted: For the author: endings that read who followed (Fate lines keyed by the company's companions and choices),
      so Dov, Ned and Cassia can close; and endings anchored to where they fire, so none is told everywhere | The
      Cradle Across the Cleave's friction (adventure/cleave; doc/adventures/cleave/friction.md (archived: docs-compact-2026-12-28)), integrated 26
      November
    Status: open (26 Nov)
    How: a Kyr proposal, with Ending's form
    When: M22-beta, Instruments

  @OR-1216 @P3 @direction
  Scenario: For the author
    Wanted: For the author: a Vigil form (stay, with named beats at hours, interrupted by a wind) and Action Results
      that vary by the clock, so a night's sitting is not one text four times | The Cradle Across the Cleave's
      friction (adventure/cleave; doc/adventures/cleave/friction.md (archived: docs-compact-2026-12-28)), integrated 26 November
    Status: open (26 Nov)
    How: a Kyr proposal; relates to OR-1200's day and the conversation's beats
    When: M22-beta, Instruments

  @OR-1339 @P3 @direction
  Scenario: A way looks the same from both its ends
    Wanted: A way looks the same from both its ends: a state line or an `opening when P "…"` is told at either end, so
      the Doorwarden "keeps the Fire Door… from his desk" on the far side, and the dust of the Room of Three Breaths
      is said from the room past it; authors write words true from either side, or make the way one-way. Wanted: a
      line `from <place>`, or told only at the near (or shut) end. Beside OR-1116 (a way's words as it is crossed) |
      doc/adventures/the-grand-tour/friction.md (archived: docs-compact-2026-12-28) 8; doc/adventures/thrume/friction.md (archived: docs-compact-2026-12-28) F6; checked against main 27
      November
    Status: open (27 Nov)
    How: direction
    When: M22-beta, Instruments

  @OR-1340 @P3 @direction
  Scenario: An observation's words cannot vary with the moment
    Wanted: An observation's words cannot vary with the moment: ObservationText is deliberately no narration language,
      so a place by day and by night, aloft and fallen, is a pair of gated Observes per place. The act's half of the
      ask is built (`Result … when`, `Otherwise … when`: ActionParts); the observation's is not, and is weighed
      against keeping Observe's text plain | doc/adventures/the-grand-tour/friction.md (archived: docs-compact-2026-12-28) 6; checked against main 27
      November
    Status: open (27 Nov)
    How: direction
    When: M22-beta, Instruments

  @OR-1341 @P3 @direction
  Scenario: No counted scene
    Wanted: No counted scene: "this happens n times, and is told when the nth does" (the Warm Wall's hatch, a bucket
      passed four times) is a counter and four rules each with its latch relation, about thirty lines and a class of
      mistakes; wanted a Beat (n of m) inside an Occasion's matters. Beside OR-1334 (an authored question) and OR-1335
      (situations with parameters) | doc/adventures/the-warm-wall/friction.md (archived: docs-compact-2026-12-28) 3; checked against main 27 November
    Status: open (27 Nov)
    How: direction
    When: M22-beta, Instruments

  @OR-1342 @P3 @direction
  Scenario: A follower who has not joined cannot be put a `travelling` topic
    Wanted: A follower who has not joined cannot be put a `travelling` topic: the topic asks travelsWith, not
      following, so Mercy or Imogen, carried along by every move (Journey's followers, built since), still has to join
      for the author's words on the road. Beside OR-1212 (a Rescue as one object) |
      doc/adventures/the-grand-tour/friction.md (archived: docs-compact-2026-12-28) 10 (its first half, followers left behind, built); checked against
      main 27 November
    Status: open (27 Nov)
    How: direction
    When: M22-beta, Instruments

  @OR-224 @P3 @direction
  Scenario: A Situation that can be done without its core resolved is not found by the lint
    Wanted: A Situation that can be done without its core resolved is not found by the lint: the adit's Done (at the
      drift's mouth) cannot hold before the prop is raised only because the drift's passage opens on it, which the
      lint does not read (AU-55's third check) | AU-55, 24 Nov
    Status: open (24 Nov)
    When: M22-beta, authoring, Kyr

  @OR-2262 @P3 @direction
  Scenario: A Topic put `once` that also latches a flag of its own (some 270 Topics are `once` with a `not…
    Wanted: A Topic put `once` that also latches a flag of its own (some 270 Topics are `once` with a `not …(party)`
      in their condition) is not counted by the kyr-modern census: taken away, its latch could make the topic's "Ask …
      again" copy offerable (WorldConstructs.recall makes one for a question that did nothing but teach), which
      changes what is offered. The census should read a Topic with what recall would make of it and count those whose
      latch changes nothing | OR-2260's remainder (28 Nov, modern-1128)
    Status: open (28 Nov)
    How: direction
    When: M22-beta, Instruments

  @OR-230 @P3 @direction
  Scenario: The Book of Faces' confessional (cleric.kyr) repeats its bookkeeping in its effects, which a…
    Wanted: The Book of Faces' confessional (cleric.kyr) repeats its bookkeeping in its effects, which a During cannot
      reach: each hearing's act writes "Increase cl_stage(p) by n. Set cl_lastnight(p) to day(clock). Retract
      cl_open(p)." in its success and its failure (23 times), for three penitents heard one stage a night (27 stage
      guards, in groups of two to five); a form for a hearing that advances a stage a night, lowered to those three
      effects, would remove them (the contrast to OR-225) | OR-225, 24 Nov
    Status: open (24 Nov)
    When: M22-beta, authoring, Kyr

  @OR-2353 @P3 @requirement
  Scenario: The planes' prose asserts laws of place (crushing weight, no ground, warmth as strength) that…
    Wanted: The planes' prose asserts laws of place (crushing weight, no ground, warmth as strength) that hold only in
      combat, and some endings narrate world-scale changes their aftermath does not write: each made real or reworded
      as told | an external review shared by the owner, 29 November
      (doc/architecture/mission-22/beta/review-2026-11-29-fiction.md)
    Status: open (29 Nov)
    How: acceptance: each plane's laws real or reworded; an endings lint reporting narrated changes not represented
    When: M22-gamma, World

  @OR-2364 @P3 @requirement
  Scenario: No census counts the private flags that stand in for changes to the world (the fiction…
    Wanted: No census counts the private flags that stand in for changes to the world (the fiction review's level 1):
      `kyrie stats` says "no census yet" where it would show them | the stats-1128 builder, 29 November (the owner's
      ask for `kyrie stats`'s derived figures)
    Status: open (29 Nov)
    How: acceptance: a census over the authored adventures of facts an act asserts that only its own work's later acts
      read and that change nothing perceivable (no observation, place, person or rule reads them), counted per work
      and read by `kyrie stats` beside the inert acts
    When: M22-beta, World

  @OR-2366 @P3 @requirement
  Scenario: `kyrie stats` compiles every campaign before its cache is warm
    Wanted: `kyrie stats` compiles every campaign before its cache is warm: 37 s and 1.6 GB resident for the 42
      adventures on the WSL laptop (under a second after), where the counts it needs are the modules' own declarations
      | the stats-1128 builder, 29 November
    Status: open (29 Nov)
    How: acceptance: a cold `bin/kyrie stats` under ten seconds and a few hundred MB, from the parsed declarations
      (the parse store) rather than whole compiled campaigns, its counts unchanged (test/small/corpus-counts)
    When: M22-beta, Instruments

  @OR-522 @P3 @direction
  Scenario: data/ has nineteen top-level folders, read by literal paths
    Wanted: data/ has nineteen top-level folders, read by literal paths; for beta an inventory of each folder's
      readers, logical identities and provenance in place of paths (mission-22/beta/data-layout.md), so that gamma's
      move to settings/ and scenarios/ is mechanical | the owner, 24 and 25 Nov; the third review
    Status: open (25 Nov)
    When: M22-beta, data

  @OR-2461 @P2 @direction
  Scenario: Mercy as an ontology and a macro language beside its commands…
    Wanted: Mercy as an ontology and a macro language beside its commands (doc/design/direction-2026-11-29-mercy.md):
      a setting declares its forms of declaration with typed fields (a kind and what it is worth, an Atlas aspect and
      its tone, a resource and its bounds) and its modules write instances of them in one generic production, so the
      grammar and the language's Vocabulary port carry no setting word (LocalKind's worth, weighing, using; Species'
      tame) and the engine reads the installed ontology by form, not Canon; and a macro writes a repeated shape of
      World Kyr once, its holes typed, its names made from each use's id, every declaration it expands traced to its
      use. Its proving cases: the Atlas's aspects declared as data, and a repeated shape of the corpus as one macro
      (the census chose the calling voices over Gosse's scene ladder: 155 uses against 5) | the owner, 29 November
      ("an ontology language (define new measures and kinds) but also macros"), lang-8-1129
    Status: open (29 Nov, lang-8-1129)
    How: a direction; the first proving case wired (lang-30-1129): the Atlas's tones, words and precedence declared
      in data/rules/atlas.mercy (Mercy.ohm's OntologyText, MercyOntologies), given by the setting
      (PresentationResources.atlas) and read by Emphasis, which keeps no table of them and TypeScript no type of an
      aspect or a tone; every reading the same (test/small/mercy-ontology). The second built
      (lang-14-1129, OR-2600): the calling voices written once as Mercy macros (data/rules/voices.mercy) and used from
      World (`Use … as <id>.`), 134 of the corpus's 155, every module the same. Next: World's generic instance
      production and the first setting word moved out of the grammar
    When: M22-beta, Instruments

  Scenario: The Atlas is the setting's, declared in Mercy, and every client draws by it
    Spec: test/small/mercy-ontology.test.ts
    In: an ontology in Mercy
    Test: declares the Atlas Emphasis draws by, as its tables had been

  Scenario: An act at a place says its guard once
    Spec: test/small/act-place.test.ts
    In: an act at a place
    Test: is the act its guard written out makes

  Scenario: The aspects' signs and a perception's reach are the Atlas's, declared in Mercy
    Spec: test/small/mercy-ontology.test.ts
    In: an ontology in Mercy
    Test: declares the aspects' signs and how far off each is perceived, as their tables had been

  @OR-2629 @P2 @requirement
  Scenario: The ability language cannot say a blow
    Wanted: The ability language cannot say a blow: a weapon's attack, or one with the body's own weapon at a bonus
      (Blade and bite's bite at −2), is a typed effect of the catalog and no sentence of Kyr's, so an ancestry's
      technique is not yet written in Kyr | OR-2628's closing, 29 November (lizardfolk-1129)
    Status: open (29 Nov)
    How: acceptance: a verb for a blow (Strike {target} with {weapon} at {bonus}) that prints and parses back, Blade
      and bite written with it, the abilities' census one sentence the more
    When: M23, language

  @OR-2633 @P2 @requirement
  Scenario: A tongue read beyond words in a fight
    Wanted: A tongue read beyond words in a fight: an inscription is read by one who knows its tongue (Comprehend
      Languages maps to the lore capability, not to a tongue), the mystic's mindlink reads a tongue (OR-2446), talk
      with someone of another tongue is curt, and the barrow has no kobolds to speak Draconic to | OR-2632's closing,
      29 November (lizardfolk-1129)
    Status: open (29 Nov)
    How: acceptance: an inscription in Draconic read by a lizardfolk and not by a human; Comprehend Languages giving a
      tongue for its hours; the mindlink reading the tongues it links; a kobold band in the barrow's deep, parleyed with
      by a lizardfolk companion (pinned there, beside the fight-level pin)
    When: M23, language

  Scenario: Graduated depth: the manual's first chapter grows the hello-world's door into a cell with a choice, each command running as it says
    Spec: packages/kyr-lang/test/kyr-tutorial.test.ts
    Test: gives commands that run as it says: the door and the cell out, each to its goal
    Sources: the owner, 29 Nov (doc/design/direction-2026-11-29-negative-space.md (archived: docs-prune-2026-12-28)),
      Platform › Authoring (Writing
      Rules, Situations, and Worlds That Compose): "Graduated depth: simple to start, rich to layer"
    Note: crosses V generation

  @AU-09 @P2 @requirement
  Scenario: Structure, namespaces and diagnostics: state names share the module namespace; a module's kinds…
    Wanted: Structure, namespaces and diagnostics: state names share the module namespace; a module's kinds and
      techniques share the catalog's; no Exports; clause order; negative grid coordinates; doors shutting at both
      ends; crowd size and level containment; conflicting placements unlinted; misleading loader and explorer
      messages; lint gaps; ending coverage; runtime errors name the rule, not the line
    Status: open (19 Nov, re-checked): a grab-bag of structure and diagnostics gaps; Kyr.ohm still has no Exports;
      each wants its own row and check, not split in this pass; seen again in A Voice for Hexworth's friction,
      adventure/hexworth, 20 November, difficulty 5: `burn` and `fuel` are reserved by the shared rules and the canon;
      lint said so, and a prefix convention for an adventure's own names would have saved the rename
    Sources: AUT-07, WPC-14, WPC-X04, UNT-243, QTC-A04, UNT-206, UNT-207, M19-196, LOR-16, BOF-11, BOF-16, M19-259,
      M19-260, TTN-02, UNT-211, UNT-228
    Note: moved from the buglist (29 Nov, map-1129): 29 Nov, map-1129: a grab-bag of structure and diagnostics wishes
      for Kyr (Exports, namespaces, lint gaps), each wanting its own row; a defect found among them is filed on its
      own
    When: M21, lead

  @AU-15 @P2 @requirement
  Scenario: About 200 legacy objectives without `toward` still rely on inference from their words
    Wanted: About 200 legacy objectives without `toward` still rely on inference from their words
    Status: open (8 Dec, record-1214, re-counted): of 406 Objective lines in data/, 258 say toward on the line (grep
      by line), so about 150 still rely on inference · before: open (19 Nov, re-checked): of 293 Objective lines in
      data, 162 say toward on the line (grep by line, 19 Nov), so about 130 still rely on inference, down from about
      200
    Sources: M19 closure §1, M19-225, opening-brief backlog
    Note: moved from the buglist (29 Nov, map-1129): 29 Nov, map-1129: a migration of legacy objectives to `toward`,
      about 130 left; inference still reads them, nothing a player meets broken
    When: M21, lead

  @AU-16 @P3 @direction
  Scenario: Calling and ancestry data: a dwarf thief refused only after load; halflings not playable; the…
    Wanted: Calling and ancestry data: a dwarf thief refused only after load; halflings not playable; the Wrong Boat's
      coin tuned to its shipped party
    Status: open (19 Nov, the owner's ruling, 19 Nov): first establish whether halflings' unplayability is a
      deliberate setting restriction or an inherited implementation choice (Orsino's); a people in the catalog is not
      thereby playable; if playable is right, a bounded SRD slice after the opportunity work
    Sources: M19-266, M19-267
    Note: moved from the buglist (29 Nov, map-1129): 29 Nov, map-1129: the owner's ruling (19 Nov) asks first whether
      halflings' unplayability is deliberate: a direction to settle, not a defect
    When: later, lead

  Scenario: A riddle put by someone is one authored form, lowered to what a hand wrote
    Spec: test/small/riddle-lowered.test.ts
    In: a riddle put by someone
    Test: leaves the same history as the hand-written form, answered wrong and then again, or right
    Sources: BRIEF §6 (the transition IR's first authoring proof); the shrine-keeper's rite in the first hour's old
      woods, its hand-written form kept as the oracle (test/fixtures/riddle/rite-by-hand.kyrt)

  @OR-4917 @P3 @requirement
  Scenario: An aim reads a riddle's states by name, not its lowered flags
    Spec: test/small/riddle-lowered.test.ts
    In: a riddle put by someone
    Test: is read by its phase in an aim, which holds as the aim over its flags held
    Status: closed (1 Dec, lang3-1201): an Objective's condition may name a declaration's phase, `{t}_rite(put)` (the
      riddle at its phase put: asked, and not yet answered), lowered as the module is made to that phase's condition as
      its record says it (RecordPhases, over SemanticRecord.phases). The old woods' {t}_wood_answer is written
      `{t}_rite(put) and not knows(party, {t}_wood_door)`: no author names {t}_rite_put or {t}_rite_doubted now; it
      holds as the hand-written aim over those flags held, asked, answered wrong and answered right
    When: M22-beta, Instruments

  @OR-4918 @P3 @requirement
  Scenario: The Riddle form lowers through the transition IR's own steps, not to Operators beside it
    Spec: test/small/riddle-lowered.test.ts
    In: a riddle put by someone
    Test: lowers its acts to the transition IR's own steps, the recall a choice of means
    Status: closed (1 Dec, lang3-1201): a Riddle's acts are transitions (Riddles.acts): the question, its answers and
      the again writes, the recall one transition of two means (resolved by its check, or otherwise; Transitions.resolved),
      each with what its declaration offers (Offer: speaker, words, topic, cost and time; ground-up-kyr.md §16 decision
      5); the Operators the host runs are made from them (Transitions.operator, the inverse of ofOperator, which now reads
      a resolved act as the same choice), and the record keeps them (SemanticRecord.transitions). A check in a means is
      the host's to make (TransitionContext.check), refused by name without one. Replay equality with the hand-written
      oracle held (the module equal, the histories equal); the reference runs the recall by a check either way
    When: M22-beta, Instruments

  @OR-4921 @P3 @requirement
  Scenario: The host offers and commits a family of its acts by the transition IR's lifecycle, not by an Operator
    Spec: test/small/host-transitions.test.ts
    In: the host running a family of its acts through the transition IR
    Test: commits each by its transition, to the world its Operator made
    Status: closed (1 Dec, lang4-1201): the change of a thing by one of its own changes (data/rules/passages.kyr's
      change_thing: the counterweight levered free, a latch lifted) is offered by its transition's plan (ground,
      require, resolve, plan, admit: Transitions.available) and committed by its commit (Transitions.plan and commit),
      not by its Operator's Requires tested and its On success applied (HostTransitions, read by Operators.grounded and
      one and by Campaign.apply). Its Operator is kept for what the act offers (its words, time and cost). The oracle,
      the Operator's path run beside it at every offer and commit, held over the golden walk
      (test/host-transitions-golden: 87 offers and one commit compared) and on a tiny world; no slower measured
      (ground-up-kyr.md §19, step 8; success criteria 1 and 6)
    When: M22-beta, Instruments

  @OR-4922 @P3 @requirement
  Scenario: A command, an internal command and an authored invocation of an act are one invocation identity
    Spec: test/small/command-invocation.test.ts
    In: one invocation identity for a command, an internal command and an authored invocation
    Test: is the same invocation, and the same act, whoever sends it
    Status: closed (1 Dec, lang4-1201): for the family the host runs through the IR (change_thing), the page's row, a
      runner's line and an invocation an author writes (a Mercy act naming the transition and its arguments in its
      parameters' order, read once at the boundary: Invocations.read) are one Invocation, invoke(transition, args)
      (Transitions.invoke; ground-up-kyr.md §6.1, decision 7: a command selects and invokes a declared transition,
      constructing none). The host commits the family by its invocation (HostTransitions.invocation, apply), the act
      each was done as is the invocation's key (Invocations.key, the act's id), and the world after is the same; a
      command naming no declared transition, or with the wrong arguments, is refused by name (success criterion 6)
    When: M22-beta, Instruments

  @OR-4923 @P3 @requirement
  Scenario: A topic's latch is one of its transition's steps, not added by its declaration after it
    Spec: test/small/riddle-lowered.test.ts
    In: a riddle put by someone
    Test: lowers its acts to the transition IR's own steps, the recall a choice of means
    Status: closed (1 Dec, lang4-1201): a Riddle's topics carry their own latch (Transitions.latched: put once, `not
      said_<id>` in its condition and said_<id> its last write; an answer, `said_<q> and not answered_<q>` and
      answered_<q> its last write), their relations declared with them (Transitions.latches, each once), and the
      declaration adds none after (Offer.latched: ModuleDeclarations skips WorldConstructs.once and answer, and the
      generic recall, the form saying its own again). The module equals the hand-written form's and the histories are
      equal (the riddle-lowered oracle); read back from the host's Operators, a transition's steps are all of them
    When: M22-beta, Instruments

  @OR-5290 @P3 @requirement
  Scenario: Talk is offered and committed through the transition IR on the host
    Spec: test/small/host-talk.test.ts
    In: talk run through the transition IR on the host
    Test: offers and commits a topic and an answer by their transitions, as their Operators did
    Status: closed (1 Dec, lang5-1201): the second family the host runs through the IR's lifecycle (HostTransitions'
      talk: an act whose declaration is a Topic or answers a question put, Operator.topic and Operator.answers) is
      offered by its transition's plan and committed by its commit, a word done by a check by its transition's choice of
      two means (the check's outcome as the host made it); the lowering that made talk's meaning (PutQuestions: a
      question put by its speaker, its answers offered while it is asked) is the language's, no longer the host's
      (packages/kyr-lang/src/put-questions.ts, src/campaign/put-questions.ts deleted). Over the golden walk the
      Operator's path beside it agrees at 245 offers and 6 commits (test/host-transitions-golden)
    When: M22-beta, Instruments

  @OR-5291 @P3 @requirement
  Scenario: The reference interpreter rules on observations, and the host reads them alike
    Spec: test/small/kyr-observations.test.ts
    In: the reference interpreter reading observations
    Test: reads a line by its sense, its difficulty and its capability, and learns what it teaches
    Status: closed (1 Dec, lang5-1201): the reference reads a module's Observations itself (KyrObservations;
      KyrInterpreter.perceived and learn): by its sense by day and in the dark, `against` a difficulty (missed, told
      or sure by keenness and the line's own swing), `noticed by` a capability, at, within and beside its place (from
      one end), at a variable place once for each, `when`, what it is `of` noticed, and what it `teaches` learned. A
      differential over every place of the reference country (749, by day and in the dark, as dealt and again keen and
      capable of everything: test/observations-court, CI's lane) finds the host's reading the same, 1,951 lines and 155
      facts, no divergence; near a thing stays the host's (the setting's relations). Observation's fields but anchor,
      and Module.observations, move from host-only to reference (87 host-only)
    When: M22-beta, Instruments

  @OR-5292 @P3 @requirement
  Scenario: An act's time and cost are its transition's, and the host's clock reads them from it
    Spec: test/small/act-time.test.ts
    In: an act's time, carried by its transition
    Test: is the first hour's rite's: its recall takes a minute on its transition, and spends it as it is played
    Status: closed (1 Dec, lang5-1201): a transition carries its time and cost (Transition.takes: watches, a measure
      read as it is begun, minutes, or until an hour; its cost), said in Kyr (`Time …`, `Cost …`) and carried both ways
      (Transitions.ofOperator and operator; specialized binds a measure's arguments); a Riddle says its acts' time on
      their transitions, not their offers (Offer no longer takes cost or time). The host's clock and planner read an
      act's time only as its transition carries it (Transitions.takes: ActionTime.of and minutes, the planner's cost,
      the cast's one-watch acts, the offer's warning): the shrine-keeper's recall in the first hour's woods takes its
      minute so. Operator.cost, time, duration, minutes and until move from host-only to lowered (82 host-only)
    When: M22-beta, Instruments

  @OR-5293 @P3 @requirement
  Scenario: The reference interpreter holds a module's aims, and the host holds them alike
    Spec: test/small/kyr-observations.test.ts
    In: the reference interpreter reading observations
    Test: holds the aims whose condition holds
    Status: closed (1 Dec, lang5-1201): the reference holds a module's Objectives itself (KyrObjectives;
      KyrInterpreter.aims): each while its `when` holds, in the module's order, with what it is toward; over every
      turn of the golden walk the host's held aims (Undertakings.held) are the same (test/host-transitions-golden).
      Objective.id and when move from host-only to reference (80 host-only); toward and route (the way a page leads
      to it) stay the host's
    When: M22-beta, Instruments

  @OR-5380 @P3 @requirement
  Scenario: The host reads observations by the language's reader alone, declaring what is near
    Spec: test/small/kyr-observations.test.ts
    In: the reference interpreter reading observations
    Test: is the host's reading, within an area, beside a way from one end, at each of a variable place, and near a thing
    Status: closed (1 Dec, lang6-1201): the host's own reader (LocalObservations.read, its noticing, swing, noticed,
      brings and inArea) is deleted; every reading of the company's lines (the page, perceptions, the watch, the
      author lint) is KyrObservations.read, given the one relation the setting has and the language does not, what
      is near the company (ObservationSetting, declared by the host as Nearby). Before the deletion the two readers
      read every place of the reference country alike, 2,813 lines, 862 of them near a thing; after it,
      test/observations-court holds the host's indexed near to the same relation said as a Kyr predicate
      (Anchoring.nearness). Read over the golden walk, no slower. Observation.anchor and Module.seen move from
      host-only to reference (78 host-only)
    When: M22-beta, Instruments

  @OR-5381 @P3 @requirement
  Scenario: An act's watch is its transition's, and one broken off with no check commits its failure through it
    Spec: test/small/act-watch.test.ts
    In: an act's watch, carried by its transition
    Test: is broken off on the kernel by what comes to hold, and commits its failure through its transition
    Status: closed (1 Dec, lang6-1201): `Interrupted when`, `Watchful` and `Meanwhile` are the act's transition's
      (Watching: until, watchful, meanwhile), carried through the IR both ways and read by the host only from it
      (Transitions.watch: the watch loop, the interruption, the campaign). An act that may be broken off and is done
      by no check comes to its writes by a choice of two means, ran its course while its watch kept (the host's to
      say, TransitionContext.kept) or broken off; the host commits it through its transition as its watch ends
      (Transitions.ended, HostTransitions.ended), never by its Operator's failure. The golden walk's events and worlds
      are byte for byte the same; its wait for dark is committed so, beside the Operator's path
      (test/host-transitions-golden). Operator.interrupt, watchful and meanwhile move from host-only to lowered (75
      host-only)
    When: M22-beta, Instruments

  @OR-5382 @P3 @requirement
  Scenario: Who says the words after an act is its transition's, kept with the act and read by the telling from there
    Spec: test/small/act-speaker.test.ts
    In: who says the words after an act, carried by its transition
    Test: is the transition's, kept with the act committed, and the telling's speaker
    Status: closed (1 Dec, lang6-1201): Transition.speaker, carried through the IR both ways (a Riddle says its acts'
      speaker on their transitions; Offer no longer takes it); kept with the act as it is committed
      (CampaignEvent.speaker, the telling's record: OR-2501) and read from there by the engine's telling, which every
      client draws: a speech line by its speaker (Spoken.by), the roll before their answer (Spoken.rolled), what is
      owed (Narrator), an answer told as theirs (Answers), whom the company spoke with (Telling, CompanyRecall,
      LedAgain). The golden walk's every outcome and history the same, eight of its acts now keeping their speaker.
      Operator.speaker moves from host-only to lowered (74 host-only); grouping and offering topics still read the
      Operator the transition writes back
    When: M22-beta, Instruments

  @OR-5630 @P2 @requirement
  Scenario: A scene written like a screenplay lowers through Mercy's phrases to World Kyr, every interstitial an act
    Spec: test/small/scene-script-plays.test.ts
    In: the owner's scene, written as a script and played
    Test: moves Diego by its stage direction, and pays, warms, tells and recruits by its interstitials
    Sources: the owner, 1 December (doc/design/direction-2026-12-01-authoring.md (archived: docs-prune-2026-12-28): the
      scene script, its idioms, ids
      never filenames, "intuitive, not magical")
    Status: closed (1 Dec, scene-1201): Scene.ohm beside Mercy.ohm, read line by line (front matter, Kyr before any
      page, pages `---` apart headed SCENE, SITUATION, EVENT, PERSON, ENDING or CHAPTER and an id; sluglines, speaker
      lines with parentheticals, O.S. and V.O., narration of any length, `>` choices with guards, quoted labels, told
      words and `-> id`, transitions, fenced ```kyr); its acts are Mercy phrases (data/rules/scene.mercy, MercyPhrases:
      a macro of statements called by its readings, its needs what the act requires); SceneLowering lowers a module's
      scripts at once and every reader of its sources reads them lowered (SceneSources); `bin/kyrie scene lower`. An
      empty () is refused with the vocabulary (test/small/scene-script)
    When: M22-beta, Instruments

  @OR-5631 @P2 @requirement
  Scenario: A script's seams are reported: every line the engine can only fictionalise, with what it asks for
    Spec: test/small/scene-script.test.ts
    In: the scene script
    Test: reports every line the engine can only fictionalise, with what it asks for
    Sources: the owner, 1 December ("expose seams where the engine can only fictionalize")
    Status: closed (1 Dec, scene-1201): a slugline's time it cannot hold, a line only heard, a camera, a montage, a
      direction moving someone to no place the sets know, a name the engine does not hold, an act no phrase reads (that
      one fails the module), and, in `bin/kyrie scene lower`, each act whose words claim a change it writes nowhere
      (ConsequenceCensus.unwritten). The owner's own example has one: "Give a flower" spends no flower
    When: M22-beta, Instruments

  @OR-5632 @P2 @requirement
  Scenario: The Mild Intention, ported whole to scene scripts, plays as it did
    Spec: test/small/scene-script.test.ts
    In: the scene script
    Test: lowers the Mild Intention, ported whole, with no line it cannot lower
    Sources: the owner, 1 December (the real experiment: could ~80% of an adventure's Kyr and TypeScript become
      scripts, and can an author still drop to Kyr in place)
    Status: closed (1 Dec, scene-1201): raised by scripts/scene-raise.ts; 540 lines of Kyr become 628 of script with
      130 of Kyr left (88 in 12 fences, 30 acts in place, 12 person parts); 120 of 181 declarations raised; 117 of 147
      acts phrases; the compiled module the same with ids set aside; test/leaven 23 of 23 and test/leaven-placed 2 of 2
      unchanged; its consequence census unchanged (2 shared, 5 local, none below). The numbers and the judgement:
      doc/design/direction-2026-12-01-authoring.md (archived: docs-prune-2026-12-28)
    When: M22-beta, Instruments

  @OR-5633 @P2 @requirement
  Scenario: A thing and its states are written as a page, not fenced Kyr
    Spec: test/small/scene-script.test.ts
    In: the scene script
    Test: writes a thing's states as lines of prose under their names, and its other parts as its Kyr
    Sources: the port of 1 December (scene-1201): about 35 of the Mild Intention's fenced lines were things with states
    Status: closed (1 Dec, scene2-1201): `THING stove: the deck stove, at deck`, then each state a line of prose under
      its name in capitals (`COLD. An iron stove …`, its flags in parentheses: `UP (blocking). The gangway is in.`),
      any other line the thing's Kyr (`Change bank "Bank the stove" from cold to lit consuming mi_peat.`); the raiser
      raises a Thing so. The Mild Intention re-raised: its six things are pages (19 states as prose); its fences fall
      from 12 of 88 lines to 8 of 56; test/leaven and test/leaven-placed unchanged, its acts, rules and entities the
      same. The sets are OR-5840
    When: M22-beta, Instruments

  @OR-5840 @P3 @requirement
  Scenario: Sets are written as a page, not fenced Kyr
    Wanted: a SET page (places, ways, the company where it starts, each a line), so that what the Mild Intention's port
      still fences for its sets (16 lines: ten Places, five Passages, the Company) is script; split from OR-5633 when
      its things became pages | the port of 1 December, re-measured (scene2-1201)
    Status: open (1 Dec)
    When: M22-beta, Instruments

  @OR-5634 @P3 @direction
  Scenario: Speech tagged by a pronoun or mid-sentence is written as a speaker's line
    Spec: test/small/scene-script.test.ts
    In: the scene script
    Test: tags a line by its speaker's pronoun where the narration just named them, and by name after another speaker
    Sources: the port of 1 December (scene-1201): 93 of the Mild Intention's 130 passages had stayed whole
    Status: closed (1 Dec, scene2-1201): SceneVoice, each default the corpus's commonest: a pronoun where the narration
      just before named the speaker first, their name elsewhere, untagged where they were the last to speak or the
      narration leads in (`*Then he says,*`); `(beat)` puts the tag mid-sentence; `(CONT'D)` and a tag written in a
      parenthetical (`(says the man on the bollard)`) are the overrides. The Mild Intention re-raised: 64 of 130
      passages are speakers' lines (from 37), 7 of the 71 with sayings left whole (a saying inside a sentence); of its
      100 lines, 88 bare, 4 (CONT'D), 8 a written tag, 5 with a beat. Over the whole corpus (46 adventures, raised dry):
      4,371 of 12,861 passages, 6,697 of 8,917 lines bare
    When: M22-beta, Instruments

  @OR-5635 @P2 @requirement
  Scenario: A script's diagnostics and prose ratchets are said at the script's own line
    Spec: test/small/scene-diagnostics.test.ts
    In: a scene script's diagnostics
    Test: says what does not lower or read at the script's line and column, with the line beneath
    Sources: the port of 1 December (scene-1201): an error in a lowered script was said at the lowered text's line
    Status: closed (1 Dec, scene2-1201): SceneMap keeps each lowered module with the script line of each of its lines
      (a fence's line by line); a parse that fails (ModuleParser), a name the compiler does not know (ModuleCompiler,
      by the act or guard that wrote it), and the lowering's own refusals are said `file.scene:line:column:` with the
      script's line beneath. `bin/kyrie scene lint` advises a turn past three things or five lines, a sentence of
      chained clauses, a sentence of two senses and the rules on dialogue, each at its line and column; `bin/kyrie
      lint` reads scripts (the vocabulary and coverage parse them lowered; `scripts` lists their faults; LintSource
      names a finding's declaration at its script line). The speech, clause and prose censuses read a script's lines
      (SceneProse), so the Mild Intention's dialogue is back in the speech ratchet, within its held counts
    When: M22-beta, Instruments

  @OR-5636 @P3 @requirement
  Scenario: A script is played at once from the terminal, and again on every save
    Spec: test/small/scene-play.test.ts
    In: a scene script played from the terminal
    Test: plays it again from its head on a save, and says a fault at the script's line
    Sources: doc/design/direction-2026-12-01-authoring.md (archived: docs-prune-2026-12-28) (the studio's first tier)
    Status: closed (1 Dec, scene2-1201): `bin/kyrie scene play <file.scene> [--watch] [--seed s] [step …]` (ScenePlay):
      the folder's scripts played in the campaign that installs their module (leaven's own), else on their own on the
      shared rules; the company put at the script's place (`where:`, or its first page's) and what is there told; each
      step by the label a player sees; what is offered after listed; --watch plays it again from its head on every save
      of a script in the folder (a burst of saves once), a fault said at the script's line and column (OR-5635)
    When: M22-beta, Instruments

  @OR-5637 @P3 @requirement
  Scenario: The corpus tools read an adventure's scripts as the Kyr they lower to
    Wanted: every tool that reads an adventure's .kyr text from its folder (bin/kyrie stats, prose, voice repeats,
      the author lints, the corpus counts) reads its .scene files lowered (SceneTexts), as the suggestions' shapes do
      now | the port of 1 December (scene-1201)
    Status: open (22 Dec, corpus-1222): scripts/corpus-words.ts, the corpus's one count, reads them lowered too
      (OR-9584) · before: open (8 Dec, record-1214): `bin/kyrie verify` (OR-7826) and `bin/kyrie lint`'s sources
      (src/cli/lint-source.ts) read an adventure's .scene files lowered (SceneTexts); the other tools it names not
      re-checked · before: open (1 Dec)
    When: M22-beta, Instruments

  @OR-6209 @P2 @requirement
  Scenario: `kyrie names` offers free surnames
    Wanted: `kyrie names` offers free surnames for an author | split from OR-1217 (register-1201, 1 Dec); its sources:
      The Cradle Across the Cleave's friction (adventure/cleave; doc/adventures/cleave/friction.md (archived: docs-compact-2026-12-28)), integrated 26
      November
    Status: open (1 Dec, register-1201, split from OR-1217): acceptance, as OR-1217 said it: names suggests surnames
    When: M22-beta, Instruments

  @MT-21 @P3 @requirement
  Scenario: Offices declared as facts, not read from words
    Wanted: Offices declared as facts, not read from words (split from MT-10): the office lint reads who holds an
      office from a title, a role's first words or an id; canon's `holdsOffice(group, identity)`
      (data/rules/canon.kyr:16) is a relation nothing writes, so an office is no fact a rule, a talk or the lint can
      read
    Status: open (20 Nov)
    When: M22, lead

  @AU-47 @P3 @requirement
  Scenario: A kind cannot say whose it is for display
    Wanted: A kind cannot say whose it is for display: "a tin whistle" is any whistle, and a possessive kind name
      reads "A piers's tin whistle" because the page adds the article, so the author stripped them (Piers's whistle,
      Dilly's soldier) (A Voice for Hexworth's friction, adventure/hexworth, 20 November, difficulty 4; proposal: a
      kind's owner for display)
    Status: open (20 Nov)
    When: M23, language

  @AU-52 @P2 @requirement
  Scenario: A scene's authored lines may be cut by the told budget unseen
    Wanted: A scene's authored lines may be cut by the told budget unseen: the first ringing shows up to four "what is
      in her" lines and a command's telling is limited to three, and the author could not check which is cut. verify
      or lint should say where a step's authored lines exceed what a command tells (A Voice for Hexworth's friction,
      adventure/hexworth, 20 November, unfinished 4)
    Status: open (20 Nov)
    When: M22, authoring

  @OR-6500 @P2 @requirement
  Scenario: An act remembers that it was done, without a flag declared by hand
    Wanted: `once` on Action (as Rule and Topic have it) and `done(<act>)` (or `after <act>`) in a condition, the act's
      own record, lowered to the latch the corpus writes by hand today; the corpus converted by codemod and proved the
      same by the corpus digest, as `at <place>` was. Absorbs 1,339 pure once-latches (589 acts, 409 rules, 341 topics),
      2,021 flags that only one unit asserts and others read, and 318 `not knows` latches on a unit that teaches the
      same: about 9,400 clauses and up to 3,360 Relation declarations | doc/architecture/kyr-corpus-anatomy-1201.md §5.1
      (`bun scripts/kyr-corpus/census.ts idioms`, once-latch/*)
    When: M22-beta, Instruments
    Status: closed (8 Dec, record-1214, on the form; OR-7951): `Action <id> "…" once` and `done(<act>)` landed
      (95894fc00, 4 Dec): the act is offered until it succeeds, its success kept as the world's receipt
      (WorldReceipts, lowered to a done_<id> relation), saved, resumed and replayed with the world; `done(<act>)` binds
      to the act at its own column; Hollins' six private latches retired by it. The remainder held elsewhere: the
      corpus's hand latches lifted (5 acts in data/ are written `once`), OR-8066; the receipt made a committed-action
      record keyed by the act's identity and the done_<id> latch deleted, OR-7634 · before: open (1 Dec)
    Spec: packages/kyr-lang/test/action-once.test.ts
    In: an act written once, and its receipt
    Test: keeps its receipt through a save and a resume, and a replay comes to the same world

  @OR-8066 @P2 @requirement
  Scenario: The corpus's hand latches lifted to once and done
    Wanted: the latches the corpus still writes by hand lifted to `once` and `done(<act>)` by codemod, adventure by
      adventure, each proved the same by the corpus digest and its adventure's specs: 1,339 pure once-latches (589
      acts, 409 rules, 341 topics), 2,021 flags one unit asserts and others read, 318 `not knows` latches on a unit that
      teaches the same (kyr-corpus-anatomy-1201.md §5.1); the census's once-latch count (`bun
      scripts/kyr-corpus/census.ts idioms`) held as a ratchet that only falls | split from OR-6500 (record-1214, 8
      December): the form landed with Hollins' six latches, and 5 acts in data/ are written `once`
    Status: open (8 Dec; receipts-1214: the first of the reference loop's, the weir origin's `lifted`, migrated to
      `lift_trap … once` and `done(lift_trap)` and its relation deleted, test/weir-errand; the receipts are committed-action
      receipts keyed by identity, OR-7634 closed)
    How: a codemod per idiom, as `at <place>` was (OR-2601), the reference loop's adventures first (the critical-path
      review of 8 December: each conversion deletes legacy machinery); the receipts it writes become committed-action
      records with OR-7634, the corpus unchanged
    When: M22-beta, Instruments

  @OR-6501 @P2 @direction
  Scenario: Phases are one form, for a thing's, an occasion's and a riddle's stages
    Wanted: one Phases concept (`Phases of the hearing: called, sitting, ruled.`, `when the hearing is sitting`, `The
      hearing goes to ruled.`), recorded in the semantic record's phases as Occasion and Riddle are, that Thing's
      State/Change, Occasion's Matters and Riddle's phases lower through; the corpus's hand phases converted where they
      are chains. Absorbs 405 ladders of flags, 89 phase counters (`scene(pentrice) == 2`) and 155 hand-stepped
      `state(…)` machines, against 10 Occasions declared: about 6,800 clauses | kyr-corpus-anatomy-1201.md §5.2
    Status: open (1 Dec)
    When: M22-beta, Instruments

  @OR-6502 @P2 @requirement
  Scenario: A person keeps a day, and hours are named once
    Wanted: a Person part `Keeps <place> from <hour> to <hour>.` lowered to the rule the corpus writes by hand (`Rule
      bd_ludd_day when hour(clock) >= 9 and hour(clock) < 20 and not at(ludd, stage_pit) { Assert at(ludd,
      stage_pit). }`: 637 in 25 owners), and named hours (`Hours public from 9 to 20.`, read `when public hours`) for
      the 1,074 windows written inline and the 100 named by a Query; a setting's calendar (feast days, a novena's
      days) a Deem table the setting installs. About 4,300 clauses; a person's whereabouts explainable without
      simulating rules | kyr-corpus-anatomy-1201.md §5.3
    Status: open (1 Dec)
    When: M22-beta, Instruments

  @OR-6503 @P2 @requirement
  Scenario: An act is done with a person, as a topic is
    Wanted: `Action <id> "…" at <place> with <person>`, lowered to `at(<person>, site)` and its Speaker, the act's
      participant in the semantic record; the 1,185 acts in 69 owners that write the person's presence by hand
      converted by codemod, proved by the corpus digest | kyr-corpus-anatomy-1201.md §5.4
    Spec: test/small/act-with.test.ts
    In: an act done with someone
    Test: is what the codemod writes where an act wrote both, and makes what it made
    Status: closed (16 Dec, the lead's drill-down): the form is the language's (`with`, and `before` beside it, OR-8662) and every act of its shape a codemod could prove the same is converted: 562 by `with`, 526 by `before`; the hand-written presences 1,546 to 537, held to fall (ratchets.json presences.handwritten; test/small/act-with). The irregular rest, each a call of its own, split to OR-8675
    Note: 13 Dec, re-counted: 2 119 Requires clauses write at(<someone>, …) by hand; the form goes in Kyr, where they are (the lead's call), first slice in language-unblock-2026-12-13.md
    Note: first slice, 10 Dec (with-1210): `Action <id> "…" at <place> with <someone> { … }` (Kyr.ohm's ActionWith),
      lowered by ActPlace to the act that wrote it by hand: at(<someone>, <place>) after the company's guard, before
      its own Requires, and its Speaker (one naming another refused; one with no place refused). The codemod
      (scripts/kyr-with.ts) says so where an act wrote both the presence first and the same Speaker, each file proved
      to make what it made but for where its parts stand (spans) and the place of the Speaker among its fields;
      Gosse's Company converted (rep_prince 5 acts, act3 2, rep_three 1), the corpus digest written again for those
      three files alone. The hand-written presences counted (Requires clauses writing at(<someone>, …) of anyone but
      the company, data/ and its templates: 1,641 to 1,633 by this census, which counts a clause once; the 13 Dec count
      of 2,119 counted otherwise), held by ratchets.json (presences.handwritten) and test/small/act-with. Left: the
      acts that write the presence but name no Speaker (133 more with the presence first at their place): `with`
      speaks with them too, so converting them changes what they are, each a call of its own
    Note: second slice, 15 Dec (with-1215): `Action … with <someone>` at no place of its own is the company's where it
      stands with them there (able, company, at(actor, site), at(<someone>, site), and its Speaker), the row's own
      at(<person>, site); the codemod converts that guard too, and 562 acts in 88 files were converted in five batches
      (book-of-faces, quittance, circus, gosses-company with what-tessary-owes, the rest), each file proved and the
      digest written again for those files alone: the hand-written presences 1,546 to 1,011. Left, each a call: 541
      acts of the form's shape that name no Speaker (`with` would speak with them; many are things or bands: lamps,
      sentries, wolves), 315 more with no Speaker otherwise written, 46 whose guard has no company(actor), 51 with the
      one there at another place, 10 at a place writing at(<someone>, site), and 3 in data/origins/prologue.kyrt (a
      template the codemod does not prove)
    Note: third slice, 16 Dec (before-1216): the acts of the form's shape that name no Speaker are done `before <X>`
      (OR-8662), 526 converted in eight batches and 2 more `with` whose Requires went on at the next line; the
      hand-written presences 1,011 to 537. Left, each a call: the 315 with the presence mid-guard, the 46 without the
      company's guard, the 51 with the one there elsewhere, 8 whose next line asks the company's gold (left for the
      price form, OR-8483: said on the Requires line, the price census would count them), 4 in what-tessary-owes/plot
      spoken with the board inline (`Time 1. Speaker board.`), raingourd's pour_with nested, and the templates (.kyrt)
    When: M22-beta, Instruments

  @OR-8675 @P3 @requirement
  Scenario: The irregular hand-written presences, each a call of its own
    Wanted: (split from OR-6503, 16 December) the 537 acts that still write a person's presence by hand, none of them provable by the codemod: 315 with the presence mid-guard, 46 without the company's guard, 51 with the one there at another place, 8 whose next line asks the company's gold (the price form, OR-8483), 4 in what-tessary-owes/plot spoken with the board inline, raingourd's pour_with nested, and the templates (.kyrt) the codemod does not read. Each converted by hand to `with` or `before` where it means one, its file proved the same, the count falling | the lead, 16 December (OR-6503's third note)
    Status: open (16 Dec)
    When: M22-beta, Instruments

  @OR-6504 @P3 @requirement
  Scenario: An act's price and the gold it hands over are said once
    Wanted: `for <n> gold` on Action and Topic (paid to the one the act is with, or spent) and `using up <kind>`,
      lowered to the guard and the changes written by hand today (323 guarded prices in 54 owners, 168 purse-to-purse
      handings in 34, 88 things used up), so the gold's continuity to its destination is the form's, checked, and the
      economy's census reads every price from one place | kyr-corpus-anatomy-1201.md §5.5
    Spec: test/small/gold-paid-to.test.ts
    In: gold paid in a scene script
    Test: goes to whoever it is paid to by the phrase, never by a hand-written line beside it
    Status: closed (13 Dec) for the scene dialect: gold paid to someone is one phrase, "pay Widow Arkle 6 gold"
      (scene.mercy's payTo: the guard, the gold taken and given), its payee named first so that it reads one way
      (test/phrase-collisions); the 19 scripts that paid and gave by hand converted by a codemod, the corpus
      digest unchanged (1151 texts, 0 differ), the corpus oracle green; a cast's stock was a form already (Sells).
      Kyr's Actions and Topics, and `using up <kind>`, split to OR-8483
    Note: 13 Dec, checked: the dialect's 218 "for N coin" are a cast's stock (Sells, already a form); an act's price is still a phrase (33 "(pay N gold") or hand-written Kyr, so the form is wanted for acts in both (language-unblock-2026-12-13.md)
    When: M22-beta, Instruments

  @OR-6505 @P3 @direction
  Scenario: A meter declares its bands and what is told at each
    Wanted: a Measure's bands (`Measure heat(group) at most 6 { Wary at 3 "…". Hunted at 6 "…". }`, read `when heat is
      wary`), its crossings events the journal can keep; for the 420 meters read against a threshold in 53 owners
      (413 names, nearly all local to one adventure) | kyr-corpus-anatomy-1201.md §5.6
    Status: open (1 Dec)
    When: M22-beta, Instruments

  @OR-6506 @P3 @requirement
  Scenario: A topic teaches by its own clause
    Wanted: `teaches <fact>` on Topic, as Rule, Observe and Riddle have it, for the 1,612 topics that teach by `On
      discuss { Assert knows(actor, X). }`; the engine's dialectic reads who teaches what from the form |
      kyr-corpus-anatomy-1201.md §5.7
    Status: open (1 Dec)
    When: M22-beta, Instruments

  @OR-6507 @P3 @requirement
  Scenario: No relation or measure is declared that nothing reads
    Wanted: the 325 of 8,002 relations and measures that no module, template, Deem table, scene script or engine word
      reads (Quittance 37, the Book of Faces 28, the Grand Tour 24, the Parliament of Books 22 …), each read where the
      adventure meant to read it or removed, adventure by adventure; then a ratchet on the count
      (`bun scripts/kyr-corpus/census.ts leftovers`) | kyr-corpus-anatomy-1201.md §4
    Status: open (1 Dec)
    When: M22-beta, Instruments

  @OR-7213 @P2 @requirement
  Scenario: A measure indexed by a thing, or a sequence, in place of numbered declarations
    Wanted: A measure indexed by a thing, or a sequence, in place of numbered declarations: authors write families by
      hand where Kyr has no collection (the Mild Intention's thin1, thin2, thin3, one per leg of the crossing; about 24
      numbered families in the corpus, ten of them dayN) | the owner, 2 December: "The numbered variables are themselves
      a smell … something is missing about lists/sequences/collections perhaps"
    Status: open (2 Dec)
    How: a measure of a thing (thin of leg) or an ordered sequence a Deem table fills, read and written by index or by
      every; the numbered families converted by codemod, proved by the corpus digest and their adventures' specs
    When: the language lane, filed 2 Dec

  @OR-7445 @P1 @requirement
  Scenario: A person with much to say is written in one file, and every name it writes binds or is said at its line
    Wanted: A person with much to say is written in one file (.persona), lowered to the Person, Topics and Actions a
      script writes, every name it writes bound to one identity or an error at its line | the owner, 4 December: "spike
      into a '.persona' script form for a companion/npc with lots of dialogue and scenes to make it easier to include
      them"; the opening of the script lift (doc/design/persona-form.md (archived: docs-prune-2026-12-28))
    Status: closed (4 Dec, persona-form-1204): Scene.ohm's persona rule reads the file into the script it stands for
      (PersonaScript: front matter a PERSON page at the line of person:, each key a part at its own line, a page with
      neither with nor at is with them); SceneLowering lowers it with the module's scripts; PersonaBinding binds its
      references on the symbol table and bin/kyrie lint says each unbound one at its line and column (script bind).
      Kyr's Person takes `Persona wit 6, demeanor 2.`, kept over the draw on the creature. Ysmay Dreel moved from
      leaven's folk.scene to ysmay.persona: 188 of leaven's 189 declarations the same, the kept traces unchanged
    Spec: packages/kyr-lang/test/persona-form.test.ts
    In: a person's own file
    Test: binds every name it writes, and says the one that binds to nothing at its line and column

  @OR-7446 @P3 @requirement
  Scenario: A Person cannot say its standing, so a persona cannot either
    Wanted: A Person cannot say its standing (commoner, aristocrat, prince), so a persona's `standing:` is refused at its
      line | the persona form, 4 December (doc/design/persona-form.md (archived: docs-prune-2026-12-28))
    Status: open (4 Dec)
    How: a `Standing <id>.` part of a Person, bound against data/standing/standings.json and carried by the cast to the
      creature's context as a life's standing is; then PersonaScript reads `standing:` as that part
    When: the language lane, filed 4 Dec

  @OR-7447 @P2 @requirement
  Scenario: The people with the most to say are still written across several files
    Wanted: The people with the most to say are still written across several files; each moved to a .persona with the
      world unchanged | the persona form, 4 December (doc/design/persona-form.md (archived: docs-prune-2026-12-28))
    Status: open (4 Dec); 5 Dec: Avert, Holin, Nim, Pyrrh, Ruel, Gert, Evert and Hawin moved, each
      with leaven's, glassfall's or latethunder's lowered declarations the same bar their Person; Ennor and Wenna remain
    How: in order: leaven's Avert Maugh and Holin Odiot; glassfall's Nim Sark, Dame Isaut Pyrrh and Ruel Kettle;
      latethunder's Gert, Evert and Hawin; candlewing's Ennor Tillet once her movement leaves its fenced block; then
      each lifted adventure's people, the Lull's Wenna first. Each move proved as Ysmay's was: the lowered declarations
      compared, the adventure's specs and the kept traces passing without a re-pin
    When: the language lane, filed 4 Dec

  @OR-7448 @P2 @requirement
  Scenario: says a .scene's unbound relation where it is written
    Spec: test/small/script-binding.test.ts
    In: the binding of every script
    Test: says a .scene's unbound relation where it is written

  @OR-7449 @P2 @direction
  Scenario: A script's page does not say where play goes when it is done
    Wanted: A script's page does not say where play goes when it is done: `-> page`, `-> next`, `-> back` and
      `-> roll [Table]`, each an ordinary Kyr transition and each link bound | the owner, 3 December
      (doc/design/direction-2026-12-03-scene-flow.md (archived: docs-prune-2026-12-28))
    Status: open (4 Dec)
    How: as the scene-flow design orders it: endings with `-> back` the migration default and a ratchet on pages
      without one, then markdown tables for transitions
    When: the language lane, after OR-7448, filed 4 Dec

  @OR-7450 @P2 @direction
  Scenario: A script's phrases read words by pattern, not by the type of what fills them
    Wanted: A script's phrases read words by pattern, not by the type of what fills them, so two phrases can read the
      same words (test/phrase-collisions holds thirty such sites) | an external review, 3 December
    Status: open (4 Dec)
    How: a phrase's holes typed by what they bind to on the symbol table, the reading the one whose holes bind; the
      collisions' ratchet then falls to none
    When: the language lane, filed 4 Dec

  @OR-7743 @P2 @requirement
  Scenario: A scene's line that makes treasure: Make loot at here
    Wanted: "There is treasure here" in a scene script lowers to Kyr `Make loot at here`, its template's inputs from the
      place, the draw keyed by the scene and line id, the items written to the world; the lint lists the narration lines
      that carried an effect (the lead's OR-7348, never filed) | the owner, 3 December
    Status: open (7 Dec, register-1207)
    How: with the Deem mission; held
    When: M23, Instruments

  Scenario: Adventures are raised into scene scripts, and the number raised only rises
    Spec: test/small/adventures-raised.test.ts
    In: the adventures of data/adventures with a scene script
    Test: are counted, and the count is at least its floor

  @OR-7825 @P2 @requirement
  Scenario: Reference content written story-first in scene form
    Wanted: Reference content is story-first, and each conversion either deletes legacy machinery or demonstrates a
      missing language capability. In order: the current opening; the home and the return; the reference dungeon's
      first two expeditions; the conversations of OR-2324; the content the cold-play routes cross; then the rest of the
      corpus in batches. Each conversion keeps its stable ids and its reach unchanged (`bin/kyrie verify`'s reach
      line), has its prose and choices reviewed on purpose, writes no coordinates unless the place is spatially
      necessary (OR-7960), files the language friction it met, and deletes the legacy source it replaces. The count of
      adventures in scene form (the floor in test/small/adventures-raised) is kept as a diagnostic, not the goal |
      the owner, 5 December ("Have most of the adventures been lifted into script form?"), reframed by the
      critical-path review of 8 December, §6, adopted by the lead (asks/2026-12-08-critical-path-review.md (archived: docs-decisions-2026-12-28); the
      lead, 8 December)
    Status: open (8 Dec, record-1214, reframed): 24 of 59 adventures have scene scripts (5438c4fb9, Woadsel and Over
      Exall; the floor in test/small/adventures-raised is 24, a diagnostic); of the raise's defects OR-7826–7834,
      OR-7831 (observations renamed) and OR-7832 (rejoinder and sennow play differently raised) are open. The
      reference order not begun as such. The generated families the home, the return and the dungeon are drawn from
      (.kyrt templates) wait on direct silver: OR-8055, filed on r3-1213, with OR-7970 and OR-8067 · before: open (9
      Dec, raise-1209): 7 of 59 after raise-1209 (skirl, seventhdark and winnard raised by scripts/scene-raise.ts)
    How: mend the raise's defects; convert in the reference order, each conversion held by verify's reach line and
      its adventure's specs unchanged, its legacy deleted in the same commit; the floor in
      test/small/adventures-raised rises with each, as a diagnostic
    When: M22-beta, Instruments

  @OR-7960 @P1 @direction
  Scenario: Places written by topology, coordinates derived
    Wanted: An author writes what a place connects to, not where it sits on a grid: coordinates optional and derived
      by a layout solver from the connectivity, which fails loudly on an impossible or absurd topology; explicit
      coordinates kept for what truly needs them (a spatial puzzle, a map); the scaffold of bin/kyrie new writes no
      coordinates | the owner, 7 December
    Status: open (7 Dec)
    When: M22-beta, Instruments

  @OR-8055 @P2 @direction
  Scenario: Generated families authored in scene syntax, lowered once and filled as values
    Wanted: The Kyr templates a region is generated from (the home: data/generation/town/room.kyrt; the return:
      town/notice.kyrt; the reference dungeon: data/generation/deep/*.kyrt; the town's four: town/*.kyrt) authored
      story-first in scene syntax, lowered once with their holes, and filled per region as declared values handed to
      the bundle, never as .scene text parsed again (OR-7970's gate); the same binder and conformer as authored source.
      The raise builder found these families cannot be converted today (no scene template form); a .scene written per
      region was refused by the lead as more text across the boundary | the raise builder (raise-1214), the lead's
      call, 8 December (asks/2026-12-08-critical-path-review.md (archived: docs-decisions-2026-12-28), Gate 6)
    Status: open (8 Dec)
    When: M22-beta, Instruments

  @OR-8064 @P3 @requirement
  Scenario: A fact an opening teaches is read by some condition
    Wanted: A lint and a ratchet that only falls: every fact an opening (and, after it, a situation) teaches is read by
      at least one condition, so a taught premise is never prose alone (the openings proposal's lint;
      doc/design/proposal-2026-12-08-openings.md (archived: docs-prune-2026-12-28), Proof) | mill-1214's remainder
      (OR-8022), 8 December
    Status: open (8 Dec)
    When: M22-beta, Instruments

  @OR-8381 @P2 @defect
  Scenario: A line spoken unheard on a page shown only in the dark is warned of at its line
    Spec: test/small/scene-traps.test.ts
    In: the scene dialect's traps, at the author's line
    Test: warns of a line spoken unheard on a page shown only in the dark
    Sources: the oubliette's rebuild (the lead, 9 December): a page whose head holds only in the dark (`when the pit is
      dark`) lowers its plain speech as what is seen there, never told in the dark; only a heard parenthetical
      (ScenePages.heard) or `[as …]` makes it told
    Status: closed (9 Dec, scene-traps-1209): SceneTraps warns (`script dark`) of each speech line of a page's prose,
      on a page or under a guard whose conjuncts hold an unlit place, night or the company benighted, with no heard
      parenthetical and no aspect, at its line (`bin/kyrie scene lint`). A warning, since a light of the company's own
      shows an unlit place. 0 hits in data/ (460 scripts)
    When: M22-beta, Instruments

  @OR-8382 @P2 @defect
  Scenario: A cast's temperament is one the rules hold, or an error at its line
    Spec: test/small/scene-traps.test.ts
    In: the scene dialect's traps, at the author's line
    Test: fails at the line a temperament the rules do not hold, and holds the rules' own
    Sources: the oubliette's rebuild (the lead, 9 December): ## Cast took aggressive, hungry and cowardly, which no
      temper_ of data/rules/inhabitants.kyr defines, and lowered them to a temperament nothing reads
    Status: closed (9 Dec, scene-traps-1209): SceneCast.tempers is the rules' nine (the spec holds the two lists the
      same); aggressive, hungry, cowardly (and fierce, timid, ambushing) fail at their line with the rules' nearest
      word. 0 hits in data/
    When: M22-beta, Instruments

  @OR-8383 @P3 @defect
  Scenario: A ";" inside a cost's words is named as the cause of the bracket's unread item
    Spec: test/small/scene-traps.test.ts
    In: the scene dialect's traps, at the author's line
    Test: says a ";" inside a cost's words is what cut it
    Sources: the oubliette's rebuild (the lead, 9 December): `[…; cost: It rings; the guard looks down.]` failed as
      "[the guard looks down.] is not read", naming nothing of the cause
    Status: closed (9 Dec, scene-traps-1209): an unread item just after a `cost:` or `about:` says that a ";" inside
      its text ended it, and to write a full stop or a comma. 0 hits in data/ (the error would fail the lowering)
    When: M22-beta, Instruments


  @OR-8433 @P2 @requirement
  Scenario: What is so of someone from the start said in the cast's words
    Spec: test/small/scene-values.test.ts
    In: the scene lowering's head, as values
    Test: hands the cast, a PERSON page and a persona over as the parser's own Persons
    Sources: OR-8097's census (the coordinator's round 31, 10 December)
    Status: closed (10 Dec, dialect-1210): a cast entry's `holds the yard` (a place theirs: Initially Assert holds)
      and `has spoken to you` (their piece said already, so not met as strangers: Initially Assert spokenTo) lower to
      the parser's own Initially facts, as values (SceneCast); the oubliette's Morrow and his riders say them, and its
      Kyr beside the script loses its three (test/small/mill-why reads them from the cast and finds them gone from the
      Kyr); the cast's fragment, fact for fact as its Kyr's
    When: M22-beta, Instruments

  @OR-8434 @P2 @requirement
  Scenario: A condition the glossary defines of whoever it asks of, read by other lines by its name
    Spec: test/small/scene-flow.test.ts
    In: a script's pages, flowing by links, their choices under them, its conditions in words
    Test: refuses what is no condition, words the glossary lacks, and a link to no page; names a page that leads nowhere
    Sources: OR-8097's census, the most reusable of its forms (the coordinator's round 32, 10 December)
    Status: closed (10 Dec, dialect2-1210): a glossary line `<name>(you): <condition of you>` (the one place a
      predicate is written) is a query of one argument, the parser's own (SceneValues.query: its condition read as
      written, whom it asks of its argument a, as the engine reads a query's own; you in a query is the company to
      the engine, and a talk's grounds had read it so); other lines read it by its name (`you are in the mill:
      inMill(you)`); one not of you, said twice, or a phrase with brackets in its words is said at its line. The
      oubliette's inMill and clear move into its glossary, its Kyr beside the script 10 statements to 8; the head's
      fragment (test/small/scene-values) fact for fact as its Kyr's; its twin written by ModuleWriter.query, so the
      core's generated Kyr does not rise (178 sites, 119 read back)
    When: M22-beta, Instruments

  @OR-8436 @P2 @requirement
  Scenario: How someone is seen near them, said in the cast's words
    Spec: test/small/scene-values.test.ts
    In: the scene lowering's head, as values
    Test: hands the cast, a PERSON page and a persona over as the parser's own Persons
    Sources: OR-8097's census, its second form (the coordinator's round 33, 10 December)
    Status: closed (10 Dec, leak-1210): a cast entry's `seen when <words>: …` (theirs, <id>_seen) or `seen <name>
      when <words>: …` (<id>_<name>) is an observation of them, told near them, its condition in the glossary's words
      (SceneCast.seen; SceneValues.observe near); words the glossary lacks said at the line (test/small/scene-flow).
      The oubliette's two of Wenna (wenna_seen, wenna_bitter) move into its cast, its Kyr beside the script 8
      statements to 6; the cast's fragment fact for fact as its Kyr's; the core's generated Kyr holds (178, 119)
    When: M22-beta, Instruments

  @OR-8483 @P3 @requirement
  Scenario: An act's price said once in Kyr, and a thing used up said once
    Wanted: `for <n> gold` on a Kyr Action and Topic (paid to the one the act is with, or spent) and `using up <kind>`, lowered to the guard and the changes written by hand today (323 guarded prices in 54 owners, 168 purse-to-purse handings in 34, 88 things used up, on 1 December), so that the gold's continuity is the form's in Kyr as it is in the scene dialect (OR-6504's dialect half, closed 13 December: payTo); converted by codemod owner by owner, the corpus digest unchanged | split from OR-6504 (kyr-corpus-anatomy-1201.md §5.5)
    Status: open (13 Dec)
    Note: first slice, 10 Dec (price-1210): `Action … [with <someone>] for <n> gold { … }` (Kyr.ohm's ActionPrice),
      lowered by ActPrice to what the acts wrote by hand: quantity(actor, gold) >= n after the act's own Requires, and,
      first of all on success, the gold taken from the company and handed to the one the act is with (OR-6503's with),
      or spent where it is with no one. The codemod (scripts/kyr-price.ts) says so where an act wrote both the guard
      last and the payment first, and where the gold goes where the form says (an act with no one that hands the gold
      to someone is left: the form names its payee by with), each file proved to make what it made (KyrWith.made);
      the Dorothea converted (its three spent prices: the Hesper's passage, the salt lighter, Rudd's slate), the corpus
      digest written again for those files alone. The hand-written price guards counted (Requires clauses asking
      quantity(actor, gold) >= n: 168 to 165), held by ratchets.json (prices.handwritten) and test/small/act-price; 30
      files of the corpus hold acts the codemod would convert, 24 proved the same and 6 not (each left, its difference
      to be read in its round). Left: the form on Topics (their when and effects), and `using up
      <kind>`, the 88 things used up
    When: M22-beta, Instruments

  @OR-8580 @P2 @requirement
  Scenario: An effect said without its verb: a fact becomes so, not so, or a measure moves
    Wanted: "Saying 'Assert' everywhere is clunky, why not 'Let' and save three characters? Unless there is some
      semantic difference here. In general our commands in Kyr feel overlong." Inside an effect block a bare fact is what
      becomes so, `not` what stops being so, a measure takes its arithmetic (`On success { rung(bell). not lit(lamp).
      gold(actor) - 3. }`): not "Let", which in nearly every language binds a name, as Kyr's own ?m and parameters do.
      The corpus says Assert 14,569 times in its .kyr files and 2,922 in its scenes, Retract 2,163 | the owner, 14
      December (asks/2026-12-14-perf-kyr-platform.md (archived: docs-decisions-2026-12-28))
    Status: open (14 Dec)
    How: a grammar alternative beside Assert and Retract, lowered to the same Change; a codemod proved file by file to
      make what it made (as OR-6503's and OR-8483's); the old forms deleted once the corpus has moved (canonical
      vocabulary only)
    When: M23, Instruments

  @OR-8581 @P2 @direction
  Scenario: How Kyr builds a World, from a blank slate
    Wanted: "Start articulating a top-down idea of how Kyr creates a World … 'Okay, from a blank slate, here's how Kyr
      builds a World. These are the sorts of things you can do...' … a language-side statement of development intent
      (although still probably short of formal spec)." In order: kinds and entities; places and the ways between them;
      people and groups; facts and measures; acts (their guards, resolutions and outcomes); rules (what follows of
      itself); what is seen and said (observations, topics); aims and endings; and generation (Deem's templates, a
      country installed). Each with what an author can do with it, an example from the corpus, what the runtime adds
      (time, fights, consequences told), and where the formal analysis (asks/2026-12-10-kyr-formal-analysis.md (archived: docs-decisions-2026-12-28)) and
      ground-up-kyr.md stand beside it | the owner, 14 December (asks/2026-12-14-perf-kyr-platform.md (archived: docs-decisions-2026-12-28))
    Status: open (14 Dec)
    How: packages/kyr-lang/doc/design/how-kyr-builds-a-world.md, short of a formal spec, each example a fragment its
      spec plays (a Tiny world), so the statement stays true
    When: M22-beta, Instruments

  @OR-8662 @P2 @requirement
  Scenario: An act done before someone or something, present and unspoken to
    Wanted: The lead's ruling as creative director (15 December, the owner having asked for one, OR-6503's remainder):
      `Action <id> "…" [at <place>] before <X> { … }` lowers as `with` does (the company's guard, at(X, site), then the
      act's own Requires) but sets no Speaker. Presence is the one concept; speech is the one thing `with` adds.
      "Before" reads as English ("done before the sentries", "light the lamp before the shrine") and is no keyword
      yet (`near` and `beside` anchor observations). Then the 541 acts of exactly that shape that name no Speaker
      (people present but not spoken to, groups, things) are converted by scripts/kyr-with.ts, each file proved the
      same. The irregular rest stays as written, none provable mechanically: 315 with the presence mid-guard, 46
      without the company's guard, 51 with the person elsewhere | the lead, 15 December (OR-6503's report)
    Spec: test/small/act-with.test.ts
    In: an act done before someone or something
    Test: is the act that writes them there, and is spoken with no one
    Status: closed (16 Dec, before-1216): Kyr.ohm's ActionWith is `with` or `before` (one or the other, never both);
      ActPlace lowers before as with but sets no Speaker, and its price is spent. The codemod wrote 526 acts in 206
      files as `before`, in eight batches, each file proved the same (read among the canon's things and its folder
      where alone it is refused; a file refused both ways is no longer passed as proved) and the corpus digest
      written again for those files alone. The rest of the 541 left, each named in OR-6503's third note
    When: M22-beta, Instruments

  Scenario: The oubliette is its script alone, no Kyr beside it (OR-8097)
    Spec: test/small/opening-scene.test.ts
    In: an opening in scene form
    Test: lowers the oubliette's stakes, talk, facts, witnesses, aims and clock from the script alone

  Scenario: A phrase said twice in a script's glossary is refused at its second line, the first named (OR-11257)
    Spec: test/small/scene-flow.test.ts
    In: a script's pages, flowing by links, their choices under them, its conditions in words
    Test: refuses a phrase said twice in a glossary at its second line, and names the first

  Scenario: A talk page's line told nowhere, or guarded inside an answer, is refused at its line
    Spec: test/small/scene-traps.test.ts
    In: the scene dialect's traps, at the author's line
    Test: refuses a talk page's line told nowhere, or guarded inside an answer that tells it whatever holds

  @OR-11118
  Scenario: A front matter's long entry is said over more lines, a list a line to an item (OR-11118)
    Spec: packages/kyr-lang/test/front-matter.test.ts
    In: a front matter's entry
    Test: that says nothing on its own line is a list, a line to an item, read as the one line is

  Scenario: What a brick's front matter says wrongly of a socket is said at that socket's own line (OR-11118)
    Spec: test/small/bricks.test.ts
    In: a brick
    Test: holds only a brick of a lower order: a round, or a stake there is none of, is refused at its line

  @OR-9771 @P3 @direction
  Scenario: A thing taken past a danger, kept as the thing in hand and not a flag
    Wanted: The oubliette's iron bar is a private flag (barTaken: "Take the iron bar off the wheel-shaft", read by its
      means incident, two aims and the race-grating's lever) where the world could keep the bar itself, in hand, as the
      adit's old pinch-bar now is (an item of ## Things of the catalog's kind, OR-9162). Two things stand between: a
      take that waits on a condition (the bar is reached only past the rats), and a bar told apart from a crowbar the
      life carries already (holding a crowbar is not holding Aled's) | OR-9162 (adit-1224): the item form checked
      against the oubliette
    Status: open (24 Dec)
    How: an item's take guarded in ## Things (`taken when <words>`), its holding read by the item's own id
      (ownedItem), never its kind; the oubliette's barTaken retired with it, its pin and players the same
    When: M22-beta, World

  @OR-9772 @P3 @direction
  Scenario: A try spent whatever came of it, said in the script's words
    Wanted: Kyr spends a check's try on failure as on success (`Resolve check(…) once.`, WorldConstructs.tried: a latch
      the world keeps for each binding), but the dialect's `once` is the act's receipt, written on success alone; so a
      talk or a trick tried and failed keeps a flag of the script's own, the adit's ivorDeaf and ivorWise and the
      oubliette's rebuffed and duped (each a glossary phrase, a guard and an act). A bracket item for it, read as Kyr's
      tried, retires the adit's two; the oubliette's two are read besides by its aims (the talk spent), which want the
      tried latch read by its act's name, as done(<act>) reads a receipt | OR-9162 (adit-1224): the two flags it left
    Status: open (24 Dec)
    How: SceneOptions' bracket (`one try`), lowered to the action's tried field; a read of it (`tried(<act>)`) beside
      done(<act>) in WorldReceipts, settled as the module is made
    When: M22-beta, Instruments

  @OR-11258 @P2 @requirement
  Scenario: A script's condition is a question, and what a choice changes is said at the choice
    Spec: test/small/scene-flow.test.ts
    In: a script's pages, flowing by links, their choices under them, its conditions in words
    Test: writes nothing for a link to a page that says when it stands, and names the page a choice may leave shut
    Wanted: A link to a page writes whatever its condition would take to be true ("-> the pit, lit" lights the pit), so a
      change to the wording of a condition changes what a choice far from it does. A link writes nothing of itself; the
      lint names a page that a choice may leave shut and which fact is missing; a script with a glossary may still say a
      condition straight in Kyr; naming a condition, or taking a name away, leaves the module the same | a review the
      owner passed on, 24 December (asks/2026-12-24-language-review.md; DR-410)
    Status: closed (25 Dec, lang-1224): a link to a page that says when it stands writes nothing (SceneLinks.writes);
      one with no condition is opened by its flag, as it was. The lint warns at the choice's line of a page it may leave
      shut, by what holds where the choice is offered and what it does, and names each fact missing (WordedFacts, over
      no world). A term of a condition may be Kyr as it stands. Two choices leaned on the old way, both the
      oubliette's: a match that takes, and Wenna's steel; each says `(the pit is lit)`. All 701 scripts of the game and
      its fixtures lower to the modules they did · before: open (24 Dec)
    When: M22-beta, Instruments

  Scenario: A condition said straight in Kyr is the phrase that names it
    Spec: test/small/scene-flow.test.ts
    In: a script's pages, flowing by links, their choices under them, its conditions in words
    Test: reads a condition said straight in Kyr as the phrase that names it, in every script with a glossary

  Scenario: The lint names a page a choice may leave shut, and the fact it lacks
    Spec: test/small/scene-diagnostics.test.ts
    In: a scene script's diagnostics
    Test: warns at a choice's line of a page it may leave shut, and says which fact is missing

  Scenario: A choice goes where its last line says, whichever kind of line it is (OR-11273)
    Spec: test/small/scene-flow.test.ts
    In: a script's pages, flowing by links, their choices under them, its conditions in words
    Test: goes where the last line under a choice says, whichever kind of line it is

  @OR-11259 @P2 @requirement
  Scenario: Words changed in a script leave its acts who they were
    Spec: test/harmless-edits.test.ts
    In: an edit of a script that says nothing new of its play
    Test: leaves every act, id and change as it was: a label changed, a page moved, a phrase added
    Wanted: A choice's id is made of its label, so "Look over the toll-dish" said "Examine the toll-dish" is another act: a
      receipt, a kept trace or a once that names it is lost. A label changed, a page moved, a phrase added and unused:
      each leaves every id and every change of the module as it was, or is refused with the id to write | a review the
      owner passed on, 24 December (asks/2026-12-24-language-review.md; DR-410)
    Status: closed (25 Dec, lang-1224): the three edits made in memory to every script the game holds, 699 files, and the
      modules compared (test/support/harmless-edits). None changes an id or a change that something reads: a choice that
      `done(<act>)` reads must say its own name, and is refused at its line until it does, the name to write given
      (SceneActNames); two choices of the oubliette do now, under the names they had. An act nothing reads is still named
      by its label. A label said on two pages names each act by its page, where the two had changed places with their
      pages. What a page moved can still change is who a line is said by, in seven lines (OR-11275) · before: open (24
      Dec)
    When: M22-beta, Instruments

  Scenario: An act read by the name its words gave it is refused, and the name to write said
    Spec: test/harmless-edits.test.ts
    In: an edit of a script that says nothing new of its play
    Test: refuses an act read by the name its words gave it, and says the name to write

  Scenario: An act said on two pages is named by its page as well
    Spec: test/harmless-edits.test.ts
    In: an edit of a script that says nothing new of its play
    Test: names an act said on two pages by its page as well, whichever comes first

  Scenario: The adventures' scripts keep their acts under the same edits
    Spec: test/harmless-edits-corpus.test.ts
    In: an edit of an adventure's script that says nothing new of its play
    Test: leaves every act, id and change as it was: a label changed, a page moved, a phrase added

  Scenario: A difficulty, an easing or a harm is said one way in a script (OR-11274)
    Spec: test/harmless-edits.test.ts
    In: an edit of a script that says nothing new of its play
    Test: refuses one difficulty, one easing or one harm said two ways

  @OR-11271 @P3 @requirement @deferred
  Scenario: A change has a name of its own, used by an act, a script's choice and a process
    Wanted: A Query names a question for every reader; a change has no such name outside a script (Mercy's phrases) or a
      Verb's narrow form. A named change with typed roles, what it needs and what it writes, called alike by a Kyr act, a
      script's choice, a check's outcome and a process; no loop, no recursion, nothing read that it does not say | a
      review the owner passed on, 24 December (asks/2026-12-24-language-review.md; DR-410)
    Status: deferred (26 Dec, the lead's: Tethys's three acts, which each wrote the same facts, now write one, and the core's log
      teaches the rest by the form Kyr has, played alike in timing, record, aims and words; the comparison is in
      doc/architecture/mission-22/beta/authoring/2026-12-26-tethys-favour.md. Taken up again when a repetition is found that
      neither a line that teaches nor a rule waiting on a fact can carry, in two places at least)
    How: a group of the Change values that stand, with parameters, filled as the module is made; proved first on one
      change three situations write each in its own way
    When: M22-beta, Instruments

  @OR-8052 @P2 @requirement
  Scenario: A module's turn does not depend on how its declarations are split across files
    Wanted: [requirement] A module's turn does not depend on how its declarations are split across files. In whaleface, keeping the raised Kyr in the script's order moved the rule-then-ending turn by one step, and reach fell 113→112. Within a module, rules are asked once a pass in declaration order (OR-7793's closing kept that default; `Rules settle.` is opt-in). Across files, that order is the file order (sorted names, e.g. src/cli/scene-lint.ts:41 `readdirSync(dir)….sort()`), which an author does not see and raising changes. Wanted: a raised or multi-file module is order-free within a watch: `Rules settle.` by default for modules raised to scenes, or the lowering keeps the source module's declaration order. Lint warns where an Ending's or Event's condition reads a fact a later-declared rule asserts in the same pass. Acceptance: whaleface's reach at 113 with its Kyr in any file order; a fragment with a rule and an ending in two files, both orders, the same turn (the oracle agreeing). Measured (orderfree-1214, 8 Dec): two causes, not one. (1) Rules: raising whaleface puts tow.kyr's kept rules (whale_hangs…haul_three) before the script's (sag_drift, whale_down), 19 pairs of rules with one reading what the other writes reordered; across the 20 held-back adventures 4 (the Long Man) to 87 (Low Water) such pairs. `Rules settle.` makes that order irrelevant, now for the whole module (OR-8077). (2) Offers: the menu lists people and acts in declaration order, and the raise reorders them (whaleface: Rhodri raised into the script, Tippet kept as Kyr, so Tippet is offered first; 31 to 1,186 pairs of acts reordered an adventure). The curious player takes the first offer, so reach walks another path: whaleface 113→112 with or without settling, Wet Drusilla 197→196, skerrow 781 (ended)→682 (did not end), the Long Man seen 37→36; wrongboat and the Lull hold. Making either order canonical moves unraised adventures (settling by default moves some thirty specs, OR-7880; ordering offers by a key moves the menus and reach of every adventure), so the remainder is a language call: a canonical offer order, or a raise that keeps each kind's order (keeping as Kyr what would jump a kept declaration) | raise builder, 8 Dec (whaleface)
    Status: open (8 Dec; the lead's decision, 8 Dec: the raise keeps authored order, each kind's declarations in their order as written (scripts/scene-raise.ts, raise-1214); no runtime canonical order, no settling by default now)
    When: M22-beta, Instruments

  @OR-8056 @P3 @requirement
  Scenario: The scene script can say that a speech is untagged on a talk's first line
    Wanted: The scene script's speech convention forces "(CONT'D)" on a talk's first line whenever the prose left it untagged ("WENNA (CONT'D). Wenna Hale…"): the script cannot say "untagged" plainly, so raised lines read wrong | the raise builder (raise-1214, 8 December)
    Status: open (8 Dec)
    When: M22-beta, Instruments

  @OR-2110 @P2 @requirement
  Scenario: A declared verb is looked up by its head, so reading does not slow as verbs move
    Wanted: A sentence of a declared verb is dearer to read than its grammar alternative was: the generic verb phrase (`VerbCall = ident VerbWord*`) matches Deal's and Heal's 138 catalog sentences in 33–37 ms where their alternatives took 25 (the least of 41 passes, 28 November), and the 329 census sentences parse in 102–111 ms where they took 92–101; the binding itself (VerbIndex.match) is 0.2 ms for 157 clauses. Neither a lexical phrase (`verbText`) nor trying the declared verbs before the grammar's words moved it. Wanted, the design's indexed head (typed-vocabulary.md, "Parse cost"): a verb's head looked up once and its phrase template compiled, so that compilation does not regress as verbs move | verbs-1128, OR-1332's parse cost measured before and after each verb
    Status: open (28 Nov): measured with the census's own sentences, warm, in process; the world's start is not measured
    When: M22-beta, Instruments

  @OR-12280 @P2 @requirement
  Scenario: A bracket's condition is written after when, if or unless, in Kyr or in the glossary's words
    Spec: test/small/scene-script.test.ts
    In: the scene script
    Test: reads either kind of condition after when, if and unless alike
    Wanted: `[when …]` took Kyr alone, `[if …]` and `[unless …]` a phrase alone, and the refusal did not say so | The Bumping at Fendley's friction (adventure/bounds, 26 December)
    Status: closed (26 Dec, friction-1226): each of when, if and unless takes Kyr or a phrase of the glossary (SceneHeads.guard)
    When: M22-beta, Instruments

  @OR-12281 @P2 @requirement
  Scenario: A Route is several people's, each leg from an hour of the day
    Spec: test/small/clock-routes.test.ts
    In: a Route
    Test: is several people's who go together, each leg from an hour of the day as the clock says it
    Wanted: a Route moved one person, its legs counted in watches from the start: a procession of three was nine events, and "from one in the afternoon" a sum done by hand | The Bumping at Fendley's friction (adventure/bounds, 26 December)
    Status: closed (26 Dec, friction-1226): `Route walk for vicar, clerk and child { … from hour 13 … from day 2 hour 9 }`; the first day begins at eight
    When: M22-beta, Instruments

  @OR-12287 @P2 @requirement
  Scenario: A country's days are counted from the company's coming, by no rule of its author's
    Wanted: a day counted from when the company comes, said once in the shared rules. Crowle, Drumble, Gaddow, Longline and Quiet in the Sky each write `Rule comes when within(party, country) and not come(party)` and a sum of their own beside it | The Bumping at Fendley's friction (adventure/bounds, 26 December)
    Status: open (26 Dec)
    How: a measure that is a difference (`stay(party, country)`), as ClockShift moves a module's own `day(clock)` and no
      shared measure's
    When: M22-beta, Instruments

  @OR-12289 @P3 @requirement
  Scenario: A mark is placed by what people remember of it
    Wanted: where a thing stands settled by which of several people's memories the company has put together, the memories disagreeing | The Bumping at Fendley's friction (adventure/bounds, 26 December)
    Status: deferred (26 Dec): one adventure asks for it, and there is a way that works: an Inference over the memories found, and a drawn die for which is true. Taken up when a second asks
    When: M22-beta, Instruments

  @OR-12777 @P2 @requirement
  Scenario: A choice of a talk takes time, and its OTHERWISE: does something
    Spec: test/small/scene-traps.test.ts
    In: the scene dialect's traps, at the author's line
    Test: lowers a talk's choice that takes time, or whose failure does something, as an act with them
    Wanted: a choice of a SCENE takes time, and does something where its check fails. Both were refused, and the author sent to a SITUATION with the person | both friction.md of the Straw King (adventure/strawking, adventure/the-tuning-of-saint-orrin), 27 December
    Status: closed (27 Dec, strawking-1227): such a choice is lowered as an act with that person, offered where they stand; a question of theirs (`[asks]`) and an answer to it stay talk, and say so
    When: M22-beta, Instruments

  @OR-12778 @P2 @requirement
  Scenario: A spec sets a drawn die, and compares as a guard does
    Spec: packages/kyr-lang/test/adventure-specs.test.ts
    In: an adventure's spec, given its ground
    Test: reads a figure made so, as a drawn die, apart from a fact made so
    Wanted: a spec sets a die the world draws, and compares a figure as a guard does. A spec of one year's troubles had to search for a seed that drew them, and wrote `= 3` where a guard writes `== 3` | both friction.md of the Straw King (adventure/strawking, adventure/the-tuning-of-saint-orrin), 27 December
    Status: closed (27 Dec, strawking-1227): `Given measure rider() = 2.` before the first page, and `Expect measure x() == 3` beside `= 3`; the figure set and read in play is test/small/spec-play-claims
    When: M22-beta, Instruments

  @OR-12779 @P2 @requirement
  Scenario: A scene's choice that cannot be taken back is asked again
    Spec: test/small/scene-traps.test.ts
    In: the scene dialect's traps, at the author's line
    Test: writes what a choice cannot take back as the question asked before it
    Wanted: a choice that cannot be taken back is asked again before it is done, from a scene. Kyr's `Grave` did it and no scene could say it, so each village built its count of three decrees by hand and spent one on a press | both friction.md of the Straw King (adventure/strawking, adventure/the-tuning-of-saint-orrin), 27 December
    Status: closed (27 Dec, strawking-1227): `> [grave: That is one Great Edict of your three.] …`, of an act or a talk. The budget itself needs no new rule: three of a kind held and one a choice needs, as the Edicts' beans are (doc/dev/authoring.md, 4)
    When: M22-beta, Instruments

  @OR-12860 @P2 @requirement
  Scenario: An ending says more where more holds
    Spec: packages/kyr-lang/test/ending-also.test.ts
    In: what an ending tells besides
    Test: is told after its words, each where it holds, in the order written
    Wanted: an ending's words may differ by one fact without another ending. Three of the hill's five endings differed by one relation, and what the company had bought was kept in the world and told in none of them | the friction.md of The Hill Goes Home (adventure/soulby), 27 December; and OR-405, OR-421 and OR-1115 before it
    Status: closed (27 Dec, soulby-1227): `Ending x "…" when … "…" also when barnPaid(party) "…".`, which an ENDING page writes as its guarded lines, after the rest: `[when barnPaid(party)] *…*`; told as it is reached, each where it holds, and never after
    When: M22-beta, Instruments

  @OR-13208 @P3 @defect
  Scenario: An aim in a script leads toward someone not yet found, by where they are gone in after
    Wanted: Kyr's Objective says `toward mara by square`, and a script's aim refused the same words: "binds to nothing"
      | aims-1229, 28 December
    Spec: packages/kyr-lang/test/scene-names.test.ts
    In: what an aim in a script leads toward
    Test: is whoever it names, by where they are gone in after
    Status: closed (28 Dec, aims-1229): SceneAims.led; a name with the word "by" in it is still read whole; authoring.md
      says it
    When: M22-beta, Instruments

  @OR-13219 @P3 @defect
  Scenario: An aim is toward the place of the id it gives, in the lint as in play
    Wanted: `toward orchard` was read as Windfall's trees, "the orchard", and not as its place of that id; and the lint,
      which lowered a folder's scripts without the Kyr beside them, said of a place named in full there that it bound to
      nothing | aims-1229, 28 December, CI's language job and its reworded corpus
    Spec: test/small/script-binding.test.ts
    In: the binding of every script
    Test: binds an aim toward a place that the folder's Kyr declares
    Status: closed (28 Dec, aims-1229): an id is read before any name, and the lint reads the folder's Kyr as the
      module's loading does. No other aim in data/ leads elsewhere by it: all 494 were read before and after
    When: the language lane

  @OR-13782 @P1 @direction
  Scenario: The shape of a place is a value the theme templates compute
    Wanted: A topology drawn, merged, inherited and
      composed as any value of the JSON theme templates is: a path, a branch, a cycle, an enclosure, a threshold, a
      complex within a complex. What stands in a place kept apart from what happens there | the owner, 30 December (asks/2026-12-30-beta-to-gamma.md, DR-627)
    How: acceptance: one dungeon and one town quarter organised by it, where a way barred, a way round and a way back are
      real to whoever walks them; no second map and no new language; the author's side is OR-7960
    Status: open (30 Dec, graphs-1230): the forms are functions of a Deem expression, and what must hold of a draw is
      checked (doc/design/2026-12-30-graphs-from-children.md; test/small/place-forms, place-templates, place-ids); an author
      prints one (`bin/kyrie deem place`; test/small/place-print); and the ring and the gauntlet are written so, 3000
      floors the same byte for byte. Left: the dungeon and the town quarter organised by it, a wing within a wing first
    When: M22-gamma, Instruments

  @OR-13927 @P2 @requirement
  Scenario: A condition means the same written out and given a name, to the compiler, the page and the lints
    Wanted: The walk that finds a Query asking itself stops at a comparison (query-cycles.ts), so that one inside a
      count compiles and overflows; an unknown nothing binds is refused in a rule and let through in a Query; and the
      page and the lints read a price or a refusal by its shape and lose it under a name | the owner, 30 December
      (asks/2026-12-30-defects-by-cause.md, DR-639)
    How: first one walk over every kind of Kyr expression, with its scope, for cycles and binding; a kind it does not
      know is an error of the walk's own, never an empty answer. Then one way to look into a condition, named or not,
      that keeps parameters, alternatives and negation as they are. Acceptance: OR-11553 and OR-11554 by the first;
      OR-11556 and OR-11557 by the second; no text of the corpus newly refused without its fault being shown
    Spec: packages/kyr-lang/test/query-cycles.test.ts
    Test: refuses one that reads itself in a count or a sum, by the names it goes round by
    Test: refuses an unknown nothing binds in a Query as in a rule, in the same words
    Test: says so where it meets a kind of expression it does not know
    Spec: test/condition-named-readers.test.ts
    In: what is read of an act's condition, written out and named
    Test: is the same price, the same refusal and the same lesson
    Spec: test/condition-named-lint.test.ts
    In: a lint asked of a condition written out and named
    Test: says the same of it, and what is true of it
    Status: closed (31 Dec, conditions-1231): one walk over every kind of expression, with what binds where, for cycles and
      binding (ExpressionWalk); and one way to read a condition by its shape, named or not, its parameters, alternatives
      and nots kept (SaidOut), for the page's readers and the lints. No text of the corpus is newly refused. Whether a
      scenario may wait unneared, read by the name still, is its own row, OR-13858
    When: M22-beta, Instruments
