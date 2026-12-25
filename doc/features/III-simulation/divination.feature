# III. Simulation › Religion, magic and transformation.
# A capability of the feature map (doc/architecture/feature-map.json): its words, then its proof. A met
# scenario names the spec that proves it (Spec, In, Test); a wanted one says what we add and how
# (doc/architecture/registers.md). Run: bun scripts/features.ts run <this file's name>.
Feature: Divination under the same rules of knowing as any inquiry

  @OR-9252 @P3 @requirement
  Scenario: The bones say north, and no further
    Wanted: The hedge-witch casts the knucklebones for the lost boy: north, by water, alive tonight. She cannot say
      which water, nor whether he will be alive tomorrow, and she will not cast again for a week. It is enough to turn
      the search to the river and not the moor, and the company still has to find him. A divination has a scope, a
      resolution and a reliability, and leaves what it cannot reach uncertain | the owner's archaeology, 21 December
      (asks/2026-12-16-archaeology.md, C12)
    How: each extraordinary sense declared with scope, resolution, reliability and limits under the same rules of
      knowing as any inquiry (III truth-and-knowledge); its result a claim with its source
    Status: open (21 Dec): recorded, not activated; in no slice or queue
