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
      (asks/2026-12-16-archaeology.md, G02).
    Status: open (29 Nov)
    Sources: the owner (as cited); re-heard by the asks audit of 29 Nov from the bankrupt batch, where it was OPR-07
      (doc/architecture/record.md)
    When: re-heard, 29 Nov

  @OR-11607 @P3 @direction
  Scenario: What the company has is in something: a bag, a basket, a chest, a saddlebag, or a store left at home
    Wanted: Things are in real containers, each a run of even slots, with no packing by shape; whose a thing is and where it lies go on mattering (what is in the saddlebag is where the mule is) | the owner, 25 December (asks/2026-12-25-rehearsal-and-ensemble.md, §4)
    How: ownership and place are facts already, and the company's stores and the mule stand (OR-8727's row, the pack mule); this takes back OPR-07's "the pack has no physical model" (OR-4022) as far as a container and its slots, and no further
    Status: open (25 Dec)
    When: M22-gamma, Game

  @OR-8132 @P2 @requirement
  Scenario: Containers nest, and taking reaches through what is not shut
    Wanted: Containment is one level deep. The owner, 9 December: "is it possible to situate a book in a box on a shelf eg?" `inside(find, box)` is taken only where the box stands in the place (data/rules/belongings.kyr, take_out). Acceptance: containers nest; taking reaches through open containers to any depth, seeing stops at a shut one, putting in works at any depth, and a thing's whereabouts are told ("in the box on the shelf"); a fragment spec on the containers horizon | the owner, 9 December (asks/2026-12-09-consequences.md)
    Status: open (9 Dec)
    When: M22-beta, World
