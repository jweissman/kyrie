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

  @OR-8638 @P2 @requirement
  Scenario: A dragon's breath as the SRD models it, and each shortfall a row
    Wanted: "Do we even model breath weapons faithfully? Aren't there dragon families?": breath weapons read against
      the SRD (shape, damage by age, save, recharge), each place the engine falls short filed as a row of its own
      (OR-8604 asks for the page; this asks for the rules beneath it) | the owner, 15 December (asks/2026-12-15-encyclopedia-browse.md); found unticketed by the lead's sweep of the encyclopedia asks
    Status: open (15 Dec)
    When: M22-beta, Game

  @OR-8656 @P2 @requirement
  Scenario: Creatures with no clear concept cut or reconceived
    Wanted: "there's some creatures we should just remove (what is the 'Tide-Caller' supposed to be anyway?). We could
      reconceptualize as a plesiosaur perhaps": a pass over the bestiary for creatures no one could picture, each cut
      or given a body and a place (the Tide-caller, "a thing that lives in the sea … and calls, in the voices of the
      drowned", as a plesiosaur that hunts by mimicry), the encyclopedia's pages and the corpus's uses kept true | the owner, 15 December, evening (asks/2026-12-15-pages-creatures-compactification.md)
    Status: open (15 Dec)
    When: M22-beta, World

  @OR-9724 @P2 @requirement
  Scenario: A creature's page cross-links its common spells
    Wanted: A creature's page cross-links its common spells and says how often it casts each (at will, so many a day,
      once a long rest), never spelling a common spell out; only an ability truly its own is written out, and the room
      freed goes to the creature: its habitat, behaviour and society | The owner, 24 December
      (asks/2026-12-24-encyclopedia-notes.md)
    Status: open (24 Dec)
    When: M22-beta, World

  @OR-9725 @P2 @requirement
  Scenario: A creature's feats are headed Feats
    Wanted: The creature page's section listing its feats is headed "Feats", not "See also", its wikilinks to the
      traits kept | The owner, 24 December (asks/2026-12-24-encyclopedia-notes.md)
    Status: open (24 Dec)
    When: M22-beta, World

  @OR-9726 @P2 @direction
  Scenario: Creatures differ from one another
    Wanted: Creatures want more unique behaviour, profile and abilities, differentiated more broadly: some will come
      with the SRD made accurate; the encyclopedia is read as the design instrument that shows where kinds blur | The
      owner, 24 December (asks/2026-12-24-encyclopedia-notes.md)
    Status: open (24 Dec)
    When: M22-beta, World
