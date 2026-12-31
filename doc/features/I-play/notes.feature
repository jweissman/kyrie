# I. Play › Undertakings.
# A capability of the feature map (doc/architecture/feature-map.json): its words, then its proof. A met
# scenario names the spec that proves it (Spec, In, Test); a wanted one says what we add and how
# (doc/architecture/registers.md). Run: bun scripts/features.ts run <this file's name>.
Feature: Notes, journal and recap

  Scenario: the notes hold the open threads and the decisions taken, and say what happened since a return
    Wanted: the notes hold the open threads and the decisions taken, and say what happened since a return
    Toward: test/features/interface/persistence.pin.test.ts (Interface › Journal and recap: it.todo)

  Scenario: holds the Notes to what still holds, the aims few, and far news to one question a person
    Spec: test/features/interface/day-one-load.pin.test.ts
    In: Interface › The first day's load
    Test: holds the Notes to what still holds, the aims few, and far news to one question a person

  Scenario: What the company asked after stands under a heading of its own, and is an aim once it is chosen (DR-541)
    Spec: test/small/asked-kept.test.ts
    In: what the company asked after
    Test: is kept below its aims, the last first, four to a page, till it is chosen or been to; nothing told unasked

  @OA-10 @P2 @requirement
  Scenario: Review U2, evidence with identity and provenance
    Wanted: Review U2, evidence with identity and provenance: an undertaking records what is known, who or what taught
      it, and which question it bears on, so the Book renders a lead's source without parsing prose
    Status: open (19 Nov, audit)
    How: not started: an undertaking recording what is known, who or what taught it and which question it bears on,
      with NP-03's one record
    When: M22 (Notes as evidence, with NP-03), lead

  @OR-346 @P2 @requirement
  Scenario: Notes, journal and recap
    Wanted: Notes, journal and recap: the capability as its pins hold it (holds the Notes to what still holds, the
      aims few, and far news to one question a person; the notes hold the open threads and the decisions taken, and
      say what happened since a return) | the feature map, 24 Nov (doc/architecture/feature-map.md: a capability
      pinned that no request asked for)
    Status: open (24 Nov)
    How: 1 of 2 pins met; open: the notes hold the open threads and the decisions taken, and say what happened since a
      return
    When: M22-beta, feature map

  @US-13 @P2 @direction @deferred
  Scenario: Semantic enrichment
    Wanted: Semantic enrichment: history transitions, structural constructs, notes as evidence, dramatic roles, tonal
      variety, endings as events
    Status: deferred (19 Nov, re-triaged)
    How: M23 candidate: semantic enrichment (history transitions, dramatic roles, endings as events) is a new layer of
      the language; §58's story sheets (ST-01) are the hand-made start. Was: deferred (19 Nov, audit, kept): to M23:
      semantic enrichment (history transitions, dramatic roles, endings as events) is an ambition, unverified since 8
      Nov
    Sources: M19-160..M19-166
    When: later

  @OR-3190 @P3 @direction
  Scenario: Accounts told out of the world's record: histories, disputes and chains of events
    Wanted: Human-readable stories out of raw simulation state: complex histories, relationships, disputes and chains
      of events surfaced as clear accounts rather than raw internal tables
    Status: open (29 Nov)
    How: a recap and a chronicle written from the record (what happened, to whom, why), under the knowledge boundary
      for the player and whole for an author (VI why)
    Sources: the owner, 29 Nov (doc/design/direction-2026-11-29-negative-space.md (archived: docs-prune-2026-12-28)),
      Platform › Explaining (Seeing the
      Why Behind the World): "Human-readable stories out of raw simulation state"
    Note: crosses II lore and VI moment-replayed
    When: M22-beta, feature map

  Scenario: composes a page for each matter, person and word the company has learned, and no more
    Spec: test/features/interface/your-encyclopedia.pin.test.ts
    In: Interface › Your notes, your encyclopedia
    Test: composes a page for each matter, person and word the company has learned, and no more

  Scenario: names what every row acts on: no Follow this, the map only once earned, and each page its way back
    Spec: test/features/interface/your-encyclopedia.pin.test.ts
    In: Interface › Your notes, your encyclopedia
    Test: names what every row acts on: no Follow this, the map only once earned, and each page its way back

  Scenario: draws them as the encyclopedia's cards, with no row of the page's own but the book's
    Spec: test/features/interface/your-encyclopedia.pin.test.ts
    In: Interface › Your notes, your encyclopedia
    Test: draws them as the encyclopedia's cards, with no row of the page's own but the book's

  @NP-21 @P2 @requirement
  Scenario: The Notes and the Story project one record, or are ruled two with what keeps them agreeing
    Wanted: The Notes and the Story are two records (the Story's entries, the Notes' facts) joined only by the act's time: one record both project, or the ruling that two are right with what keeps them agreeing (split from NP-03, 20 November)
    Status: open (20 Nov)
    When: M22, lead

  @OR-12764 @P2 @defect
  Scenario: An aim is named and told in words that read where they stand
    Wanted: "Follow Twelve coin says you will not go down…", "Follow Go down the stair" and "Your aim now: You have the
      bell.": the row laid Follow before the aim's own first words whatever they were, and an aim was told by its first
      sentence even where the second is the one that bids | careful-reader-v3-13, P76 and P113, 27 December
    Spec: test/features/interface/your-encyclopedia.pin.test.ts
    In: Interface › Your notes, your encyclopedia
    Test: names what every row acts on: no Follow this, the map only once earned, and each page its way back
    Spec: test/small/party-aside.test.ts
    In: the party's aside
    Test: opens the page the aims are on, its words the row's own, whether one is followed or none; none where none is held
    Spec: test/small/aim-met-said.test.ts
    In: an aim met
    Test: says what the aim it opened bids, where its first clause only says how things stand
    Status: closed (27 Dec, cold13-1227): a row names the aim by what it bids ("Follow your aim to go down the stair"),
      else by whom or what it is about ("Follow your aim about the old halls under the beeches"), else by its words after a
      colon; and an aim is told as far as the sentence that bids ("Your aim now: You have the bell. Take it to Aiden.")
    When: M22-beta, Game

  @OR-12891 @P3 @defect
  Scenario: A note of a place is titled with a capital, as every row is
    Wanted: "the edge of the old woods" stood in the notes among rows that each began with a capital, its name as a sentence
      holds it | the sheets of cold13-1227, 27 December
    Spec: test/features/interface/your-encyclopedia.pin.test.ts
    In: Interface › Your notes, your encyclopedia
    Test: composes a page for each matter, person and word the company has learned, and no more
    Status: closed (27 Dec, cold13-1227): the note's title and its row on the map begin with a capital
    When: M22-beta, Game

  @OR-12477 @P2 @requirement
  Scenario: What the company means to do is said the same by its journal, by whoever it talks to and by the next row
    Wanted: "You tell Dayereth you have settled nothing yet" stood over the aim it followed, in gold (OR-13477, mended: the
      aim followed is kept in the world as each act begins). A lead heard, asked about, chosen, set aside and taken up
      again, and at each of the five the journal, the person spoken to and the row offered next agree on what the company
      means to do; and what somebody says enrols it in nothing until it chooses | a review the owner passed on, 29
      December (asks/2026-12-29-one-act-known-by-all.md, DR-544)
    Spec: test/small/one-aim-one-word.test.ts
    In: what the company means to do
    Test: is one thing to its journal, to whoever it tells and to the row led, at each step of an aim
    Status: closed (29 Dec, one-aim-1229): the five steps are walked, and the three agree at each
    When: M22-beta, Game

  @OR-13503 @P1 @defect
  Scenario: A row that takes up another aim says which it puts off
    Wanted: "Resolve to pick the wild thyme", then "Resolve to look at the notice-board", each lit and first, took the place
      of the search for a sister, and neither the row nor what answered it named her
      | impatient-presser-v3-12, P147 and P153, 29 December
    Spec: test/small/set-aside-waits.test.ts
    In: an aim set aside, the other met
    Test: is named on each row that takes up another, and what is pressed says that it is kept
    Status: closed (29 Dec, one-aim-1229): the row says "putting off your aim to …" beside what it takes up, of the aim
      followed or of the one set aside that waits, and the page after it says that one is kept (DR-549)
    When: M22-beta, Game
