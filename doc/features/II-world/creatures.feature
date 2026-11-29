# II. World › Creatures and peoples.
# A capability of the feature map (doc/architecture/feature-map.json): its words, then its proof. A met
# scenario names the spec that proves it (Spec, In, Test); a wanted one says what we add and how
# (doc/architecture/registers.md). Run: bun scripts/features.ts run <this file's name>.
Feature: Creatures with lore

  Scenario: A foe's lore told by one who knows its kind
    Spec: test/small/foe-lore.test.ts
    In: what a skill tells of the foe
    Test: is told at the start by one who knows the kind: the dead by their rites

  Scenario: a creature met has an entry with its habits, its weakness and its place in the world
    Wanted: a creature met has an entry with its habits, its weakness and its place in the world
    Toward: test/features/conflict/combat-and-stakes.pin.test.ts (Conflict › Creatures with lore: it.todo)

  @OR-1421 @P2 @requirement
  Scenario: The skill catalogue is thin (22 skills), and most are used in only one of combat, exploration…
    Wanted: The skill catalogue is thin (22 skills), and most are used in only one of combat, exploration and
      conversation: each skill wants a use in each where it makes sense (lore read in a fight against a known kind,
      intimidation in exploration, woodcraft in talk with a forester), held by a census of skills by where they are
      used; new skills are taken in and given something to do, not removed | The owner, 27 November (the orrery spike)
    Status: open (27 Nov)
    When: M22-beta, World

  @OR-1231 @P3 @requirement
  Scenario: Kinds of the bestiary no generated placement can field
    Wanted: Kinds of the bestiary no generated placement can field: 36 of 135, the tame (placed with people, rightly),
      the celestials and giants (an angel, a titan: beyond every danger generation composes), and the kinds whose
      records say nowhere they live (the three-horn, the fern-runner, the bone-kite and the other beasts of a lost
      country; the marilith, the balor): each wants a habitat and an abundance in its record, or a site or setting of
      its own | the bestiary deployment census (OR-1230), 26 November
    Status: open (26 Nov)
    How: a requirement; acceptance: the census's placed kinds rise past 99, each new one from its record's habitat, or
      the kind is named as a setting's own with why
    When: M22-beta, World

  @OR-1422 @P3 @requirement
  Scenario: The old orrery grants Astronomy to the company, where knowledge belongs to characters
    Wanted: The old orrery grants Astronomy to the company, where knowledge belongs to characters: the grant should be
      whoever turned it, or whoever has the learning to take it in, so that a company's members know differently | The
      owner, 27 November (the orrery spike)
    Status: open (27 Nov)
    When: M22-beta, World

  @OR-526 @P3 @direction
  Scenario: SRD proving case 66, the spiders' mother as the SRD Large monstrous spider, deferred at…
    Wanted: SRD proving case 66, the spiders' mother as the SRD Large monstrous spider, deferred at alpha's close
      (handoff-beta.md) and never filed | mission-22/handoff-beta.md; srd-proving-cases.md
    Status: open (25 Nov)
    When: rules

  Scenario: The bestiary's census holds its ratchet
    Spec: test/small/bestiary-census.test.ts
    In: the bestiary census
    Test: is no worse than its ratchet

  Scenario: A beast bred in its country, in every habitat
    Spec: test/small/variants-by-country.test.ts
    In: the variations of the country
    Test: lays a variation of its country on what dens in every habitat

  Scenario: The axis of challenge spans a kind's danger within the budget spent on it
    Spec: test/small/variants-by-country.test.ts
    In: the axis of challenge
    Test: lays the greater only where a budget is spent on it, and within it

  @OR-3700 @P3 @requirement
  Scenario: A local kind cannot be written like a composed base
    Wanted: A local kind cannot be written like a composed base: Kyr's `Species x "…" like lion` takes one ident, so a
      story's kind with its own words (the circus's old lion, the menagerie's young owlbear) lays its variations on
      each Person instead (Variant elder.). The language lane's: `like lion/elder`, or `like lion, elder`, so the kind
      carries them | the bestiary builder, 29 November (the compound names melted)
    Status: open (29 Nov)
    How: a requirement of Kyr.ohm's LocalSpecies (the language lane); acceptance: the nine melted kinds say their
      variations on the kind, and the bestiary census's compound names stay 0
    When: M22-beta, Language

  @OR-3701 @P3 @requirement
  Scenario: A giant's rock is thrown and caught as a thrown thing
    Wanted: A giant's rock is thrown and caught as a thrown thing: Hurl a rock is struck as the giant's blow with its
      extra harm, and its Huge reach carries it over a side's front; the SRD's range and rock catching wait on thrown
      things in a fight | the bestiary builder, 29 November (giants as a size)
    Status: open (29 Nov)
    How: a requirement; acceptance: a giant throws at range, and one who catches rocks may catch it (a save)
    When: rules

  @OR-3702 @P3 @requirement
  Scenario: The variations of challenge are measured, not estimated
    Wanted: The variations of challenge are measured, not estimated: lesser 0.6, greater 1.75, dread 3, great 1.75,
      giant 3 and the brood-mother 1.5 are the bestiary builder's estimates from the measured great rat, centipede and
      snake; `bin/kyrie bestiary challenge` should measure each on a few kinds | the bestiary builder, 29 November
    Status: open (29 Nov)
    How: a requirement; acceptance: data/catalog/challenge.json holds wolf/greater, bear/paragon and the like, and the
      factors are read from them
    When: M22-beta, World
