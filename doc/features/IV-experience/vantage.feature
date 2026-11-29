# IV. Experience › Across scales and vantages.
# A capability of the feature map (doc/architecture/feature-map.json): its words, then its proof. A met
# scenario names the spec that proves it (Spec, In, Test); a wanted one says what we add and how
# (doc/architecture/registers.md). Run: bun scripts/features.ts run <this file's name>.
Feature: Another vantage on the same world: what a role sees, cares for and can do, its facts unchanged
  A different role, place or situation changes what is seen and what can be done, while the world keeps its facts
    and history.

  Scenario: Same world, different vantage: the quarry pit shows a ranger the fox-runs and a scholar the wheel
    Spec: test/small/quarry-pit.test.ts
    In: the quarry pit
    Test: shows a ranger the fox-runs and the vixen by night, and a scholar the wheel, the ivy then to be pulled
    Sources: the owner, 29 Nov (doc/design/direction-2026-11-29-negative-space.md), Platform › Role & Perspective
      Shifts on the Same World: "Same world, different vantage"
    Note: crosses I callings

  @OR-3183 @P3 @direction
  Scenario: What one vantage leaves becomes visible from another
    Wanted: Mutual visibility across roles: what one perspective does or leaves behind becomes visible, inconvenient
      or consequential from another vantage rather than living in a sealed bubble
    Status: open (29 Nov)
    How: a later life in the same world, or a companion's errand, meeting the traces an earlier one left (III
      world-goes-on), its facts kept
    Sources: the owner, 29 Nov (doc/design/direction-2026-11-29-negative-space.md), Platform › Role & Perspective
      Shifts on the Same World: "Mutual visibility across roles"
    Note: crosses III memory-of-others
    When: M22-beta, feature map
