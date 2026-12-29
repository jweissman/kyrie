# III. Simulation › Combat, danger and survival.
# A capability of the feature map (doc/architecture/feature-map.json): its words, then its proof. A met
# scenario names the spec that proves it (Spec, In, Test); a wanted one says what we add and how
# (doc/architecture/registers.md). Run: bun scripts/features.ts run <this file's name>.
Feature: Large and small bodies, with their chances of grappling, reach, evasion and aim

  @OR-12261 @P2 @defect
  Scenario: A cloak that is said to lose one blow in ten loses one in ten
    Wanted: The cloak and robe of Elvenkind and the robe of Blending have an evasion of 10, and the displacer cloak 20, as
      if it were a hundredth part. The rules throw a d20 against 20 less the evasion (Fighting): the first three turn
      eleven landed blows in twenty, where two of them say one in ten, and the displacer cloak turns every one, where it
      says one in five. Acceptance: each turns the share of blows its words say, by the miss chance the rules already
      throw on a hundred (concealment), and the sheet says the same | found while the village's shelf was chosen
    Status: open (29 Dec)
    When: M22-beta, Game
