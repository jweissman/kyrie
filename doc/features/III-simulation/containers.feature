# III. Simulation › Things and their properties.
# A capability of the feature map (doc/architecture/feature-map.json): its words, then its proof. A met
# scenario names the spec that proves it (Spec, In, Test); a wanted one says what we add and how
# (doc/architecture/registers.md). Run: bun scripts/features.ts run <this file's name>.
Feature: Things holding things, with limits of room, weight and reach

  @OR-4022 @P3 @direction
  Scenario: Creation's order unchanged; the pack has no physical model
    Wanted: Creation's order unchanged; the pack has no physical model
      Archaeology (21 Dec, G02): a vessel holds a substance (wine, water, oil) that can be mixed, spilled, replaced or
      put to a fictional use, useful or harmful | the owner's archaeology, 21 December
      (asks/2026-12-21-archaeology.md, G02).
    Status: open (29 Nov)
    Sources: the owner (as cited); re-heard by the asks audit of 29 Nov from the bankrupt batch, where it was OPR-07
      (doc/architecture/register-archive.md)
    When: re-heard, 29 Nov
