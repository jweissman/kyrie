# IV. Experience › Words.
# A capability of the feature map (doc/architecture/feature-map.json): its words, then its proof. A met
# scenario names the spec that proves it (Spec, In, Test); a wanted one says what we add and how
# (doc/architecture/registers.md). Run: bun scripts/features.ts run <this file's name>.
Feature: Narration

  Scenario: Narration that names nothing is found
    Spec: test/small/empty-words.test.ts
    In: empty words
    Test: finds narration that names nothing, and passes over what is spoken

  Scenario: the narration of an hour in a1 holds to "you", in the present, by a census of its sentences
    Wanted: the narration of an hour in a1 holds to "you", in the present, by a census of its sentences
    Toward: test/features/prose/voice-and-lore.pin.test.ts (Prose › Second-person, present-tense narration: it.todo)

  Scenario: a place's first telling gives more than sight (sound, smell, touch or weather), within budget
    Wanted: a place's first telling gives more than sight (sound, smell, touch or weather), within budget
    Toward: test/features/prose/voice-and-lore.pin.test.ts (Prose › Sensory and atmospheric description: it.todo)

  Scenario: the words never contradict the state (a door told shut is shut, the weather told is so)
    Wanted: the words never contradict the state (a door told shut is shut, the weather told is so)
    Toward: test/features/prose/voice-and-lore.pin.test.ts (Prose › Consistent world logic: it.todo)

  @DN-03 @P1 @requirement
  Scenario: The first hour's prose made lighter, starting with the laboratory's undertown (62 of 263…
    Wanted: The first hour's prose made lighter, starting with the laboratory's undertown (62 of 263 heavy), then the
      road prologues and origins, the roadstation and the town's neighbours. The ratchet is lowered as each lands
    Status: open (20 Nov, tribunal), re-measured 19 Nov (`bun scripts/clause-census.ts --first-hour`): 1026 heavy of
      8258 (12.4 %); the laboratory's undertown, the road prologues and every origin at 0 by the census. Held only as
      a total: test/small/clause-load.test.ts:16-19 fails above 1026, so the undertown going heavy again while another
      file lightens would pass. Open, in the row's order: the roadstation (67 of 357), the town's neighbours (62 of
      429), then wilds.json (56), outskirts-deep (54), foundings.json (42); the ratchet lowered as each lands, and
      kept per file for the files at 0
    When: M21, playability (the laboratory)

  @DN-08 @P1 @requirement
  Scenario: A fight's resolution in three beats (the decisive turn, the cost, the consequential…
    Wanted: A fight's resolution in three beats (the decisive turn, the cost, the consequential discovery), composed
      and pinned; and a spec that a fight's turn tells one beat (split from DN-01, 20 November)
    Status: open (20 Nov)
    When: M22, lead (engine), aesthetic (page)

  @NP-20 @P1 @requirement
  Scenario: Each lint-advised rule in the other worlds read in play and anchored
    Wanted: Each lint-advised rule in the other worlds read in play and anchored; the lint taught a vessel the company
      is aboard (split from NP-02, 20 November)
    Status: open (20 Nov)
    When: M22, lead

  @OR-743 @P1 @requirement
  Scenario: Told from facts, said vs held
    Wanted: Told from facts, said vs held: told text and paintings assert what the world's facts deny (lanterns lit in
      a sealed room, "hundreds" of two bats, a door locked after its key, the dead Gaffer speaking, a windmill for the
      drove pens), the largest cause of true defects no planned step names. Wanted, with a short design note first:
      (a) authored text refers to entities and their states rather than restating them, the compiler checking a state
      word against the fact it names; (b) a said-vs-held census in the continuity census (a told count against the
      group's size; a concrete noun said with no entity to take or look at), its baseline written and held to fall;
      (c) paintings chosen by asset metadata (OR-442) | doc/architecture/defects-by-cause-2026-11-25.md §2 (cause D),
      §3 recommendation 3, §5
    Status: open (25 Nov)
    When: M22-beta, prose, trust

  @OR-75 @P1 @requirement
  Scenario: The wagoner's prose to be redone (the owner, 18 November)
    Wanted: The wagoner's prose to be redone (the owner, 18 November)
    Status: open (20 Nov, tribunal)
    How: held: the wagoner rewritten plain and literal (a04d98a0); the replay of iscoed's drove still offered every
      step (40ca65e0). Nothing for the code: what would close it is the owner's reading of it again (Gate 2) Awaiting
      the owner's judgment (closeout.md): technically complete; closes on the owner's reading · **25 Nov, the owner's
      reading: not yet** ("I'm still being bounced off the ui/experience/content with multiple issues every time I
      play"); held open, read again when play stops bouncing
    When: M22

  @OR-2354 @P2 @direction
  Scenario: No narration architecture over history
    Wanted: No narration architecture over history: the narrator paraphrases state. Wanted: four projections over one
      event history (scene, tale, chronicle, myth or history, never four stores); events selected by their
      consequences (persistence, causal degree, threads, unique identities, changed possibilities), never by their
      adjectives; a checked rhetorical plan before sentences; a source's knowledge horizon, so that no account
      narrates what its source could not know; returning threads re-anchored by their last consequential state | a
      review shared by the owner, 29 November (doc/reviews/high-fantasy-chronicle-2026-11-28.md)
    Status: open (29 Nov)
    How: a direction, after the causal event ledger (OR-2330); its proof the brothers' writing told six ways from one
      settled event graph (OR-2334: the scene, an artifact history, a town annal, the shrine's account, the opposing
      group's, a retrospective)
    When: M22-gamma, World

  @OR-293 @P2 @requirement
  Scenario: OR-301's remainder
    Wanted: OR-301's remainder: 57 engine-offered labels over forty characters on the warrior's walk
      (test/small/label-length.test.ts prints them), by family: a question about an aim ("Ask Kynes about the sea-gate
      at Gatesend that will not shut"), a way named twice ("Into Porthalen Hall by the avenue up to Porthalen Hall"),
      a talk and its question ("Talk to the drover's lad — ask where his drove went"), and authored acts ("Sit down
      across from Morwen Ashlock and let her deal you in, a penny a hand"); each family made concise and literal at
      its source, its literary words beside the row, and the ratchet lowered | OR-301, 24 Nov
    Status: open (24 Nov)
    When: M22-beta, Game

  @OR-2367 @P3 @requirement
  Scenario: The first hour's prose record is ten days old (test/fixtures/prose/first-hour.json, 18…
    Wanted: The first hour's prose record is ten days old (test/fixtures/prose/first-hour.json, 18 November), and its
      worst page told forty sentences at once: the arrival on Misthythe's green (thorn, the courier, investigating),
      the weather, the board, the crier's paper, each person present and each notice in one page | the stats-1128
      builder, 29 November (`bin/kyrie stats`, the game's first hour)
    Status: open (29 Nov)
    How: acceptance: the record made again (scripts/prose-census.ts --fixture) and its worst page read against
      composition by contrast (sparse, terse); an arrival page that still tells everything present at once filed as
      the defect it is
    When: M22-beta, Game

  @OR-2537 @P3 @direction
  Scenario: People are said without a graded model
    Wanted: People are said without a graded model: Cartesia's chancery features (physical, social, mental and
      spiritual families, each a scale of four to six words: weak, robust, mighty, indomitable) would let narration
      say a person by one word read from the engine's quantity, rising as it does, and give the world's people
      generated traits that talk and bonds read (doc/design/direction-2026-11-29-concept-algebra.md, "Chancery's
      features") | the owner, 29 November, later ("helpful for narrating things, and I do just like it as a character
      model too")
    Status: open (29 Nov)
    How: a direction kept whole; its first proof, when commissioned, the scales as a Deem table, the reference town's
      three people drawn with three features each, one word in narration and one in talk read from a quantity and
      changing with it
    When: M22-beta, World

  @OR-3192 @P2 @requirement
  Scenario: A town's life lines naming the people actually placed in it
    Wanted: A town's life lines name the people actually placed there (its keepers, sellers and townsfolk by name or
      calling) rather than a founding's fixed atmosphere (split from CO-19, 29 November: CO-17's remainder after the
      trades' lexicon)
    Status: open (29 Nov)
    How: the founding's life lines drawn from the town's own people, as its trades already are
      (test/small/foundings-own-trades), held by test/named-held
    Sources: CO-19's remainder, 29 November (map-1129)
    When: M22-beta, Game
