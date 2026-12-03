# III. Simulation › People's motives, memory and bonds.
# A capability of the feature map (doc/architecture/feature-map.json): its words, then its proof. A met
# scenario names the spec that proves it (Spec, In, Test); a wanted one says what we add and how
# (doc/architecture/registers.md). Run: bun scripts/features.ts run <this file's name>.
Feature: Temperament in how a person acts and speaks, never in what an act means

  Scenario: are drawn by each person's own id, the same on every replay
    Spec: test/small/town-natures.test.ts
    In: the natures of the first town's people
    Test: are drawn by each person's own id, the same on every replay

  Scenario: lean by what a person does: a shrine-keeper idealist or guardian, a storekeeper guardian
    Spec: test/small/town-natures.test.ts
    In: the natures of the first town's people
    Test: lean by what a person does: a shrine-keeper idealist or guardian, a storekeeper guardian

  Scenario: speak in a voice of their own, droll or grim, each line within the speech rules
    Spec: test/small/town-natures.test.ts
    In: the natures of the first town's people
    Test: speak in a voice of their own, droll or grim, each line within the speech rules

  Scenario: asks a question of the company unasked, by the keeper's nature, once she knows its face
    Spec: test/small/town-standing.test.ts
    In: the path to companionship with the first town
    Test: asks a question of the company unasked, by the keeper's nature, once she knows its face

  @OR-2524 @P3 @direction
  Scenario: Natures for everyone drawn, read by what they do
    Wanted: Natures, roles and graded features for every person a world draws (beyond the first town's three), the
      occupation's lean from the concept algebra's 288 (OR-2536), and roles read in behaviour beyond a bond: an
      inspector checks the company's goods, a mastermind plans against it, a provider feeds the hungry stranger; the
      company's own nature a word in the book | doc/design/direction-2026-11-29-concept-algebra.md; OR-2537
    Status: open (29 Nov)
    When: M22-gamma

  @OR-7347 @P2 @direction
  Scenario: The persona core as the design system of the fiction's checks
    Wanted: The persona's graded words as a whole design system for the conversation side's skill checks and the
      fiction: what a person notices, says, refuses and offers, read from their words and the company's; the six
      remain the fight's honest numbers (OR-7330, OR-7331) | the owner, 3 December
    Status: open (3 Dec)
    How: a direction kept whole: its first proofs the scene checks (OR-7330) and the first town's people reacting by
      their own words
    When: M22-beta, Instruments
