# I. Play › Scenes and their acts.
# A capability of the feature map (doc/architecture/feature-map.json): its words, then its proof. A met
# scenario names the spec that proves it (Spec, In, Test); a wanted one says what we add and how
# (doc/architecture/registers.md). Run: bun scripts/features.ts run <this file's name>.
Feature: Acts offered in a scene

  Scenario: The place at rest is one menu, the engine's four first
    Spec: test/small/one-menu.test.ts
    In: the place at rest
    Test: is one menu: the engine's four, then the rest a page at a time, every row of the scene on a page

  @OR-1102 @P2 @requirement
  Scenario: Slice 4: light a room
    Wanted: Slice 4: light a room: the effect language's targets it and here (L1) and Try <verb> on <target> (L2); a
      place kindled stays lit for the next descent, its painting, telling and dwellers answering |
      doc/design/research-abilities-and-the-world-2026-11-26.md, with the owner's answers, 26 November
    Status: open (26 Nov)
    How: language (leave given, 26 November), data, runtime; its language, L1 and L2, landed as OR-1221, and a verb
      tried here is written by Exposure (OR-1103); what is left is the kernel's kindled/kindledUntil, benighted
      reading it, and the lamp or Continual Flame that writes it
    When: M22-beta, Instruments

  Scenario: is asked at the place, the place and who is about it, the roll of who is here left to their likenesses
    Spec: test/small/scene-told.test.ts
    In: what the scene tells
    Test: is asked at the place, the place and who is about it, the roll of who is here left to their likenesses

  Scenario: is asked only at the place: in a talk, none
    Spec: test/small/scene-told.test.ts
    In: what the scene tells
    Test: is asked only at the place: in a talk, none

  Scenario: leaves out what the opening told, and the first goal its last page said
    Spec: test/small/scene-told.test.ts
    In: what the scene tells
    Test: leaves out what the opening told, and the first goal its last page said

  Scenario: tells what came of an act done where the company stands after the place, the place then only looked about
    Spec: test/small/scene-told.test.ts
    In: what the scene tells
    Test: tells what came of an act done where the company stands after the place, the place then only looked about
