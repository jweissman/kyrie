# IV. Experience › Reading what is met.
# A capability of the feature map (doc/architecture/feature-map.json): its words, then its proof. A met
# scenario names the spec that proves it (Spec, In, Test); a wanted one says what we add and how
# (doc/architecture/registers.md). Run: bun scripts/features.ts run <this file's name>.
Feature: What is known kept as of when it was learnt: a lead gone cold, a map gone stale
  What was heard or seen was true then: the page and the people treat it as of its time.

  Scenario: Information aging and going stale: a map of the Annex gone stale is refused
    Spec: test/house-that-grows.test.ts
    In: The House That Grows: its maps, its people and its sounds
    Test: pays for a true map of the Annex, and refuses one that has gone stale
    Sources: the owner, 29 Nov (doc/design/direction-2026-11-29-negative-space.md (archived: docs-prune-2026-12-28)),
      Experience › Deep State Meets
      Partial Perception: "Information aging and going stale"
    Note: crosses III knowledge-provenance

  @OR-3166 @P2 @requirement
  Scenario: What was heard held as of its day: a road cleared or flooded, someone moved on, a lead gone cold
    Wanted: Information aging, in the company's own knowledge: what it heard or saw was true then, not necessarily now
      (a road clears or floods, someone moves on, a rumour proves half right, a lead goes cold), and the Notes and the
      page say it as of when
    Status: open (29 Nov)
    How: each known fact keeps when and how it was learnt (III knowledge-provenance); the Notes and a lead say its
      age, and a change since is found on going there
    Sources: the owner, 29 Nov (doc/design/direction-2026-11-29-negative-space.md (archived: docs-prune-2026-12-28)),
      Experience › Deep State Meets
      Partial Perception: "Information aging and going stale"
    Note: the Annex map is met; the company's dated knowledge is this row
    When: M22-beta, feature map
