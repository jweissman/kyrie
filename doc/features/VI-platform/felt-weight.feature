# VI. Platform › Verifying emergent play.
# A capability of the feature map (doc/architecture/feature-map.json): its words, then its proof. A met
# scenario names the spec that proves it (Spec, In, Test); a wanted one says what we add and how
# (doc/architecture/registers.md). Run: bun scripts/features.ts run <this file's name>.
Feature: Weight measured as it is felt: pacing, responsiveness and readability across devices
  Timings and checks that read what a player feels, not isolated micro-metrics.

  Scenario: Felt weight: a line's contrast read by the worst tenth behind it
    Spec: test/small/contrast-measure.test.ts
    In: a line's contrast
    Test: is read by the worst tenth behind it, so a bright patch under light text counts
    Sources: the owner, 29 Nov (doc/design/direction-2026-11-29-negative-space.md), Platform › Testing, Inspection,
      and Verification of Emergent Behavior: "Measuring real user-felt weight, not just raw numbers"
    Note: crosses IV access and the quality gate

  @OR-8142 @P3 @requirement
  Scenario: A sound for gain and loss
    Wanted: A quiet sound on the typed consequence, never on words: a coin's clink for coin, cloth for a find, a low thud when
      someone goes down; from the foley bed, restrained, off with the sound | the lead's proposal, taken by the owner, 9 December (asks/2026-12-09-low-hanging.md)
    Status: open (9 Dec)
