# III. Simulation › Combat, danger and survival.
# A capability of the feature map (doc/architecture/feature-map.json): its words, then its proof. A met
# scenario names the spec that proves it (Spec, In, Test); a wanted one says what we add and how
# (doc/architecture/registers.md). Run: bun scripts/features.ts run <this file's name>.
Feature: Armour that guards its parts of the body or its kinds of harm

  @OR-9246 @P3 @requirement
  Scenario: The knight's plate against a foe whose touch goes through it
    Wanted: A knight who chose heavy plate for the barrow meets the drowned thing in the sluice, whose touch is cold
      that no steel keeps out and whose grip is worst on a man who cannot swim in iron. The armour she trusted is the
      wrong armour here; the company that read the sluice's dead beforehand came in leather and rope. Armour guards
      what it guards, against the kinds of harm it was made for | the owner's archaeology, 21 December
      (asks/2026-12-16-archaeology.md, B (the owner's encounters))
    How: harm typed by kind and armour by what it covers and resists (SRD's touch attacks and armour check penalty,
      the condition ladders of OR-8346)
    Status: open (21 Dec): recorded, not activated; in no slice or queue
