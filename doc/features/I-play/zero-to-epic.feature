# I. Play › Character development, charms and the Book.
# A capability of the feature map (doc/architecture/feature-map.json): its words, then its proof. A met
# scenario names the spec that proves it (Spec, In, Test); a wanted one says what we add and how
# (doc/architecture/registers.md). Run: bun scripts/features.ts run <this file's name>.
Feature: A life from level zero, little trained, to an exceptional figure

  @OR-9253 @P3 @requirement
  Scenario: A scullion with no calling, and years later a name in the Annals
    Wanted: She begins as nobody: a scullion at the Stone Horn, level zero, no calling, a knife for the vegetables.
      She learns letters from the scrivener, carries for the company that lodges there, is taken on as a hand,
      qualifies as a ranger after a winter in the woods, founds a company of her own, and is named years on in the
      Annals for what she did at the Long Man, all one life, never a new character | the owner's archaeology, 21
      December (asks/2026-12-21-archaeology.md, D01)
    How: a commoner's start at level zero (OR-3989's standings), callings qualified for by deeds and training, not
      chosen only at creation; held as a long headless walk of one life by its milestones
    Status: open (21 Dec): recorded, not activated; in no slice or queue
