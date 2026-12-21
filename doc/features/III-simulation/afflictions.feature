# III. Simulation › Bodies, health and death.
# A capability of the feature map (doc/architecture/feature-map.json): its words, then its proof. A met
# scenario names the spec that proves it (Spec, In, Test); a wanted one says what we add and how
# (doc/architecture/registers.md). Run: bun scripts/features.ts run <this file's name>.
Feature: Bleeding, infection, poison and sickness that run their course

  Scenario: Lingering sickness: a fever on the green comes back hotter if nobody keeps the cups
    Spec: test/goings-on.test.ts
    In: a fever on the green
    Test: is kept by the sister if she is asked, and comes back hotter if nobody keeps the cups
    Sources: the owner, 29 Nov (doc/design/direction-2026-11-29-negative-space.md (archived: docs-prune-2026-12-28)),
      Experience › Materiality, Craft,
      and Physical Contagion: "Contagion, taint, or lingering residue"
    Note: crosses III disease-ecology

  @OR-3175 @P3 @direction
  Scenario: Taint and residue that linger on places and things
    Wanted: Contagion, taint or lingering residue on places and objects: bad magic, corruption, filth or strange
      exposure that does not vanish when the scene ends and causes trouble later
    Status: open (29 Nov)
    How: a taint as a condition of a place or thing that spreads by contact and wears off by time or cleansing (III
      wards-and-curses, elements-spread)
    Sources: the owner, 29 Nov (doc/design/direction-2026-11-29-negative-space.md (archived: docs-prune-2026-12-28)),
      Experience › Materiality, Craft,
      and Physical Contagion: "Contagion, taint, or lingering residue"
    Note: the fever's return is met; taint on places and things is this row
    When: M22-beta, feature map
