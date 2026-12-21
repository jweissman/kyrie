# V. Language › Generation and coherent worlds.
# A capability of the feature map (doc/architecture/feature-map.json): its words, then its proof. A met
# scenario names the spec that proves it (Spec, In, Test); a wanted one says what we add and how
# (doc/architecture/registers.md). Run: bun scripts/features.ts run <this file's name>.
Feature: Places whose resources, dwellers, building and troubles come from one history

  @OR-4018 @P3 @direction
  Scenario: Kyr places carry literal coordinates
    Wanted: Kyr places carry literal coordinates ("room within X at 0, 0") whose units differ by level (a cell of the
      containing plan for rooms, a hex for a region's areas); the owner, 17 November: Kyr should care about topology,
      not geometry
    Status: open (29 Nov)
    Sources: the owner (as cited); re-heard by the asks audit of 29 Nov from the bankrupt batch, where it was OR-66
      (doc/architecture/record.md)
    When: re-heard, 29 Nov

  Scenario: carries what Deem drew into play: a keep in marsh country stands drowned, and its well is shut
    Spec: test/world-assembly.test.ts
    In: a generated region with situated scenarios
    Test: carries what Deem drew into play: a keep in marsh country stands drowned, and its well is shut
