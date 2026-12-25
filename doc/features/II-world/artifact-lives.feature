# II. World › History, civilizations, artifacts and cosmology.
# A capability of the feature map (doc/architecture/feature-map.json): its words, then its proof. A met
# scenario names the spec that proves it (Spec, In, Test); a wanted one says what we add and how
# (doc/architecture/registers.md). Run: bun scripts/features.ts run <this file's name>.
Feature: Great things with makers, owners, journeys, claims, losses and finds

  @OR-9255 @P3 @requirement
  Scenario: A sword broken in the barrow and reforged remembers it is the same sword
    Wanted: The robbers' captain's sword breaks on the barrow's door. The company carries the pieces home and the
      smith reforges it, shorter, with the old hilt. It is still the captain's sword: his brother knows it at a glance
      in the market, a song about the barrow names it, and when it kills the thing in the sluice that deed is added to
      it. An important thing keeps its history through making, finding, giving, damage, repair and reforging | the
      owner's archaeology, 21 December (asks/2026-12-16-archaeology.md, D14)
    How: a thing's identity kept through transformation (III thing-identity, repair; VI stable-identity), its history
      a list of events with their actors
    Status: open (21 Dec): recorded, not activated; in no slice or queue
