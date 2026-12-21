# VI. Platform › Rules that compose.
# A capability of the feature map (doc/architecture/feature-map.json): its words, then its proof. A met
# scenario names the spec that proves it (Spec, In, Test); a wanted one says what we add and how
# (doc/architecture/registers.md). Run: bun scripts/features.ts run <this file's name>.
Feature: The strange within the invariants: unusual rules that keep the world consistent
  Weird rules and edge cases push the simulation somewhere interesting while its core consistency holds.

  Scenario: The weird within the invariants: the Fire burns the company a little each watch, and not in Imbar
    Spec: test/small/planar-laws.test.ts
    In: the planes' laws and Plane Shift
    Test: burns the company a little each watch it stands in the Fire, and not in Imbar
    Sources: the owner, 29 Nov (doc/design/direction-2026-11-29-negative-space.md (archived: docs-prune-2026-12-28)),
      Platform › Rule Generalization vs.
      Special-Case Exceptions: "Room for the weird without breaking invariants"
    Note: crosses III domain-laws
