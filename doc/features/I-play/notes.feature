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
