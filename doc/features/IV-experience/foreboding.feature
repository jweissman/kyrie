# IV. Experience › Reading what is met.
# A capability of the feature map (doc/architecture/feature-map.json): its words, then its proof. A met
# scenario names the spec that proves it (Spec, In, Test); a wanted one says what we add and how
# (doc/architecture/registers.md). Run: bun scripts/features.ts run <this file's name>.
Feature: Foreboding: signs of the unnatural, and places that feel wrong before anything is met
  Unease that comes before a threat appears: odd behaviour, wrong details, a place too still.

  Scenario: Signs that point to something: animals behaving oddly, for a reason found by looking
    Spec: test/troubles.test.ts
    In: the first town’s troubles
    Test: has animals behaving oddly for a reason found by looking, told to the cook who knows the house
    Sources: the owner, 29 Nov (doc/design/direction-2026-11-29-negative-space.md (archived: docs-prune-2026-12-28)),
      Experience › The World's Weirdness
      & Uncanny Edges: "Signs that point to something unnatural"
    Note: crosses III signs-of-life and magical-beings

  @OR-3178 @P2 @direction
  Scenario: Places that feel wrong before a threat appears
    Wanted: Places that feel off before you know why: a site's history, stillness, ruin or strange arrangement makes
      for unease before a single threat appears
    Status: open (29 Nov)
    How: a band is foreboded by its signs (test/small/foreboding); wanted is a place's own unease drawn from its
      history and state (II site-history, fitting-rooms), told before anything is met
    Sources: the owner, 29 Nov (doc/design/direction-2026-11-29-negative-space.md (archived: docs-prune-2026-12-28)),
      Experience › The World's Weirdness
      & Uncanny Edges: "Places that feel "off" before you know why"
    Note: crosses II site-history
    When: M22-beta, feature map
