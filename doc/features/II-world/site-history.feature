# II. World › Exploration and adventure sites.
# A capability of the feature map (doc/architecture/feature-map.json): its words, then its proof. A met
# scenario names the spec that proves it (Spec, In, Test); a wanted one says what we add and how
# (doc/architecture/registers.md). Run: bun scripts/features.ts run <this file's name>.
Feature: Sites with purposes, use, abandonment, damage and later dwellers

  @OR-9270 @P3 @requirement
  Scenario: The barrow read room by room
    Wanted: The barrow was raised as a king's tomb, robbed in the Aenean years by men who cut the second passage, used
      as a smugglers' store when the coast road ran past it, and taken by the dead when the smugglers broke the inner
      seal. Each layer shows: the tool marks of the robbers' passage, the smugglers' kegs in the side chamber, the
      seal broken from the wrong side. Who built a site, for what, with what, and what came after, decides its rooms
      and those in them | the owner's archaeology, 21 December (asks/2026-12-16-archaeology.md, G12, H06)
    How: a site generated from a history of builders, uses and damages, its rooms, contents and dwellers following
      from it (II fitting-rooms, V coherent-places)
    Status: open (21 Dec): recorded, not activated; in no slice or queue
