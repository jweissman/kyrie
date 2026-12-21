# III. Simulation › Situations, occasions and stories.
# A capability of the feature map (doc/architecture/feature-map.json): its words, then its proof. A met
# scenario names the spec that proves it (Spec, In, Test); a wanted one says what we add and how
# (doc/architecture/registers.md). Run: bun scripts/features.ts run <this file's name>.
Feature: Occasions that bring people and circumstance into a meaningful meeting

  @OR-9276 @P3 @requirement
  Scenario: Lammas at the drove green
    Wanted: At Lammas the drove green fills: the drovers bring the year's last cattle, the shrine blesses the first
      loaf, there is a wrestling match the smith always wins, and a hiring fair where the farmers take on hands.
      Everyone the company knows is there for reasons of their own, and their lives meet for a day: a quarrel settled,
      a match made, a debt called in public | the owner's archaeology, 21 December (asks/2026-12-21-archaeology.md,
      I05)
    How: occasions on the calendar as gatherings of people with aims (III occasions, II social-places), each person's
      presence and errand their own
    Status: open (21 Dec): recorded, not activated; in no slice or queue

  Scenario: takes up its matters in order, each until it is decided or its time is up, and is over after the last
    Spec: test/occasions.test.ts
    In: an occasion
    Test: takes up its matters in order, each until it is decided or its time is up, and is over after the last
