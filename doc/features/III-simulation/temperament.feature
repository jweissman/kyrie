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

  @OR-7330 @P2 @requirement
  Scenario: A script's line opened by a person's graded word
    Wanted: Eco's graded words as checks in a scene script: the 27 attributes in four dimensions (physical: spirit,
      strength, cunning, agility, guile; social: wealth, sophistication, power, knowledge; mental: insight, depth,
      education, disposition, valor, presence; spiritual: wit, empathy, integrity, beauty, charm, resolve, temperament,
      gender, philosophy, faith, demeanor, justice), each a scale of four words. `[naive]`, a first-column word, opens
      a line to that tier alone; any higher word is inclusive upward (`Agree with her [contemplative]` is open to the
      contemplative and the enlightened). The words a Mercy vocabulary in data/rules, the check a condition phrase as
      `[if …]` is, the tier a world fact of the person, drawn by their own id (middle tiers about 49% each, an extreme
      about 1%) | the owner, 3 December ("a very rich starting point to design other systems around");
      jweissman/eco src/ecosphere/types/Person.ts
    Status: open (3 Dec)
    How: acceptance: a fragment's scene with a line `[contemplative]` offered to a contemplative and an enlightened
      company member and to no naive or narrow one, and `[naive]` to the naive alone; the tiers read from the world,
      the same on every replay
    When: M22-beta, Instruments

  @OR-7331 @P3 @direction
  Scenario: The SRD's six derived from the graded words
    Wanted: The big six as derivations of the core values, not independent numbers: strength from strength and
      spirit; dexterity from agility; constitution from health, spirit and resolve; intelligence from insight,
      education and depth; wisdom from knowledge, philosophy and empathy; charisma from presence, charm, beauty and
      guile (the lead's first mapping, not yet ruled). The goal is that the heroic attributes matter to the
      simulation; meanwhile they matter to the fiction and open talk that would not exist otherwise | the owner, 2
      and 3 December
    Status: open (3 Dec)
    How: a direction kept whole; its first proof, a derivation table in Deem and a spec that a rolled person's six
      fall within the SRD's ranges and move with their words
    When: M22-gamma
