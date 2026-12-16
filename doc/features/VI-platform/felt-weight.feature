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

  @OR-9223 @P2 @requirement
  Scenario: Every budget of exit condition 3 measured within two weeks
    Wanted: A fresh world's start (scripts/performance/fresh-start.ts, kept from 28 November) and Play to the first act
      in the browser, returning (the lead's measure, 24 November) measured again on main, their entries in
      scripts/performance/readings.json replaced with the run's date and where it is written up, so that the exit
      conditions (scripts/health/exit.ts, stale past two weeks since OR-9221) read them as measured; and the experience
      gate's numbers read locally from a night's readings, not its kept band (scripts/quality/baseline.json's start
      4.73 s, where the nightly of 16 December read 3.04 s) | the exit-gates builder, 21 December
    Status: open (21 Dec)
    When: M22-beta, Instruments
