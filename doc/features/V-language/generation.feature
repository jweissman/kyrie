# V. Language › Kyr and Deem.
# A capability of the feature map (doc/architecture/feature-map.json): its words, then its proof. A met
# scenario names the spec that proves it (Spec, In, Test); a wanted one says what we add and how
# (doc/architecture/registers.md). Run: bun scripts/features.ts run <this file's name>.
Feature: Generation and tables

  Scenario: keeps every SRD spell and every local executable spell visible and selectable through Deem
    Spec: test/srd-fidelity.test.ts
    In: the SRD fidelity census
    Test: builds the SRD spell manifest from the current catalog

  Scenario: keeps every core SRD feat and every local feat or perk visible and selectable through Deem
    Spec: test/srd-fidelity.test.ts
    In: the SRD fidelity census
    Test: keeps every core feat and every local feat or perk visible and selectable through Deem

  Scenario: A template's draws keyed by group
    Spec: test/small/keyed-draws.test.ts
    In: a template's draws, keyed by group
    Test: draws each other group as it was when a group is put in first or two are moved

  @AB-12 @P2 @direction
  Scenario: A Deem template that invokes Kyr (a drawn fact selecting an authored section)
    Wanted: A Deem template that invokes Kyr (a drawn fact selecting an authored section)
    Status: open (19 Nov, re-checked)
    How: no Deem template selects an authored Kyr section by a drawn fact; AU-10's Deem-to-Kyr pipeline is the same
      gap
    Sources: R75, R29, R55
    When: M21 (authoring), lead

  @AU-04 @P2 @direction
  Scenario: Kyr time and state forms
    Wanted: Kyr time and state forms: State … when / Retract; a die rolled once; Reset; named clocks and table draws;
      cycles; computed measures; schedules; tick order and the Slay lag; Set … at the action's end; a change's
      duration; windows missed by waits; rules a pass late; once-only rules, money, timers
    Status: open (19 Nov, re-triaged from deferred)
    How: a grab-bag of Kyr time and state forms, not one system; some exist since (Retract, a StatePart, Occasion and
      Pursuit in src/lang/Kyr.ohm), the rest (Reset, named clocks and table draws, schedules, a change's duration,
      once-only rules) not. Wants splitting into one row a form, each checked against Kyr.ohm and the first hour's
      need; not split in this pass. Was: Deferred / open (8–10 Nov); seen again in A Voice for Hexworth's friction,
      adventure/hexworth, 20 November, difficulty 2: a Query cannot return a number, so the pot's weight was
      `potAtLeast(n)` and its sums repeated in each rule (a computed measure, an arithmetic Query)
    Sources: M19-98, M19-128, M19-197, M19-240, M19-248, M19-249, ARV-M2, AUT-09, FWR-05, LOR-09, LOR-13, QTC-14,
      QTC-A02, QTC-A20, BOF-08, UNT-235, UNT-236
    When: M21

  @AU-10 @P2 @direction
  Scenario: Deem: module-local tables, weighted and conditional choice, generated families
    Wanted: Deem: module-local tables, weighted and conditional choice, generated families; draw order re-rolls worlds
      (undocumented); the Deem dossier → composition kit → Kyr role-binding pipeline
    Status: open (19 Nov, re-checked)
    How: the draw order now documented (DC-04, trail 05); module-local tables and the dossier-to-role pipeline not
      built
    Sources: AUT-25, BRF-18, M19-202, headless §6–7
    When: M21, lead

  @AU-51 @P2 @direction
  Scenario: `verify` takes no seed, so a module's seeded branches (Marlin's tray pewter on some seeds, tin…
    Wanted: `verify` takes no seed, so a module's seeded branches (Marlin's tray pewter on some seeds, tin on others)
      are reached only by its journeys; and nothing summarises which Deem rolls a game rolled (A Voice for Hexworth's
      friction, adventure/hexworth, 20 November, proposal 3)
    Status: open (20 Nov)
    When: M22, authoring

  @KX-02 @P2 @direction
  Scenario: Deem's lookupUnique ignores the seed (node_modules/deem/src/Template.ts
    Wanted: Deem's lookupUnique ignores the seed (node_modules/deem/src/Template.ts: no randomFunc passed, so
      Math.random): used only by the Orsino registry's sources today, not by world generation, but any template that
      uses it is not deterministic (the KX-01 experiment, 19 November)
    Status: closed (28 Dec, deem-seed-1228): fixed in Deem itself (12cebde), the runtime's seeded stream passed as
      lookup and select pass it; Kyrie's pin moved to it
    Spec: test/small/deem-unique-seed.test.ts
    In: Deem's unique draws
    Test: draws the same unique names from the same seed
    When: M22, lead

  @KX-04 @P2 @direction
  Scenario: Kyr expressivity, what the lodestar experiment recorded for later (split from KX-01, 20 November
    Wanted: Kyr expressivity, what the lodestar experiment recorded for later (split from KX-01, 20 November;
      doc/architecture/reviews/kyr-authorability-2026-11-19.md (archived: docs-compact-2026-12-28) §3): the item categories closed, a new category (an
      instrument with its own trade and slot behaviour) needing TypeScript (F2); Deem fills only slots declared ahead
      and cannot create instances, unbounded generation being the .kyrt route in TypeScript (F3); no unshipped home in
      data/ for an experiment or a third-party module, everything under data/ the page's bundle (F5); placing a kind
      across generated countries needing a new .kyrt template imported by name from TypeScript (F6)
    Status: open (20 Nov)
    When: M23

  @OR-150 @P2 @requirement
  Scenario: Narration grounded in perception, questions as semantic objects, generative minimalism (the…
    Wanted: Narration grounded in perception, questions as semantic objects, generative minimalism (the owner, 20
      November): each descriptive assertion with its source (sight, hearing, touch, smell, speech, memory, inference,
      introspection, the supernatural), narrating only what the protagonist can perceive or know, the few facts that
      matter now; an NPC's immediate question, a question the protagonist knows is open, and an investigative question
      adopted as a self-directed blue focus (apart from the golden undertakings), with riddles, mysteries and
      philosophical questions resolving differently; interrogative syntax kept for real questions. A small experiment
      (several observations, a direct question, an investigative question, an illusion) to find whether Kyr needs new
      concepts; studied in the authoring and projection models, not as another prose lint | the owner's playtest of
      the deployed build, 20 November, night
    Status: open (20 Nov)
    How: a design investigation
    When: M22, authoring

  @OR-2153 @P2 @direction
  Scenario: Three Kyrs in medallion layers
    Wanted: Three Kyrs in medallion layers: Effect Kyr (abilities and item effects), World Kyr (scenes, conversations,
      the world's declarations) and, to come, Mercy (Ontology Kyr: acts modelled in the world and issued as the
      engine's commands, the rules engine written in it, reflection given the lower levels through its ontology). Base
      first (KyrCore, Effect on it, World on Effect, Mercy on World), embedded by production never by string, one
      symbol table, one silver form; bronze authored sources only, silver written by the compiler and by generators,
      gold the closures, facts and views; nothing but an author and the compiler reads or writes Kyr text | the owner,
      28 November (doc/design/direction-2026-11-28-two-kyrs.md)
    Status: open (28 Nov)
    How: a direction, taken up by OR-2154 to OR-2157 and the silver form's note
    When: M22-beta, Instruments

  @AU-11 @P3 @direction
  Scenario: Missing authoring tools
    Wanted: Missing authoring tools: `kyrie new table` and `new generator`, `kyrie stats` and `info`, a placement
      report, a backgrounds lister, a simulate readout, author scaffolding with no engine edits
    Status: open · progress (checked 17 Nov against bin/kyrie)
    How: there are `new` (adventure, scene, item, chapter, character, site), listers for ancestries, species, classes
      and abilities, `countries` (where each authored country lies: a placement report), `reach` and `forecast`; still
      none: `new table`, `new generator`, `info`, a backgrounds lister (`stats` since 29 Nov: OR-2361)
    Sources: UNT-120, UNT-122, UNT-205, UNT-223, BRF-56, BRF-57, BRF-60
    When: M21, lead

  @AU-34 @P3 @direction
  Scenario: Deem was not used
    Wanted: Deem was not used: the houses, guests and singers could have been cast from tables for variation, but the
      author found no place where tables did not replace particular fiction with interchangeable text (doc: the
      owner's 20 November direction, Deem as Kyr's procgen headers) (The Ninth Voice's friction,
      adventure/the-ninth-voice, 20 November, item 17)
    Status: open (20 Nov)
    How: a direction
    When: M23, authoring

  @AU-58 @P3 @direction
  Scenario: A Deem table of sounds and voices (hums, strikes, the words for pitch) so that craft prose is…
    Wanted: A Deem table of sounds and voices (hums, strikes, the words for pitch) so that craft prose is not written
      afresh by every author (The Eel Bell's founder reads a bell by ear) | The Eel Bell's friction
      (doc/adventures/the-eel-bell/friction.md (archived: docs-compact-2026-12-28), adventure/the-eel-bell, 23 November), checked against main by the
      lead, 24 November
    Status: open (24 Nov)
    How: direction
    When: M22-beta, authoring, Deem

  @AU-60 @P3 @direction @deferred
  Scenario: The Eel Bell's own thin parts, as its author lists them, and its place in the world
    Wanted: The Eel Bell's own thin parts, as its author lists them, and its place in the world: it plays standalone
      from its campaign (data/campaigns/eelbell.campaign.json) and is in no country (countries.json, AU-33), because
      placing it as a province changes every new world's generation, the golden walk's and the cold captures' with it,
      which is for the golden walk's migration (OR-186) to take in one go; the eleventh hour's refrain never felt at
      the rope; no re-melt after a bad pour; tuning a narrow three-choice loop; the ringers said to come, never
      standing in the loft; the inscription never spoken; the tide's dusk relative to arrival. Not yet played by
      anyone but its author's journeys | The Eel Bell's friction (doc/adventures/the-eel-bell/friction.md (archived: docs-compact-2026-12-28),
      adventure/the-eel-bell, 23 November), checked against main by the lead, 24 November
    Status: deferred (28 Dec): to decomposition (DR-344). Was: open (24 Nov)
    How: the adventure on main, its journeys green (test/eelbell, 12)
    When: later, content

  @OR-1111 @P3 @direction
  Scenario: Wet Drusilla's Kyr, Deem and tool proposals and authoring difficulties, with AU-10, AU-40,…
    Wanted: Wet Drusilla's Kyr, Deem and tool proposals and authoring difficulties, with AU-10, AU-40, AU-59 and
      OR-781: a thing silent in a state, or told at one end of its way only (every inactive ladder's state was told on
      every visit to the deck, so its author cut each to a phrase); a module-local Deem table drawn once at install
      and readable by facts (which verse each person remembers, one of several lines for the jar; `(1d3)` at install
      was all its author found); `at(x, nowhere)` failing to load, where `nowhere` is a placement and not a place; a
      Hazard bound to a place on a deck (the crust is a rule asserting `strikes`); `Result … when` shown in the guide
      for an act, not only for rolls in text. Its `heard aboard` was already Kyr, unfound: a rule `heard within` the
      ship's site (applied at integration to the voyage's twelve rules; the guide's anchors section), so the guide's
      index should lead an author asking for it there | doc/adventures/wetdrusilla/friction.md (archived: docs-compact-2026-12-28)
    Status: open (26 Nov)
    How: direction
    When: M22-beta, Instruments

  @OR-1115 @P3 @direction
  Scenario: Over Exall's Kyr, Deem and tool proposals and authoring difficulties, with AU-24, AU-31, AU-10…
    Wanted: Over Exall's Kyr, Deem and tool proposals and authoring difficulties, with AU-24, AU-31, AU-10 and OR-781:
      `inspect --why act "<label>"` saying which clause of a Change or an Action fails (needing, when, requires), as
      `play --choices` gives no reason for an act not offered; `Observe … as sign when` read in the order written
      (`when` before `as` failed with an unhelpful error); `barred`, a shared rules' state name, a trap for any door
      an author writes; a passage named for its label ("Into St Ebba's by …") took two tries; a Change's `when`
      message shown only until it holds; weight that halves the company's pace said before it eats a window (a cask
      and a crock ate a three-hour calm); Manners a closed list (no "brave"); an ending's aftermath lines keyed to
      relations and told with it, rather than each an unanchored rule (AU-24); a Deem table for "what the barbel takes
      tonight" that a world could reuse (AU-10) | doc/adventures/over-exall/friction.md (archived: docs-compact-2026-12-28)
    Status: open (26 Nov)
    How: direction
    When: M22-beta, Instruments

  @OR-1641 @P3 @direction
  Scenario: The Pitch of the Glass's Kyr, Deem and tool proposals and authoring difficulties, with AU-57,…
    Wanted: The Pitch of the Glass's Kyr, Deem and tool proposals and authoring difficulties, with AU-57, AU-10 and
      OR-781: a follower, a person or thing that goes with the company without joining it (eighteen rules say where
      Marta, Nesta and the crate are); an action over a range (`Unstop pipe {n}`: four near-copies of one act, which
      the repeats tool flags); a rule whose words are told each time it fires (the sour pipe's rule told only the
      first, so its telling moved into `Result … when`); a `Result … when` with no plain one, which works and which
      the guide's "Words for the moment" does not say (with OR-1111); conditional effects (AU-57: one crossing written
      as three acts of exclusive conditions); module-local Deem tables for the mules' names, the day's weather and the
      keeper's stops (AU-10); the reach tool's greedy player spending a ration where a mule bars the road; `verify`
      counting the endings its journeys reach (OR-781's). Checked on main, 27 Nov: the shared rules' `shelf` and
      `shut` are said by `kyrie names` (AU-35); a journey step is a pattern, so `$` ends it, and one that matches two
      rows is kept as ambiguous and refused in strict mode | doc/adventures/pitchpass/friction.md (archived: docs-compact-2026-12-28)
      (adventure/the-glass-mule-train), integrated 27 November
    Status: open (27 Nov)
    How: direction
    When: M22-beta, Instruments

  @OR-405 @P3 @direction
  Scenario: The Weather Drove's proposals for Kyr and Deem
    Wanted: The Weather Drove's proposals for Kyr and Deem: a Chorus (several named people each giving a part, one act
      to invoke it); fates as an ending's conditions, not a hand-chained ladder of rules; a journey clock's label
      ('dusk of day 3') and a `hold until` step; a Deem table of drove-songs, so a call's third part differs by seed |
      doc/adventures/weatherdrove/friction.md (archived: docs-compact-2026-12-28) (adventure/rain-drove, 827aeebcc), 24 Nov
    Status: open (24 Nov)
    When: M22-beta, adventures

  @OR-421 @P3 @direction
  Scenario: The Leaving Supper's Kyr and Deem proposals (doc/adventures/leaving/friction.md (archived: docs-compact-2026-12-28)), with the…
    Wanted: The Leaving Supper's Kyr and Deem proposals (doc/adventures/leaving/friction.md (archived: docs-compact-2026-12-28)), with the Weather Drove's
      (OR-405): a slot choice of kinds with right and wrong marked (eight actions and eight observations stood for one
      slot); a `when` on an effect within an action (right and wrong split into paired actions); a topic's replies
      branching by `when` (six taste topics for one); an ending's epilogue reading the player's choices, and fates
      ordered by declaration not by luck; a per-play Deem draw, not only at install |
      doc/adventures/leaving/friction.md (archived: docs-compact-2026-12-28)
    Status: open (24 Nov)
    How: direction
    When: M22-beta, authoring

  @OR-671 @P3 @direction
  Scenario: Windfall's Kyr and Deem proposals and authoring difficulties, with the Weather Drove's…
    Wanted: Windfall's Kyr and Deem proposals and authoring difficulties, with the Weather Drove's (OR-405) and the
      Leaving Supper's (OR-421): a Mover, an entity that steps through an ordered chain of rooms on a clock with the
      map showing it (AB-06's and MT-05's Route, wanted a second time); an ending's settled-at time (`when
      settledFor(1 night)`); a journey step that retries a seeded check in one line; `site == orchard` in a Requires
      refused as "site is no number", where `at(actor, orchard)` was meant, and said no better; a topic in a journey
      wanting its own `Talk to` step unless the talk is open, and the journey failing hard on the difference; a
      standalone campaign's clock counted from midnight where a placed one counts from its first morning (ClockShift),
      so a rule for day 2 reads a little differently in the two. Seen again: OR-402 (four names the shared rules own),
      OR-403 and AU-59 (endings heard everywhere), AU-33 (not placed: placed at integration) |
      doc/adventures/windfall/friction.md (archived: docs-compact-2026-12-28)
    Status: open (25 Nov)
    How: direction
    When: M22-beta, Instruments

  @OR-673 @P3 @direction
  Scenario: The Going Bank's Kyr and Deem proposals and authoring difficulties, with OR-405, OR-421 and…
    Wanted: The Going Bank's Kyr and Deem proposals and authoring difficulties, with OR-405, OR-421 and OR-671: a
      Rule's `Assert knows(party, fact)` allowed where it `says`, as a shorthand for `teaches` (the error came only
      after three such rules); a `Clock` or `Phase` form in place of repeated `day(clock) >= … and hour(clock) >= …`
      (AU-04's schedules); a `Crossing`, a way whose states worsen on a schedule and whose repair is a Change;
      `inspect --why` for an act, why a Change or Action is not offered now (AU-31's kin), as `Change … needing brawn`
      offered a ranger nothing with no word of which callings carry it; a Deem table of folk who will not leave, so
      that a village's choice names its people; `bin/kyrie names` checking one name at a time, where a draw of free
      surnames would help (AU-21's kin). Seen again: OR-403 and AU-59 (endings, chapters and fates heard everywhere),
      AU-23 (no screen to look at), AU-33 (placed at integration) | doc/adventures/the-going-bank/friction.md (archived: docs-compact-2026-12-28)
    Status: open (25 Nov)
    How: direction
    When: M22-beta, Instruments

  @OR-781 @P3 @direction
  Scenario: The Calf in the Tail-Race's Kyr, Deem and tool proposals and authoring difficulties, with…
    Wanted: The Calf in the Tail-Race's Kyr, Deem and tool proposals and authoring difficulties, with AU-57, OR-405,
      OR-671 and OR-673: conditional effects (`When … { … }` in a rule's or act's effects; a third disposition for
      Maric meant editing four exclusive conditions), a `before ending` hook and fates ordered before an ending; a
      lint for an observation or topic that is the only teacher of a discovery a `when` reads, written without its
      `teaches` (a forgotten one hid a later topic silently); a Wonder's words told as discovery text, not an act's
      result, a trap its pin does not show; a first-class tide or named repeating clock, so "the spring tide on the
      third night" is not one watch number in five queries (AU-04's schedules, OR-673's Clock); a Deem hook for an
      authored adventure to draw one of N lines per visit; `verify` playing named journeys and marking each ending
      reached by a test. Seen again: Fair Weather's 5 (the tide as `hour + 24 - lag`, its lag stepped by hand; a
      declared Cycle with named phases, usable in `opening when`), AU-59 (endings heard everywhere, six listed), AU-23
      (no screen to look at), AU-33 (placed at integration) | doc/adventures/tailrace/friction.md (archived: docs-compact-2026-12-28)
    Status: open (25 Nov)
    How: direction
    When: M22-beta, Instruments

  @OR-2221 @P2 @direction
  Scenario: Kyr as a product in its own right
    Wanted: Kyr as a product in its own right: a workspace package of the statics (kyr-lang) and a small intrinsic
      reference interpreter (a module, a World and an act to the next World and a trace of why), standing without
      Kyrie, with a tiny static world as its hello-world (`kyr check`, `kyr run`), the setting's words out of the
      grammar, a manual (a reference generated from the grammar, a tutorial, the semantics written down, every example
      tested), and the owner's rubric re-scored at each milestone (28 November: expressiveness 3, type safety 2.5,
      performance 2, ecosystem 2, maintainability 2.5) | the owner, 28 November, evening
      (doc/design/direction-2026-11-28-kyr-product.md)
      Archaeology (21 Dec, P12): the languages intelligible on their own: Kyr, Mercy, Deem and the script dialect each
      with clear responsibilities, a stated semantic correspondence, tested documentation and diagnostic boundaries;
      four mutually dependent textual formats are not yet four adequately isolated languages | the owner's
      archaeology, 21 December (asks/2026-12-16-archaeology.md, P12).
    Spec: packages/kyr-lang/test/language-alone.test.ts
    In: the language alone
    Test: imports in its sources only itself and what it depends on, no file system among them
    Status: closed (31 Dec, register-1231): kyr-lang is a package that imports nothing of Kyrie, with its interpreter,
      `kyrie kyr check` and `run`, the semantics written down and a manual whose pieces are tested
      (packages/kyr-lang/test/kyr-tutorial, test/authoring-guide). The setting's words still in its grammar (worth,
      weighing, using, tame) are OR-2461's
    How: a direction; its first slice the kyr-lang package and the grammars base first (OR-2156), then the reference
      interpreter differential-tested against Kyrie's runtime, the door and the manual. Advanced (29 Nov,
      lang-10-1129): the reference interpreter (src/lang/kyr-interpreter.ts, kyr-rest.ts, kyr-bound.ts: a module, a
      World and an act to the next World and a trace of why, rules fired to rest, its only intrinsic at(entity,
      place)) and its hello-world, a room, a key and a door (src/lang/examples/door.kyr; bin/kyrie kyr check and run,
      KyrCommand), the semantics written down (doc/authoring/semantics.md) and every example run by
      test/small/kyr-reference, which holds Kyrie's runtime to the reference act by act over both examples; the rubric
      re-scored (ecosystem 2.5 → 3). Advanced (29 Nov, lang-36-1129): the manual's first chapter
      (doc/authoring/kyr-tutorial.md), the door grown into a small story (packages/kyr-lang/src/examples/cell.kyr),
      every piece and command of it tested and Kyrie's runtime held to it both ways; the rubric re-scored beside Mercy
      (no score moves). Left: the setting's words out of the grammar (OR-2156), the oracle over the fragment corpus
      (OR-2561), the manual's generated reference and the tutorial's later chapters
    When: M22-beta, Instruments

  Scenario: Kyr's manual begins with a chapter that grows the door into a small story, every piece of it tested
    Spec: packages/kyr-lang/test/kyr-tutorial.test.ts
    In: the first chapter of Kyr's manual
    Test: shows only Kyr that is the cell's, as it is written there

  Scenario: What a kit's slot asks of the land is asked together, of one set of things (OR-10485)
    Spec: test/small/slot-conditions.test.ts
    In: what a slot asks, asked together
    Test: joins a stair only to the storey its requirements are all true of, and says which ruled the others out

  @AU-08 @P2 @requirement
  Scenario: Things and kinds: a lend lint; flame and chart kinds; `_gathered` naming; scenery initial state;…
    Wanted: Things and kinds: a lend lint; flame and chart kinds; `_gathered` naming; scenery initial state; abilities
      in the catalog not all loaded; a module kind cannot be worn; items cannot be tried; nothing kept out of sight;
      denominations and wages; readable by skill; a carried item others can take; things made in play; counted offers;
      people fixed at load; per-entity measure tables; container search; charm semantics
    Status: open (19 Nov, re-triaged from deferred): a grab-bag of things-and-kinds gaps; an item kind's use effect is
      authorable since (OB-07, test/small/kind-used); the rest (a lend lint, items tried, container search, things
      made in play, readable by skill) unverified item by item. Wants splitting; not split in this pass. Was: Deferred
      / open, unverified since 6–10 Nov
    Sources: M19-93, M19-204, M19-247, M19-255, UNT-114, UNT-127, UNT-210, UNT-224, UNT-225, UNT-229, UNT-231,
      UNT-232, UNT-233, UNT-234, BOF-33, BOF-34
    Note: moved from the buglist (29 Nov, map-1129): 29 Nov, map-1129: a grab-bag of things-and-kinds authoring gaps,
      unverified item by item and wanting splitting; a defect found among them is filed on its own
    When: M21

  @AU-02 @P3 @requirement
  Scenario: The Kyr/Deem shells review, as M21 input
    Wanted: The Kyr/Deem shells review, as M21 input
    Status: open (19 Nov, re-checked): the Kyr/Deem shells review was never taken up in M21; its findings are not in
      any later row. What would close it: a read of the review against AU-04, AU-09 and AU-10, folding what remains
      into them
    Sources: amendment 7(5)
    Note: moved from the buglist (29 Nov, map-1129): 29 Nov, map-1129: a review to read and fold into AU-04, AU-09 and
      AU-10, not an observed violation
    When: M21, lead

  @OR-4004 @P3 @direction
  Scenario: Step 7
    Wanted: Step 7 (E): a bounded projection of generated social facts (person, home, trade, office, kin, ownership)
      into the assembly ledger, so a situation binds a resident rather than duplicating one (R37, R38, R85)
    Status: open (29 Nov)
    Sources: the owner (as cited); re-heard by the asks audit of 29 Nov from the bankrupt batch, where it was MT-07
      (doc/architecture/record.md)
    When: re-heard, 29 Nov

  @OR-4141 @P3 @direction
  Scenario: The Blue Hour at Woadsel's Kyr and Deem proposals
    Wanted: The Blue Hour at Woadsel's Kyr and Deem proposals, with AU-10 and OR-1641: a daily form (`Daily at 17:00
      { … }`, `Observe … on day N`; the hour is written `hour(clock) == 17` in each of eleven observations and
      endings); a Change from several states (four near-copies of "Turn the glasses back"); a lint for a state that
      moves a crowd (wdTownUp) with no ending or act reading where it was put; module-local Deem tables for the
      hour's grey by day and the panels' titles (AU-10); `Says … again` for a topic that repeats unconditionally.
      Checked on main, 29 Nov: a Thing's state named as a place is now refused saying the name names two things, and
      where; `Journey.seen()` is a string by design (the told text joined) | doc/adventures/woadsel/friction.md (archived: docs-compact-2026-12-28)
      (adventure/woadsel), integrated 29 November
    Status: open (29 Nov)
    How: direction
    When: M22-beta, Instruments

  @OR-4144 @P3 @direction
  Scenario: The Seventh Dark's Kyr, Deem and journey proposals
    Wanted: The Seventh Dark's Kyr, Deem and journey proposals: a Light concept (lit and out states, one query of
      whether a light burns where the moths can see it) for the adventures that guard a dark; a Change's reason shown
      beside its act, not in the scene (checked on main, 29 Nov: a Change's `when … "reason"` is told among the
      thing's lines whenever its condition fails, so the author cut every reason); a night's temper drawn once from a
      shared Deem table for every adventure with a clock (AU-10); a journey step refused after play has stopped naming
      the ending that stopped it (checked on main: "No way on by …" says nothing of it, met again integrating Woadsel).
      Checked on main: `at` is a room's and `within` a settlement's (the author's `at(party, selve)`), and reserved
      words as state names are refused with a good message | doc/adventures/seventhdark/friction.md (archived: docs-compact-2026-12-28)
      (adventure/seventh-dark), integrated 29 November
    Status: open (29 Nov)
    How: direction
    When: M22-beta, Instruments

  @OR-4148 @P3 @direction
  Scenario: The Looking-Water's Kyr and tool proposals
    Wanted: The Looking-Water's Kyr and tool proposals, with OR-1112 (a vessel that travels) and OR-1641 (a follower):
      a Vessel or Aboard (people who go with the company on a named passage: six rules move three people in and out
      of the boat); a rule that teaches a list, or teaches and asserts knowing (split into two rules, one lesson
      lost); words varied by who is aboard without a rule for each combination; a named repeating clock ("the
      Turning") in place of watch numbers in queries; endings and fates anchored, so `verify` stops listing them as
      heard everywhere; a Deem draw per visit, not only at install (AU-10); `verify` marking the endings its journeys
      reach (OR-781's) | doc/adventures/sennow/friction.md (archived: docs-compact-2026-12-28) (adventure/looking-water), integrated 29 November
    Status: open (29 Nov)
    How: direction
    When: M22-beta, Instruments

  @OR-4151 @P3 @direction
  Scenario: When the Moths Are Late's Kyr and journey proposals
    Wanted: When the Moths Are Late's Kyr and journey proposals: a journey's seed pinning a named Deem draw (`Draw
      phrase 1 to 3`, set by a test) in place of probing seeds; `If` in a topic's effects, so that a right or wrong
      answer need not live in a rule over measures; anchors for an Ending and a Chapter (their "heard everywhere"
      advice, checked on main: still given); a construct for the fate rules before an Ending (`accounting()` copied by
      hand); a compile error saying `as sign` comes before `when` in an Observe; a scenery hint for a scarp and an
      orchard | doc/adventures/ombry/friction.md (archived: docs-compact-2026-12-28) (adventure/ombry-late-moths), integrated 29 November
    Status: open (29 Nov)
    How: direction
    When: M22-beta, Instruments

  @OR-5511 @P3 @direction
  Scenario: The Mild Intention's Kyr proposals
    Wanted: The Mild Intention's Kyr proposals, with OR-4148 (a vessel that travels; endings anchored) and OR-4151
      (a journey's seed pinning a named Deem draw): a free flag for a fate told, with no entity to borrow
      (`fateTold(deck)`); a Wonder held back until it holds (`Wonder … when`), so that the singing is not described
      at the quay; words that vary by an action's outcome without two acts of one label (checked on main, 1 Dec: `If`
      in an act's effects is written now, its Result still one); odds for a fight begun by `Bring`; a Role's article
      learned only by running it | doc/adventures/leaven/friction.md (archived: docs-compact-2026-12-28) (adventure/leaven), integrated 1 December
    Status: open (1 Dec)
    How: direction
    When: M22-beta, Instruments

  @OR-5702 @P3 @direction
  Scenario: The Sea Is Late's Kyr proposals
    Wanted: The Sea Is Late's Kyr proposals: the anchor check reading through a Query (`exposed()`, `atLight()`), so
      that a rule anchored by one is not advised as heard everywhere (seen again: OR-403 and AU-59); a weather or wind
      state for a module, not only place scenery (the wind as a Relation on the party with a dice rule); a journey
      assertion for a scalar measure (`masqueLine()` cannot be read from the harness); an ending told over turns
      (`Ending … after N`); a Deem template for a repeated frame with a varying last line (the masque's five couplets);
      a slipway or lamp stair in a one-level site linted as needing a level (`incline`, `stair`) |
      doc/adventures/dryfleet/friction.md (archived: docs-compact-2026-12-28) (adventure/dryfleet), integrated 1 December
    Status: open (1 Dec)
    How: direction
    When: M22-beta, Instruments

  @OR-5705 @P3 @direction
  Scenario: Rejoinder's Kyr proposals
    Wanted: Rejoinder's Kyr proposals: a Rule's `says` varied by a `when` within one rule, as Greets again is (four
      near-identical rules per scene: together and told, together, alone, empty); a first-class Moment at a place and a
      time, told if the company is there and kept as missed if not, readable later (the floor, a rumour, a person); a
      module-local Deem table of lines drawn by seed into an Observe (eighteen rules for its stray voices); a lint for a
      topic reachable only by hearing a rule that repeats; a Route paused while following, built in. Seen again: OR-403
      and AU-59 (heard everywhere), AU-04's schedules and OR-673's Clock (returns at fixed watches) |
      doc/adventures/rejoinder/friction.md (archived: docs-compact-2026-12-28) (adventure/rejoinder), integrated 1 December
    Status: open (1 Dec)
    How: direction
    When: M22-beta, Instruments

  @OR-5708 @P3 @direction
  Scenario: The Still Hours' Kyr proposals
    Wanted: The Still Hours' Kyr proposals: `On interrupted { … }` in an action, and an interruption that never selects
      On failure (a told rule mid-hold had struck the bough); a Result that reads the state before its act, or the guide
      saying which it reads (off by one between immediate and deferred acts); `Topic … when addressed(x, actor)` as the
      guide writes it linting clean, held by a test; a Wonder that may be `nowhere` until it comes; a wait whose words
      are authored (`Wait until nine`); a module-level Table drawn by seed and keyed by identity, what was drawn said in
      the journal; a Vigil form (a held posture with beats, a difficulty and an outcome per door); an Ending's telling
      anchored. Seen again: OR-403 and AU-59 (heard everywhere), OR-5702 (an ending told over turns) |
      doc/adventures/stillhours/friction.md (archived: docs-compact-2026-12-28) (adventure/standing-wood), integrated 1 December
    Status: open (1 Dec)
    How: direction
    When: M22-beta, Instruments

  @OR-5711 @P3 @direction
  Scenario: The Fair on Old Winnard's Kyr proposals
    Wanted: The Fair on Old Winnard's Kyr proposals: a journey's wait-until (`j.until('watch >= 396')`) and a `reached`
      that holds after the final step; a rule heard at a distance by where the company is not ("you hear, from the
      Foot"); a Deem table keyed by a stable id for vignettes, usable from an act's Result; a lint for a step pattern
      that matches a topic's label as a substring of a way's; a place's Observe replaced by a state's line without
      `instead of`; `Give … to actor` in a Rule, and `Resolve drop` taking a kind. Seen again: OR-5708 (a module Table),
      OR-403 and AU-59 (heard everywhere) | doc/adventures/winnard/friction.md (archived: docs-compact-2026-12-28) (adventure/winnard-fair), integrated 1
      December
    Status: open (1 Dec)
    How: direction
    When: M22-beta, Instruments

  @OR-5902 @P3 @direction
  Scenario: The Late Thunder's Kyr proposals
    Wanted: The Late Thunder's Kyr proposals: a `Front` (a presence that advances through named places on a schedule,
      with a line for each place), where a Thing moved by a rule's Retract and Assert stood in; a check that a rule's
      blocker cannot deadlock a Thing the same module moves (its own wool-wall blocked its own front); a paired
      utterance (a call and its answer) as one form, not two rules and two acts; `Initially Assert state(...)` in a
      Thing refused with no word in the guide that the first State is the default; a `Rule … once says` anchored to a
      place. Seen again: OR-403 and AU-59 (heard everywhere, endings included), AU-04's schedules and OR-673's Clock;
      the Wonder drawn on the page, which it asked for, is drawn (violet) | doc/adventures/latethunder/friction.md (archived: docs-compact-2026-12-28)
      (adventure/late-thunder), integrated 1 December
    Status: open (1 Dec)
    How: direction
    When: M22-beta, Instruments

  @OR-5906 @P3 @direction
  Scenario: The Ridge Race's Kyr proposals
    Wanted: The Ridge Race's Kyr proposals: a `Contest` (rivals with a pace, legs, a start flag and an arrival that can
      be delayed or aided), where a rival's progress was one number set by rules and Route has only fixed legs; `Set x
      to watch(clock) + N` after a timed act said to read the watch as the act begins; endings that read the world
      after the tick's rules (a rule's own change was not seen by an ending in its tick); a table for what stands in
      the way this time, with its foreshadowing and answers in one place; an `Observe … teaches` the room's text is
      built from (told twice on arrival); `near` and `within` for a site's rooms said in the guide |
      doc/adventures/ridgerace/friction.md (archived: docs-compact-2026-12-28) (adventure/ridgerace), integrated 1 December
    Status: open (1 Dec)
    How: direction
    When: M22-beta, Instruments

  @OR-5909 @P3 @direction
  Scenario: Act Three at Lowlight's Kyr proposals
    Wanted: Act Three at Lowlight's Kyr proposals: a start hour for a campaign or an Occasion that moves the day's hour
      (its night festival began in the morning); `present(x, place)` covering both `at` and travelling with the company
      (`willing` retracts `at`, and a query was written beside every `at`); a Draw over a list of states (four masks
      written out by a script, 150 lines for twenty); a test seam to fix a draw (`deal: { virtue(widow): 3 }`), where
      a test searched seeds by hand; one list of the reserved names, met one at a time by the compiler; a lint for a
      `Joins` text with a shared name; and, met at integration, the spec dialect reading `rope` as the catalog's kind
      before the module's room (`at(party, rope)` failed while the company stood at lowlight__rope) |
      doc/adventures/lowlight/friction.md (archived: docs-compact-2026-12-28) (adventure/lowlight), integrated 1 December
    Status: open (1 Dec)
    How: direction
    When: M22-beta, Instruments

  @OR-6023 @P3 @direction
  Scenario: The Kyr proposals of the Night of the Glassfall and A Whale on Skelder Moor
    Wanted: The Kyr proposals of the Night of the Glassfall and A Whale on Skelder Moor: a room in a dangerous state
      that hurts whoever stands in it each watch (`Hurts with` for a room; a rule striking per watch stood in); a
      `Moment` (a clocked set-piece: the states, rules and lines of one hour as one declaration); a pulse (a measure a
      clock steps through stages, with a sign for each); a thing lent and returned (`Lend`); a Deem table for what a
      container gives (the sieve's finds, the net's voices); `Change` accepting `Grave`; an act bound to a room
      without a site parameter; `Follows` for a person who comes after the company (Ledbetter, Marit) | the
      integration of the Night of the Glassfall and A Whale on Skelder Moor, 1 December (their friction.md)
    Status: open (1 Dec)
    How: direction
    When: M22-beta, Instruments

  @OR-7223 @P3 @direction
  Scenario: The Kyr proposals of the adventures integrated on 2 December
    Wanted: The Kyr proposals of the adventures integrated on 2 December: a night staged from the company's coming
      (`AT 22:00 …` in a scene page, the arrival day's arithmetic written once: the Candlewing Road counts eleven
      queries from `arrDay`); a person on a schedule (`Walks edge 22:00, green 23:00, shore 24:00`, where three rules
      bind and retract `?p`); a thing carried with a state of its own without a kind declared (the jar); a Deem table
      of a marvel's light (its colour, its behaviour); the parse's words where an author stalled (a fence after `---`
      wanting a page header said only as "expected CHAPTER, ENDING…"; a Discovery's closing period; `Observe … teaches`
      wanting `says`; `Retract at(x, ?p)` with `?p` unbound; a standing phrase without the bonds rule failing deep in
      a lowering; a Wonder with no act refused); a thing that follows the company told once a stage, not in every
      room it follows into (OR-6023's `Follows` and pulse, asked again by the drift-whale); a passage kind for a boat,
      with a travel voice of its own (OR-7225), and a flotilla as a stated group; a Deem table of a crowd's obstacles
      (the wish-boats at Lenn Cross) so that towns downstream vary; an ending's paragraph keyed on facts, without a
      rule for each vignette; `noticed by` taking a skill (astronomy, performance), or a lint naming the capabilities
      it takes (the act bound to a room without a site parameter is OR-6023's; a state named as a place or a shared
      word, OR-402's); a way that stands only in a thing's state, said as a way (`opening when state(span, …)`) without a
      Thing on the way, one construct for both; an ending's epilogue that names where the company stands (the far
      bank); the order of `teaches` after an observation's words said by the parse; a journey able to say which of two
      acts of one label it meant (goose_thin, goose_good) | the integration of the Candlewing Road, A Face for the Whale
      and the Skirl, 2 December (their friction.md)
    Status: open (2 Dec)
    How: direction
    When: M22-beta, Instruments

  @OR-7480 @P2 @direction
  Scenario: Every name through the languages library, its corpora passed as tables
    Wanted: Names made one way, through the languages library, even the common tongue's: a region's affix and
      feature are today flat lookups (regionAffix["forest"] => "weald"), Kyrie's own Markov chain
      (src/world/name-chain.ts) beside the languages package's five uses. One Names port in Kyrie, backed by
      languages; the Markov chain lifted into languages behind a small container with a high-level API (a corpus in,
      names back); corpora passed to it as Deem tables | the owner, 4 December ("we should try harder to use the
      languages library for its own sake, since it will be easier to switch to using the other languages")
    Status: open (4 Dec)
    How: a direction; first the port and the region's affix through it, worlds' names compared by a census
    When: M22-beta, Instruments (with the Deem tree, OR-7431)

  @OR-7430 @P2 @requirement
  Scenario: A Deem template makes the objects it names, its counts derived after the fact
    Wanted: A Deem template makes the objects it names, and a count of them is a field after the fact, never a number
      that TypeScript expands into things (the owner, 4 December: "Templates should generate the objects they are
      concerned with"). `possessions` does now; still not: `settlement` names its four townsfolk as strings, each
      made a person by src/world/region-peoples.ts and settlement-writer.ts; `gemstone` leaves its name and worth to
      src/world/deep/stones.ts:39-50 | the Deem clearing-house, 4 December (doc/architecture/audits/deem-content-2026-12-04.md (archived: docs-compact-2026-12-28))
    Status: open (4 Dec)
    How: settlement's roles as `gen(person, {role})`, gemstone's name and worth as derived fields; each lands with one
      re-pin of the kept traces it moves; acceptance: the workbench's sample of a settlement shows whole people
    When: M22-beta, World

  @OR-7431 @P2 @direction
  Scenario: The template tree: world, region, settlement and site, deep, person and things
    Wanted: Kyrie's generation as one tree of Deem templates, world → region (the reference loop's one hex) →
      settlement / site → deep → person / things, each level absorbing the TypeScript that composes it today (persons:
      town-natures, region-peoples, story-people; settlement: livelihoods, founding, general-stores; deep:
      deep-purposes, deep-pacing, deep-rooms, stones; region: region-books, region-faith, compose/*; world: world-grid,
      world-shape, strategic-atlas, frontier). deem.run.json's `person` is only the CLI's default target, not a root | the Deem clearing-house, 4 December (doc/architecture/audits/deem-content-2026-12-04.md (archived: docs-compact-2026-12-28))
    Status: open (4 Dec)
    How: in the audit's order: person (OR-7437), settlement's people (OR-7430), deep levels, region, world last; each
      step a commit that keeps the draws it can and re-pins where it cannot
    When: M22-beta, World and Instruments

  @OR-7433 @P3 @requirement
  Scenario: No Deem draw made and thrown away
    Wanted: The `region` template draws a wonder no one reads (src/world/region-writer.ts:91 only types it) and three
      sites that the history's works replace (src/world/world-assembler.ts:263); the `settlement` template draws a
      size, trade and merchant that Livelihoods overrides (src/world/livelihoods.ts:18, 41-44). The `wonder` template,
      wonderKind and wonderDescription deleted, the sites and trade drawn where they are kept | the Deem clearing-house, 4 December (doc/architecture/audits/deem-content-2026-12-04.md (archived: docs-compact-2026-12-28))
    Status: open (4 Dec)
    How: removing a draw moves every later draw of the region (its name among them): one commit, every kept trace
      re-pinned, the world gate's bands read before and after
    When: M22-beta, World

  @OR-7434 @P2 @direction
  Scenario: Name tables that carry meanings the engine can read
    Wanted: placeFeature, placeAffix, regionAffix, innAdjective, innObject and townsfolkName give a word and what it
      means or bears: a ford, a burnt hill, an inn known for its sign's thing, a name's meaning, so that a place's or a
      person's name is something the world and the conversation can attach to (an aspect, a secondary meaning) and
      not a list of words | the Deem clearing-house, 4 December (doc/architecture/audits/deem-content-2026-12-04.md (archived: docs-compact-2026-12-28))
    Status: open (4 Dec)
    How: rows widened to objects in place, order and weights kept so no draw moves; one reader first (a place's
      meaning said when it is asked about)
    When: M22-beta, World

  @OR-7438 @P3 @requirement
  Scenario: Lookups that no one rolls on kept as plain data
    Wanted: Tables of one entry a group, or never rolled, moved out of Deem's setting into plain data: musicBassVoice,
      musicOctave, musicLevel and musicThird (one per mood), folkWord, personaTier, seasonLine, skyAt, tradeMerchant
      (its first entry taken) and merchantType (a catalog of shops) | the Deem clearing-house, 4 December (doc/architecture/audits/deem-content-2026-12-04.md (archived: docs-compact-2026-12-28))
    Status: open (4 Dec)
    How: housekeeping; draws unchanged where TS reads them by key
    When: M22-beta, Instruments

  @OR-7440 @P2 @requirement
  Scenario: Forenames drawn by a Markov chain in Deem's character template
    Wanted: `creature_name` draws from 43 forenames in 5 groups; AGENTS.md has names drawn by Markov chain in Deem's
      character template, as tongue-names.json's NameChain already draws a tongue's names | the Deem clearing-house, 4 December (doc/architecture/audits/deem-content-2026-12-04.md (archived: docs-compact-2026-12-28))
    Status: open (4 Dec)
    How: a chain trained on townsfolkName's 467 by people, drawn under the creature's key
    When: M22-beta, World

  @OR-7704 @P1 @requirement
  Scenario: The world, the region and the first town named in plain Common
    Wanted: The names a new life meets first (the world, its region, the first town, the first dungeon) are plain
      Common: words a reader understands, drawn from the languages module's concept dictionary by round trip; further
      places and people of another ancestry are named in their own fashion | the owner, 6 December ("why are names still
      in fantasy languages?"); 4 December, the names through languages
    Status: closed (7 Dec, common-1207): the first country of a world (0, 0) is named in Common whatever its folk
      (CommonNames.first), its land and old places with it, and its first town too; its other settlements keep their
      folk's own tongue. The world is Imbar, the canon's, not drawn. Held over a pool of two dozen seeds. The
      first dungeon's name is split to OR-7773
    Spec: test/place-names.test.ts
    In: the first country and its first town are named in Common
    Test: over a pool of worlds, of every folk
    When: M22-beta, World

  @OR-7773 @P2 @requirement
  Scenario: The first dungeon named in plain Common
    Wanted: The first dungeon a new life meets is named in plain Common, as its region and first town are (OR-7704's
      remainder: its old places are drawn by OldPlaces, which should already be Common, but no spec proves the first
      dungeon's name) | the owner, 6 December; split from OR-7704 by the lead, 7 December
    Status: open (7 Dec)
    How: extend test/place-names.test.ts's pool: the first dungeon's name is Common's rendering of its drawn words
    When: M22-beta, World

  @OR-7705 @P2 @requirement
  Scenario: A generic place given a name of its own
    Wanted: A place a life goes to has a name, never only a kind ("the edge of the old woods"): in a large generated
      world places deserve names, drawn by the same namer as the towns | the owner, 6 December
    Status: open (7 Dec, register-1207)
    How: a census of the reference loop's places told by a kind alone, held at zero
    When: M22-beta, World

  @OR-7741 @P2 @requirement
  Scenario: Names made structured, tested for their sound, and the world warmed
    Wanted: Every corpus fed to the Markov chain validated as made by the languages module; important roots passed into
      it; phonaesthetic tests that the chain makes interesting forms; names made at assembly structured as concept parts
      with their translations; a warming flow adding many named people to the world | the owner, 4 December
    Status: open (7 Dec, register-1207)
    How: beside OR-7480
    When: M22-beta, World

  @OR-9690 @P2 @direction
  Scenario: Corpus coverage: how each authorable thing enters the world, by five levels of integration
    Wanted: "Build on the existing SRD fidelity and generation censuses. Introduce a common conception of integration
      across the catalogues of spells, monsters, feats, perks, items, professions, adventures, paintings and other
      authorable types. Distinguish: 1. Material catalogued. 2. Material implemented or usable. 3. Material connected to
      a legitimate world context. 4. Material reachable through ordinary play. 5. Material exercised in meaningful
      play." Provenance and integration reports for the Orsino and SRD corpora kept apart; deliberate transformations,
      supersessions and exclusions recorded; every newly retained playable definition with a legitimate integration
      path; orphaned and unreachable material ratcheted down; selection distributions from targeted and ordinary
      headless play reported apart; rare or unique material not required in every world. "Measure the extent to which
      authored material participates in the game, rather than merely the extent to which it has been written or
      imported." Acceptance: the census says for each definition how it enters the world, why it is selected or
      excluded, which ordinary actions reach it and whether its effects were exercised; variation measured across seeds
      and builds; a development sampling policy that favours underexercised content without distorting the ordinary
      game's distributions | the owner, 23 December (asks/2026-12-17-design-threads.md)
    Status: open (23 Dec)
    How: the catalogue of authorable types (OR-9514) its rows; the SRD fidelity census and the generation census its
      first two levels; the visual atlas (OR-454) the paintings' column
    When: M22-gamma, Instruments
