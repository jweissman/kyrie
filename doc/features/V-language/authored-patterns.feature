# V. Language › Generation and coherent worlds.
# A capability of the feature map (doc/architecture/feature-map.json): its words, then its proof. A met
# scenario names the spec that proves it (Spec, In, Test); a wanted one says what we add and how
# (doc/architecture/registers.md). Run: bun scripts/features.ts run <this file's name>.
Feature: Generated stories that play authored patterns with local people, places and facts

  Scenario: Composable situations: one situation installs in two places with different people, things and timing, the same causes
    Spec: test/caught-below.test.ts
    In: one situation, two places
    Test: installs with different people, things, geography and timing but the same causes
    Sources: the owner, 29 Nov (doc/design/direction-2026-11-29-negative-space.md), Platform › Authoring (Writing
      Rules, Situations, and Worlds That Compose): "Composable situations and parameterized hooks"
    Note: crosses III situation-anatomy
