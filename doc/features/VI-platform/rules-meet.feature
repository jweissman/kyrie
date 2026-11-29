# VI. Platform › Rules that compose.
# A capability of the feature map (doc/architecture/feature-map.json): its words, then its proof. A met
# scenario names the spec that proves it (Spec, In, Test); a wanted one says what we add and how
# (doc/architecture/registers.md). Run: bun scripts/features.ts run <this file's name>.
Feature: Two rules met coherently: side effects and secondary collisions
  Where two real rules meet, their interaction gives a coherent consequence rather than a silent clash.

  Scenario: Two rules met coherently: a hide takes Barkskin only where it is the better, never both
    Spec: test/small/hide.test.ts
    In: a hide
    Test: takes Barkskin only where Barkskin is the better, never both
    Sources: the owner, 29 Nov (doc/design/direction-2026-11-29-negative-space.md), Platform › Rule Generalization vs.
      Special-Case Exceptions: "Side effects and secondary collisions"
    Note: crosses III armour-regions
