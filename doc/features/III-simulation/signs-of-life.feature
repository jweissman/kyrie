# III. Simulation › Living things and their ecology.
# A capability of the feature map (doc/architecture/feature-map.json): its words, then its proof. A met
# scenario names the spec that proves it (Spec, In, Test); a wanted one says what we add and how
# (doc/architecture/registers.md). Run: bun scripts/features.ts run <this file's name>.
Feature: Tracks, spoor, sounds and droppings to read

  @OR-9267 @P3 @requirement
  Scenario: The boar's runs followed to the wallow
    Wanted: The herb-dealer says the boar has had two dogs this year. Its runs are in the holly: tracks, rootings, a
      rub on the oak at shoulder height. Followed, they lead to the wallow where it lies up at noon. The company can
      watch it feed on the beech-mast, come back at dusk when it is gone, bait it to the trap, tame its farrow, or
      leave it alone; a creature has a territory, habits and a life that can be acted upon without a fight | the
      owner's archaeology, 21 December (asks/2026-12-16-archaeology.md, G07)
    How: creatures with territories, routines and signs the world places (III habitats, food-chains); the authoring
      exercise of 18 December's runs and wallow
      (doc/architecture/mission-22/beta/authoring-exercise-2026-12-18.md (archived: docs-prune-2026-12-28))
      the first
    Status: open (21 Dec): recorded, not activated; in no slice or queue

  Scenario: is heard from the stair, its spoor seen on a look, and the way in says it may come at you
    Spec: test/small/foreboding.test.ts
    In: a band that falls on whoever comes in, foreboded
    Test: is heard from the stair, its spoor seen on a look, and the way in says it may come at you

  @OR-13628 @P2 @defect
  Scenario: The world gate counts a band's sound wherever the rules tell it
    Wanted: Twenty-one bands of three first dungeons were read as unwarned of on the day their sounds came to be told by
      one line of the rules', beside a way and naming no band; every one had its sound and its spoor | the world gate, 29 December
    Spec: test/small/foreboding.test.ts
    In: a band that falls on whoever comes in, foreboded
    Test: is counted by the world gate, sound and spoor, and found out where one of them is wanting
    Status: closed (29 Dec, world-gate-1229): a band's sound and its smell are counted where the rules tell them beside a
      way, and its spoor where it is written; none of the three dungeons has a band unwarned of
    When: M22-beta, Instruments
