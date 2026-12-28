# III. Simulation › Perception, evidence and knowledge.
# A capability of the feature map (doc/architecture/feature-map.json): its words, then its proof. A met
# scenario names the spec that proves it (Spec, In, Test); a wanted one says what we add and how
# (doc/architecture/registers.md). Run: bun scripts/features.ts run <this file's name>.
Feature: Knowing how a thing is known: seen, taught, remembered, told, inferred, read

  Scenario: What was read is known as read, in the notice that said it
    Spec: test/small/where-it-came-from.test.ts
    In: where what is known came from
    Test: is the notice, where a notice was read

  @OR-12952 @P1 @defect
  Scenario: The note beside a question names the true source of what it rests on, or is left out
    Wanted: "Tolman told you how things are" of one only asked along, and "you saw it yourself" of a wolf killed
      twenty winters ago | careful-reader-v3-14, P64 and P69, 27 December
    Spec: test/small/where-it-came-from.test.ts
    In: where what is known came from
    Test: is what is so, by each way it was learnt
    Spec: test/small/where-it-came-from.test.ts
    In: where what is known came from
    Test: is nobody's telling, where the question waits on none
    Status: closed (27 Dec, cold14-1228): each way a thing is learnt has its own words: told by whom, heard or read or
      known from what was seen, and where, or the company's own deed; a question that waits on no telling claims none.
      The prologues' own deeds had been written as the boy's telling, and say now that the company did them
    When: M22-beta, Game
