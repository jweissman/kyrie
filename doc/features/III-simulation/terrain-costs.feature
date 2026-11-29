# III. Simulation › Land, weather and the turning year.
# A capability of the feature map (doc/architecture/feature-map.json): its words, then its proof. A met
# scenario names the spec that proves it (Spec, In, Test); a wanted one says what we add and how
# (doc/architecture/registers.md). Run: bun scripts/features.ts run <this file's name>.
Feature: Ground that sets the pace: speed, sight, fatigue, burden and shelter

  @OR-4014 @P3 @direction
  Scenario: Travel cost
    Wanted: Travel cost (F): a six-to-eight-hex journey differs from one hex only in time
    Status: open (29 Nov)
    Sources: the owner (as cited); re-heard by the asks audit of 29 Nov from the bankrupt batch, where it was TR-03
      (doc/architecture/register-archive.md)
    When: re-heard, 29 Nov
