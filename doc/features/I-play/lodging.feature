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

  Scenario: Downtime that means something: a night at an inn costs coin, feeds the company and mends it
    Spec: test/expedition.test.ts
    In: food and rest
    Test: an inn sells a night: coin goes to the innkeeper, the company eats, sleeps eight hours and recovers
    Sources: the owner, 29 Nov (doc/design/direction-2026-11-29-negative-space.md), Experience › Quiet Ground vs.
      Active Pressure: "Downtime that actually means something"
    Note: crosses I routine

  @OR-3167 @P3 @direction
  Scenario: Downtime with small choices and risks of its own: gear tended, stock taken, weather waited out
    Wanted: Downtime that actually means something: resting, tending gear, taking stock or waiting out bad weather as
      a breath between pressures, with small choices and risks of its own
    Status: open (29 Nov)
    How: a rest offers what to do with it (mend, study, talk, keep watch) and what may come meanwhile, by the place
      and the weather
    Sources: the owner, 29 Nov (doc/design/direction-2026-11-29-negative-space.md), Experience › Quiet Ground vs.
      Active Pressure: "Downtime that actually means something"
    Note: the inn's night is met; downtime's choices are this row
    When: M22-beta, feature map

  @OR-7713 @P1 @direction
  Scenario: The found-family loop: a home, a companion, an adventure, a return
    Wanted: "I want to find some friends, have somewhere to live, go on an exciting adventure with them, come home, and
      want to do it again." A home of the protagonist's own (belonging and real control, not a hostel) where companions
      gather and discoveries accumulate; the eight steps (a home found, a compelling companion, a clear adventure, its
      place found and entered, a fight, something significant found, home again with a meaningful consequence,
      anticipation for the next) played as real engine play | the owner, an earlier directive resurfaced 6 December
      (doc/design/teleplays/, the found family)
    Status: open (7 Dec, register-1207)
    How: after the contested opening releases into it; one home in the reference game first
    When: M22-beta, Game
