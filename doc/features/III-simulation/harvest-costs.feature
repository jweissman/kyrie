# III. Simulation › Living things and their ecology.
# A capability of the feature map (doc/architecture/feature-map.json): its words, then its proof. A met
# scenario names the spec that proves it (Spec, In, Test); a wanted one says what we add and how
# (doc/architecture/registers.md). Run: bun scripts/features.ts run <this file's name>.
Feature: Taking from the land that changes what is left

  @OR-9268 @P3 @requirement
  Scenario: Too much woundwort taken from the old woods
    Wanted: Woundwort grows by the old woods' streams, where alder shades the bank; the herb-dealer knows it and so,
      now, does the company's naturalist, who can tell it from hemlock water-dropwort and knows it flowers after the
      first warm rain. The company sells it by the armful all spring. By autumn the banks are bare, the dealer's price
      has doubled, and next year there is less. What lives somewhere lives there for a reason the naturalist can
      learn, and taking from the land changes what is left | the owner's archaeology, 21 December
      (asks/2026-12-21-archaeology.md, G06, G08)
    How: plants and beasts placed by terrain and climate with stocks that regrow (III plant-life, populations,
      specimens), extraction drawing them down
    Status: open (21 Dec): recorded, not activated; in no slice or queue
