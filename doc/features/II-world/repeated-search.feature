# II. World › Exploration and adventure sites.
# A capability of the feature map (doc/architecture/feature-map.json): its words, then its proof. A met
# scenario names the spec that proves it (Spec, In, Test); a wanted one says what we add and how
# (doc/architecture/registers.md). Run: bun scripts/features.ts run <this file's name>.
Feature: A place searched again, finding more by conditions, skill, gear and time

  @OR-9271 @P3 @requirement
  Scenario: The ledge searched again after the thaw
    Wanted: In the autumn the ledge above the first deep held nothing but the companion who waited there. In spring,
      after the thaw has brought down part of the bank, a company with a better lamp and a climber's rope searches it
      again and finds the old adit the fall uncovered. Returning to a known place can find new things because time,
      skill, gear or conditions have changed | the owner's archaeology, 21 December (asks/2026-12-21-archaeology.md,
      H02)
    How: a place's finds keyed by conditions (season, light, gear, skill, prior discoveries), stable by identity so a
      search again under the same conditions finds the same (OR-8126)
    Status: open (21 Dec): recorded, not activated; in no slice or queue
