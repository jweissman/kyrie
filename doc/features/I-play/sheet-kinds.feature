# I. Play › Character development, charms and the Book.
# A capability of the feature map (doc/architecture/feature-map.json): its words, then its proof. A met
# scenario names the spec that proves it (Spec, In, Test); a wanted one says what we add and how
# (doc/architecture/registers.md). Run: bun scripts/features.ts run <this file's name>.
Feature: Skills as competence, abilities as interventions, perks as exceptional openings

  Scenario: the sheet census holds its counts: differences the rules make that the sheet hides, and rows nothing reads
    Spec: test/small/sheet-census.test.ts
    In: the sheet census
    Test: hides no more differences the rules make than it did (a), nor shows more that nothing reads (b)

  Scenario: the sheet shows a perk's initiative, a save of one kind, a blow's bonus and the armour class itself
    Spec: test/small/sheet-census.test.ts
    In: the sheet census
    Test: shows on the sheet a perk's initiative, a save of one kind, a blow's bonus and the armour class itself

  Scenario: a quality a perk raises is read by a field check as by a fight, and counted once (OR-6099)
    Spec: test/small/sheet-census.test.ts
    In: a quality a perk raises (OR-6099)
    Test: is read by a field check as by a fight, and counted once

  @OR-6300 @P2 @requirement
  Scenario: Every difference the rules make shows on the character sheet: the census's hidden count at zero
    Wanted: Every difference in the engine that makes a difference also makes one on the character sheet (the owner,
      1 December: "character sheets out"): the 160 still hidden of scripts/sheet-census.ts, chiefly what a condition
      held does (evasion, all rolls, lost turns, harm at a turn's end: 75), a caster's spell difficulty (27), what can
      be carried (9), a perk's bonus to a check its holder is untrained in (12), a save of a kind outside the six rows
      (will), the search, and the level | the sheet census, 1 Dec (yard-1201)
    Status: open (1 Dec)
    How: a Bearing per reading (Under: what each condition held does, said as MechanicsText says it; Spells: their
      difficulty; Carries: up to N), and a skill row for a check a trait moves though untrained; the ratchet
      (doc/architecture/sheet-census.json) lowered with each
    When: M22-beta, Game

  @OR-6301 @P3 @requirement
  Scenario: Everything on the character sheet is read by something: no dead row, no difference shown and unread
    Wanted: Everything that makes a difference on the sheet is carried into the stories and the simulation (the owner,
      1 December): the specialty row, which no variation of the census moves together with anything the rules read
      (its spells are given at creation), and the 14 differences shown and unread (a weapon or a coat that differs
      from another only by its name, a skill's source) | the sheet census, 1 Dec (yard-1201)
    Status: open (1 Dec)
    How: the census reads what a specialty governs (the spells an advance offers: Advancement), and a weapon's or a
      coat's name differs in play only where something reads it (a buyer, a story's condition) or is said as the same
    When: M22-beta, Game
