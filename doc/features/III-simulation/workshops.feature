# III. Simulation › Skills, tools, craft and mechanisms.
# A capability of the feature map (doc/architecture/feature-map.json): its words, then its proof. A met
# scenario names the spec that proves it (Spec, In, Test); a wanted one says what we add and how
# (doc/architecture/registers.md). Run: bun scripts/features.ts run <this file's name>.
Feature: Workshops with equipment, room, hands and access

  @OR-9257 @P3 @requirement
  Scenario: A smith with no forge is a smith in name
    Wanted: The company's smith is a smith by her sheet, but in the oubliette she has no forge, no anvil and no iron,
      and nothing she knows can be done with her hands alone. In the first town the forge is the blacksmith's, and she
      must rent its hours, buy the charcoal and bring her own bar. A trade is practised with its tools, its materials,
      its place and its knowledge, not by its name | the owner's archaeology, 21 December
      (asks/2026-12-21-archaeology.md, E03)
    How: a process requiring a place with equipment, materials and a technique, each a world fact (III workshops,
      techniques, processing-stages)
    Status: open (21 Dec): recorded, not activated; in no slice or queue
