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
    Sources: the owner, 29 Nov (doc/design/direction-2026-11-29-negative-space.md (archived: docs-prune-2026-12-28)),
      Platform › Testing, Inspection,
      and Verification of Emergent Behavior: "Measuring real user-felt weight, not just raw numbers"
    Note: crosses IV access and the quality gate

  @OR-8142 @P3 @requirement
  Scenario: A sound for gain and loss
    Wanted: A quiet sound on the typed consequence, never on words: a coin's clink for coin, cloth for a find, a low thud when
      someone goes down; from the foley bed, restrained, off with the sound | the lead's proposal, taken by the owner, 9 December (asks/2026-12-09-low-hanging.md (archived: docs-decisions-2026-12-28))
    Status: open (9 Dec)

  @OR-9223 @P2 @requirement
  Scenario: Every budget of exit condition 3 measured within two weeks: the fresh start again, a night's numbers read
    Spec: test/small/health-performance.test.ts
    In: the health meter's performance synthesis
    Test: reads the gate tonight, else its kept CI baseline, and the instruments' kept readings
    Status: closed (21 Dec, exit2-1221): a fresh world's start on s0 measured again (scripts/performance/fresh-start.ts
      rounds s0 --rounds 3 through heavy.sh, the machine quiet: 4.35 s to 4.43 s, the median 4.39 s, against 3.87 s to
      4 s on 28 November; parse 443 ms, drawing the country 1.78 s, composing the world 2.25 s), its entry in
      scripts/performance/readings.json dated; and the experience gate's numbers kept on the health page by the
      nightly (health.json's performance reading, its numbers) and read locally while fresh, before the kept band
      (PerformanceSynthesis.night). The browser's first act, the remainder, is OR-9320
    When: M22-beta, Instruments

  @OR-9320 @P2 @requirement
  Scenario: Play to the first act in the browser measured again
    Wanted: Play to the first act in the browser, returning (scripts/performance/readings.json's play-first-act, the
      lead's measure of 24 November, 10.9 s to 12.3 s) measured again on main, in CI's browser lane or the lead's
      Chromium (a reading a builder cannot take on this machine), its entry replaced with the run's date, so that exit
      condition 3 reads every budget as measured within two weeks | OR-9223's remainder (exit2-1221)
    Status: open (21 Dec)
    When: M22-beta, Instruments
