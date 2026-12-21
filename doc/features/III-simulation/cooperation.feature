# III. Simulation › Work, production and logistics.
# A capability of the feature map (doc/architecture/feature-map.json): its words, then its proof. A met
# scenario names the spec that proves it (Spec, In, Test); a wanted one says what we add and how
# (doc/architecture/registers.md). Run: bun scripts/features.ts run <this file's name>.
Feature: Many hands on work beyond one

  @OR-4016 @P3 @direction
  Scenario: Allegiance as a ladder beyond the fight
    Wanted: Allegiance as a ladder beyond the fight (the owner, 19 November, on CB-11): persuaded (a talk outcome),
      charmed (SRD Charm Person/Monster: the caster a friend, ends on harm, remembered after), dominated (SRD Dominate:
      commanded, a save against its nature), turned or compelled, each a world fact with a source and a duration that
      talk, travel, companionship and the card's side all read. Today charm and domination exist only inside a fight
      (src/battle.ts's turned and dominated control, src/rules/targeting.ts's sides) and lapse with it; Charm Person and
      Dominate Person are E1. Wants: an allegiance relation (grade, source, toward), what each grade permits (follow,
      fight beside, obey, tell what it knows), how it ends (duration, harm, save, distance). CB-11 and RI-03 are faces
      of it; CB-11's ruling until then: drawn on the company's side only if it joins
    Status: open (29 Nov)
    Sources: the owner (as cited); re-heard by the asks audit of 29 Nov from the bankrupt batch, where it was SR-04
      (doc/architecture/record.md)
    When: re-heard, 29 Nov

  Scenario: executes a named two-role collective act as one action
    Spec: test/small/gamma-expressive-capability.test.ts
    In: Gamma expressive capability probes
    Test: executes a named two-role collective act as one action
