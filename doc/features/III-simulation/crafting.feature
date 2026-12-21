# III. Simulation › Skills, tools, craft and mechanisms.
# A capability of the feature map (doc/architecture/feature-map.json): its words, then its proof. A met
# scenario names the spec that proves it (Spec, In, Test); a wanted one says what we add and how
# (doc/architecture/registers.md). Run: bun scripts/features.ts run <this file's name>.
Feature: Making that turns declared inputs into outputs, their materials traced

  @OR-7749 @P3 @direction
  Scenario: Herbs prepared and their products: the four all-purposes and the intentions
    Wanted: Preparing herbs, attuning and enchanting into many products (sachets, poppets, infusions, ointments, baths,
      oils, incenses); the four elemental all-purpose cantrips; the intentions herbs carry (protection, love, healing,
      luck, money and more), each with an implication in play | the owner, 2 December
    Status: open (7 Dec, register-1207)
    How: after the five colours' herbs economy (OR-7715)
    When: M23, World

  Scenario: is offered of two, each once
    Spec: test/small/brewed-of-two.test.ts
    In: a thing made of two
    Test: is offered of two, each once
