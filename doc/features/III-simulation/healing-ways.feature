# III. Simulation › Bodies, health and death.
# A capability of the feature map (doc/architecture/feature-map.json): its words, then its proof. A met
# scenario names the spec that proves it (Spec, In, Test); a wanted one says what we add and how
# (doc/architecture/registers.md). Run: bun scripts/features.ts run <this file's name>.
Feature: Rest, medicine, surgery and magic that heal by different means and limits

  Scenario: A healing spell cast on another spends the caster's slot
    Spec: test/small/heal-npc.test.ts
    In: casting a healing spell on another person
    Test: heals the injured person and spends the caster’s spell slot

  @OR-13062 @P3 @requirement
  Scenario: Somebody met with a broken leg can have it splinted before they are asked to walk
    Wanted: Wilkin Pike, his leg broken, has "Ask him to come with you" and "Take your leave" alone; asked, he gets up on
      one leg, and is lame until a town | impatient-presser-v3-9, P139 to P141, 28 December
    Status: open (28 Dec)
    How: acceptance: the act of data/situations/caught-below that splints a leg, offered of anybody lame the company
      meets where there is wood and somebody who can, and what it saves them read by the walk out
    When: M22-beta, Game
