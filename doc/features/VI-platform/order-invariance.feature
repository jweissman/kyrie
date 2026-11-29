# VI. Platform › Verifying emergent play.
# A capability of the feature map (doc/architecture/feature-map.json): its words, then its proof. A met
# scenario names the spec that proves it (Spec, In, Test); a wanted one says what we add and how
# (doc/architecture/registers.md). Run: bun scripts/features.ts run <this file's name>.
Feature: The same world whatever the order and schedule
  Which actor goes first, how steps are batched and how a walk is paced do not change what the world is.

  Scenario: Invariance under order: a stretch of the wild is drawn by key, whatever order the list comes in
    Spec: test/small/wild-ranked.test.ts
    In: a stretch of the wild
    Test: is drawn, not counted: by key, whatever order the list comes in
    Sources: the owner, 29 Nov (doc/design/direction-2026-11-29-negative-space.md), Platform › Testing, Inspection,
      and Verification of Emergent Behavior: "Proving invariance under different orders and schedules"
    Note: crosses III order-free-world and V order-free-identity
