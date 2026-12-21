# II. World › Art, music and everyday pleasures.
# A capability of the feature map (doc/architecture/feature-map.json): its words, then its proof. A met
# scenario names the spec that proves it (Spec, In, Test); a wanted one says what we add and how
# (doc/architecture/registers.md). Run: bun scripts/features.ts run <this file's name>.
Feature: Singing, playing, dancing, telling, making art and ordinary play

  Scenario: passes half an hour pleasantly in listening, the song itself in the telling
    Spec: test/features/pleasure/evening-at-the-inn.pin.test.ts
    In: an evening at the Stone Horn
    Test: passes half an hour pleasantly in listening, the song itself in the telling
