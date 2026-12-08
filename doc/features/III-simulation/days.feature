# III. Simulation › Time.
# A capability of the feature map (doc/architecture/feature-map.json): its words, then its proof. A met
# scenario names the spec that proves it (Spec, In, Test); a wanted one says what we add and how
# (doc/architecture/registers.md). Run: bun scripts/features.ts run <this file's name>.
Feature: Days, hours and waiting

  Scenario: leaves the world as the wait told hour by hour does, every hour, and tells the same
    Spec: test/small/quiet-wait.test.ts
    In: a wait told only as it ends
    Test: leaves the world as the wait told hour by hour does, every hour, and tells the same

  Scenario: narrates its last hour, and only the hours between are left untold
    Spec: test/small/quiet-wait.test.ts
    In: a wait told only as it ends
    Test: narrates its last hour, and only the hours between are left untold

  Scenario: is not told the same morning twice, nor the same dusk twice running, out of doors
    Spec: test/small/mornings-told.test.ts
    In: the day's turn, told
    Test: is not told the same morning twice, nor the same dusk twice running, out of doors

  Scenario: is told once, as what the wait came to, not beside the old words
    Spec: test/small/mornings-told.test.ts
    In: the day's turn, told
    Test: is told once, as what the wait came to, not beside the old words

  Scenario: goes on from what was told in a game kept and opened again, as the same game does
    Spec: test/small/mornings-told.test.ts
    In: the day's turn, told
    Test: goes on from what was told in a game kept and opened again, as the same game does

  Scenario: under the ground has no sky
    Spec: test/small/mornings-told.test.ts
    In: the day's turn, told
    Test: under the ground has no sky

  @BO-11 @P1 @requirement
  Scenario: Wonders still not found in play
    Wanted: Wonders still not found in play: no rumour of a wonder in the first town; deep sites' wonders unsigned;
      the census after the signs (heard of in 3 of 20 walks, met in none) not re-run since (split from BO-01, 20
      November)
    Status: open (20 Nov)
    When: M22 boredom

  Scenario: pages the hour the book closes in, as a wait told hour by hour pages it
    Spec: test/small/quiet-wait.test.ts
    In: a wait told only as it ends
    Test: pages the hour the book closes in, as a wait told hour by hour pages it
