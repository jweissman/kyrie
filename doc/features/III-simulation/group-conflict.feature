# III. Simulation › Law, crime and politics.
# A capability of the feature map (doc/architecture/feature-map.json): its words, then its proof. A met
# scenario names the spec that proves it (Spec, In, Test); a wanted one says what we add and how
# (doc/architecture/registers.md). Run: bun scripts/features.ts run <this file's name>.
Feature: Raids, sieges, defence, occupation, parley and surrender between groups

  Scenario: Unlikely allies: a rival expedition's Prior allied over the Prefect's tablet
    Spec: test/arcology-rivals.test.ts
    In: allying with, racing, being robbed by and fighting the expedition
    Test: allies with the Prior over the Prefect’s tablet: she gives a pass, and the hands let the pass-bearer by
    Sources: the owner, 29 Nov (doc/design/direction-2026-11-29-negative-space.md (archived: docs-prune-2026-12-28)),
      Experience › Encounter Dynamics,
      Stances, and Shifting Momentum: "Unlikely allies and uneasy truces"
    Note: crosses III feelings-grow
