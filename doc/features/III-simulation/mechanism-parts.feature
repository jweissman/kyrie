# III. Simulation › Skills, tools, craft and mechanisms.
# A capability of the feature map (doc/architecture/feature-map.json): its words, then its proof. A met
# scenario names the spec that proves it (Spec, In, Test); a wanted one says what we add and how
# (doc/architecture/registers.md). Run: bun scripts/features.ts run <this file's name>.
Feature: Mechanisms whose parts explain what they do

  @OR-9266 @P3 @requirement
  Scenario: The barrow's counterweight understood by its chain, pin and drum
    Wanted: The counterweight that lowers the barrow's stone has a chain, a drum, a pawl and a pin. A company that
      looks closely sees the pin is bronze and worn, and can draw it to drop the stone behind its pursuers, wedge the
      drum to hold the way open, oil the pawl to lower it in silence, or mend the chain to use it again. A mechanism
      is made of parts, and each can be understood, obstructed, repaired or circumvented with real capabilities | the
      owner's archaeology, 21 December (asks/2026-12-21-archaeology.md, G03)
    How: mechanisms as assemblies of parts with states and functions (III mechanism-acts, physical-mechanisms);
      OR-1912's counterweight the first
    Status: open (21 Dec): recorded, not activated; in no slice or queue
