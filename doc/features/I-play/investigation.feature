# I. Play › Scenes and their acts.
# A capability of the feature map (doc/architecture/feature-map.json): its words, then its proof. A met
# scenario names the spec that proves it (Spec, In, Test); a wanted one says what we add and how
# (doc/architecture/registers.md). Run: bun scripts/features.ts run <this file's name>.
Feature: Troubles with more than one cause

  Scenario: finds no rat under the corn-store: a swept path first, then a night's watch and a word decide it
    Spec: test/features/choice/store-apprentice.pin.test.ts
    In: Choice & Consequence › A trouble with more than one cause
    Test: finds no rat under the corn-store: a swept path first, then a night's watch and a word decide it

  Scenario: finds a child at the corn-store's grain: her prints first, then bread, not a blow, and where she is sent
    Spec: test/features/choice/store-runaway.pin.test.ts
    In: Choice & Consequence › A trouble with more than one cause
    Test: finds a child at the corn-store's grain: her prints first, then bread, not a blow, and where she is sent

  @RI-01 @P1 @requirement
  Scenario: One existing place worth returning to
    Wanted: One existing place worth returning to: repeatable, time-consuming investigation with context-dependent
      discovery and encounter tables; later visits reflecting what is established, time passed, circumstance and what
      the character knows or can do; durable discoveries, no resettable treasure, farming or generic repeatable
      quests; reachable and revisitable by reliable navigation
    Status: open · From AP-17
    How: 70 of 80 stretches round Thornhaven hold nothing; meetings sparse away from the start; half an hour without a
      quest finds nothing; POI density never measured (rovers improved it) · **Measured 17 Nov (round 7)**, the POI
      density AP-17 said was never measured (scratch /var/tmp/kyrie/m22/r7/poi.ts, a world as DrawnWorld starts it,
      wanderer): of the open country's stretches, those with no one and nothing at them, no sight on a condition, and
      no way off to a place: a1 99 of 218 (45 %), kite 104 of 235 (44 %), thorn 127 of 260 (49 %); someone or
      something at 31/37/43, a conditional sight at 32/48/35. Not the same count as AP-17's 70 of 80 round Thornhaven
      (that was the stretches near the start, by play). The returning place itself (the quarry pit, undertown.kyrt,
      RI-01 cited there) is authored; its acceptance by repeat visits is unmeasured
    When: M21, playability
