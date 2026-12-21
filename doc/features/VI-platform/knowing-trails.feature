# VI. Platform › Explaining.
# A capability of the feature map (doc/architecture/feature-map.json): its words, then its proof. A met
# scenario names the spec that proves it (Spec, In, Test); a wanted one says what we add and how
# (doc/architecture/registers.md). Run: bun scripts/features.ts run <this file's name>.
Feature: Explanations true to what is known: truth, belief and telling kept apart
  A causal trail respects what the character knows at that moment, and what is true, believed and told can be seen
    side by side.

  Scenario: Causal trails true to knowledge: what the diamond's colour means here, and how the company knows it
    Spec: test/small/atlas-grounds.test.ts
    In: a coloured claim's grounds
    Test: tells what the diamond's colour means here, and how the company knows it, from its folded lens's rows
    Sources: the owner, 29 Nov (doc/design/direction-2026-11-29-negative-space.md (archived: docs-prune-2026-12-28)),
      Platform › Explaining (Seeing the
      Why Behind the World): "Causal trails without spoiling the mystery"
    Note: crosses IV atlas

  @OR-3189 @P2 @requirement
  Scenario: Truth, belief and telling seen side by side
    Wanted: Side-by-side truth vs. belief vs. telling: what actually happened in the world, what someone believed and
      what got told, seen together for drama and for debugging
    Status: open (29 Nov)
    How: an inspect view (kyrie inspect, the oracle) that shows a fact's truth, each holder's belief and each telling
      of it with its source (III belief, lies, knowledge-provenance)
    Sources: the owner, 29 Nov (doc/design/direction-2026-11-29-negative-space.md (archived: docs-prune-2026-12-28)),
      Platform › Explaining (Seeing the
      Why Behind the World): "Side-by-side truth vs. belief vs. telling"
    Note: crosses III lies and VI why
    When: M22-beta, feature map
