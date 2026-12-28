# III. Simulation › Work, production and logistics.
# A capability of the feature map (doc/architecture/feature-map.json): its words, then its proof. A met
# scenario names the spec that proves it (Spec, In, Test); a wanted one says what we add and how
# (doc/architecture/registers.md). Run: bun scripts/features.ts run <this file's name>.
Feature: Hunting, gathering, felling, mining, fishing and other work that takes from the land

  Scenario: A herbalist pays for what is gathered, more for the rare
    Spec: test/natural-history.test.ts
    In: natural history
    Test: has a herbalist who pays for what is gathered, more for the rare

  @OR-13296 @P3 @requirement
  Scenario: A fishing pole at the water draws a fish, or junk
    Wanted: Whoever carries a fishing pole may fish wherever there is water to stand by. A cast takes an hour and comes to one of a small table drawn by the place, the season and the day: nothing, a fish of the water's own, junk, and seldom something somebody lost. A fish is eaten, sold or given; junk is a thing, with its small worth. Acceptance: the act is there only with the pole and the water, the same hour of the same day at one place draws the same, a day's fishing earns less than the first room under ground, and no page of the village gains a row for anyone without a pole | the owner, 28 December (asks/2026-12-28-six-things-to-investigate.md, DR-511)
    Status: open (28 Dec)
    When: M22-gamma, Game
