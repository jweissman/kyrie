# I. Play › The company.
# A capability of the feature map (doc/architecture/feature-map.json): its words, then its proof. A met
# scenario names the spec that proves it (Spec, In, Test); a wanted one says what we add and how
# (doc/architecture/registers.md). Run: bun scripts/features.ts run <this file's name>.
Feature: Lodging and rest

  Scenario: is rented, keeps what is left in its chest two days, greets the company back, and gives the room's night
    Spec: test/features/world/a-room-of-ones-own.pin.test.ts
    In: a room of one's own at the inn
    Test: is rented, keeps what is left in its chest two days, greets the company back, and gives the room's night

  Scenario: has the answer to a letter home sent up to the room's pillow
    Spec: test/features/world/a-room-of-ones-own.pin.test.ts
    In: a room of one's own at the inn
    Test: has the answer to a letter home sent up to the room's pillow

  Scenario: keeps what is in the chest through a save and resume
    Spec: test/features/world/a-room-of-ones-own.pin.test.ts
    In: a room of one's own at the inn
    Test: keeps what is in the chest through a save and resume

  Scenario: is let on the house's own terms: an inn's room in Porthalen, a guest-cell at Gatesend
    Spec: test/features/world/a-room-of-ones-own.pin.test.ts
    In: a room of one's own at the inn
    Test: is let on the house's own terms: an inn's room in Porthalen, a guest-cell at Gatesend

  Scenario: is let once the company has been below, and keeps what is left in its chest through an expedition
    Spec: test/features/world/the-loft-kept.pin.test.ts
    In: World › The loft kept
    Test: is let once the company has been below, and keeps what is left in its chest through an expedition

  @CP-06 @P3 @direction @deferred
  Scenario: Orsino room and shop tables not drawn
    Wanted: Orsino room and shop tables not drawn; dungeon and room generation from Orsino; Orsino's companions,
      deities and dungeons; generated planes and cities
    Status: deferred (19 Nov, re-triaged)
    How: M23 candidate: dungeon, room and shop generation from Orsino's tables, its companions, deities, planes and
      cities is generation breadth past the first hour. Was: Deferred, unverified since 8 Nov
    Sources: M19-207 (remainder), M19-210, capability-audit
    When: later
