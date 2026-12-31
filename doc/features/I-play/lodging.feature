# I. Play › The company.
# A capability of the feature map (doc/architecture/feature-map.json): its words, then its proof. A met
# scenario names the spec that proves it (Spec, In, Test); a wanted one says what we add and how
# (doc/architecture/registers.md). Run: bun scripts/features.ts run <this file's name>.
Feature: Lodging and rest

  Scenario: A weary company is led to a bed before the aim's way on (OR-7537)
    Spec: test/small/gold-waits-weary.test.ts
    In: an aim weariness does not bar
    Test: leads to a bed, weary, before the way out, and says to rest first

  Scenario: A company with a level earned is led to a bed before it sets out
    Spec: test/small/gold-rests-grown.test.ts
    In: a level earned and not yet taken
    Test: leads to a bed before the company sets out, says why, and once it is taken the way on leads
    Sources: OR-11141 (24 December: kite's warrior, the second level earned by move 33, went by the inn twice and was told
      at Joygate that she wanted more seasoning, till the page led nowhere)

  @OR-13408 @P1 @defect
  Scenario: One the dead have drained of a level is led to no bed for it
    Wanted: A level that the dead have taken is no level a night's sleep would give. S0's warrior, his friend Hankin
      drained in the barrow, was told that he was ready for level 2, and slept some thirty nights for it, all of them whole.
    Spec: test/small/gold-rests-grown.test.ts
    In: a level earned and not yet taken
    Test: is none of a level that he holds, and the dead have taken from him
    Status: closed (28 Dec, barred-waits): what one is ready for is reckoned from the level held, not the one left them
    When: M22-beta, World

  Scenario: Before what is beyond it, a company with a level earned is told it wants a night under a roof
    Spec: test/small/gold-rests-grown.test.ts
    In: a level earned and not yet taken
    Test: is what the company is told it wants before what is beyond it, in place of more seasoning
    Sources: OR-11141; OR-11106 (24 December: kite's thief, told in the barrow that a night under a roof came first, was led
      down the stair, back and round the chamber till Olive fell. From that page on the gold goes home to the bed)

  Scenario: The gold goes home to a bed only once no step of the aim is left in the room
    Spec: test/small/gold-rests-grown.test.ts
    In: a level earned and not yet taken
    Test: leaves a step of the aim in the room first, and is led home once it is done
    Sources: OR-11106

  Scenario: The gold never goes home to a bed among a band that could end the company
    Spec: test/small/gold-rests-grown.test.ts
    In: a level earned and not yet taken
    Test: is never led home in among a band that could end the company
    Sources: OR-11106

  Scenario: The gold goes to no night the company has no coin for
    Spec: test/small/gold-rests-grown.test.ts
    In: a level earned and not yet taken
    Test: is not led to a night it has no coin for
    Sources: OR-11106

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

  Scenario: A host's bed tends whoever lies senseless, by the wayside or in a town (OR-8846, DR-366)
    Spec: test/small/care-here.test.ts
    In: the care to be had here
    Test: is a host's bed as well as a dressing, by the wayside or in a town, and whoever is down comes round in it (OR-8846, DR-366)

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
    Sources: the owner, 29 Nov (doc/design/direction-2026-11-29-negative-space.md (archived: docs-prune-2026-12-28)),
      Experience › Quiet Ground vs.
      Active Pressure: "Downtime that actually means something"
    Note: crosses I routine

  @OR-3167 @P3 @direction
  Scenario: Downtime with small choices and risks of its own: gear tended, stock taken, weather waited out
    Wanted: Downtime that actually means something: resting, tending gear, taking stock or waiting out bad weather as
      a breath between pressures, with small choices and risks of its own
    Status: open (29 Nov)
    How: a rest offers what to do with it (mend, study, talk, keep watch) and what may come meanwhile, by the place
      and the weather
    Sources: the owner, 29 Nov (doc/design/direction-2026-11-29-negative-space.md (archived: docs-prune-2026-12-28)),
      Experience › Quiet Ground vs.
      Active Pressure: "Downtime that actually means something"
    Note: the inn's night is met; downtime's choices are this row
    When: M22-beta, feature map

  @OR-7713
  Scenario: is bought outright: a home that keeps a find on its shelf and a friend waiting, and counts the return
    Spec: test/features/world/the-loft-kept.pin.test.ts
    In: World › The loft kept
    Test: is bought outright: a home that keeps a find on its shelf and a friend waiting, and counts the return
    Sources: OR-7713 (closed 7 Dec on this spec), the owner's found family
      (doc/architecture/mission-22/beta/asks/2026-12-06-found-family-home.md (archived: docs-decisions-2026-12-28))

  @OR-7792 @P1 @requirement
  Scenario: comes home with Wenna to the loft, by what the trip met, and looks to the level below
    Spec: test/features/world/the-contested-opening.pin.test.ts
    In: the contested opening, the oubliette under the mill
    Test: comes home with Wenna to the loft, by what the trip met, and looks to the level below
    Sources: OR-7792 (met on this spec, home2-1209: the return said by what the world recorded of the trip, a band
      put down and a find taken up, each kept and counted; the loft points at a level of the deep not yet walked; the
      teleplay doc/design/teleplays/radio/home-loop.*), the owner's found family

  @OR-7860 @P1 @direction
  Scenario: The home loop led by gold alone, and one cold round
    Wanted: OR-7713's remainder, its walk met by named steps (the scenario above); what is left: a gold-follower plays
      it whole from the oubliette's release (the loft's purchase and the descent each gold where they are the next
      thing), and one cold round of the loop asks whether a player wants a second trip
    Status: open (9 Dec; split from OR-7792 by the lead, whose walk by named steps is met in the scenario above:
      test/features/world/the-contested-opening.pin.test.ts, "comes home with Wenna to the loft")
    How: GoldFollower from the release, as the contested opening's led walk; the home's buy made an aim once the
      company has been below and holds its price
    When: M22-beta, Game

  Scenario: is told alike at every width: the hasp that takes the company's own lock at 390 as at 1280
    Spec: test/features/world/the-loft-kept.pin.test.ts
    In: World › The loft kept
    Test: is told alike at every width: the hasp that takes the company's own lock at 390 as at 1280

  Scenario: tells an act alike at every width: the third sentence at 390 as at 1280
    Spec: test/features/world/the-loft-kept.pin.test.ts
    In: World › The loft kept
    Test: tells an act alike at every width: the third sentence at 390 as at 1280

  Scenario: is come down from when the week runs out upstairs, and its bed is no step of an aim for the town
    Spec: test/features/world/the-loft-kept.pin.test.ts
    In: World › The loft kept
    Test: is come down from when the week runs out upstairs, and its bed is no step of an aim for the town

  @OR-12767 @P3 @defect
  Scenario: A meal that comes sooner says why, beside its hour
    Wanted: The next meal moved from 8:00 p.m. to 1:10 p.m. as Edwy joined on the stair, and nothing said why. It was not
      Edwy: a company that goes below eats within the hour (OR-5442), and the hour alone was shown |
      careful-reader-v3-13, P114, 27 December
    Spec: test/small/hungry-below.test.ts
    In: below, out of the day
    Test: says beside the hour of the meal that it is hungry work, till that meal is eaten
    Status: closed (27 Dec, cold13-1227): going below is one relation of the rules now (hungryWork, needs.kyr), written by
      the deep sites, and the food's line reads "hungry work below, next at 1:10 p.m." until that meal is eaten
    When: M22-beta, Game

  @OR-13924 @P1 @requirement
  Scenario: A night's rest is weighed before it is led to, by the same rule that sleeps it
    Wanted: Whether the bed can be come to, is let on arrival and can be paid for; when the company will wake; whether
      the sleep will mend or teach anything; and what would be slept through. One reading, never playing the night to
      find out, used by the lead, the way to the bed, the service and the words. The page now reckons a night at eight
      hours (AimWaits.night), and the bed sleeps from six to eighteen (untilMorning) | the owner, 30 December
      (asks/2026-12-30-defects-by-cause.md, DR-639)
    How: the first reading of what an act will come to, and no general planner. Acceptance: with an aim that waits for
      ten at night, no bed is led to from eight in the morning until it is past; then OR-11755, OR-12095, OR-11713,
      OR-11545 and OR-11329 are each played again against it, and closed only by their own acceptance
    Spec: test/small/needs-answered.test.ts
    In: a need, answered on the page
    Test: is not the bed for a weary one whose aim waits for an hour that same day, sooner than it would wake
    Status: closed (30 Dec, circuit-1230): one reading (NightAhead) of when the company would wake, the walk there and the
      rule's own hours counted, and of what the aim followed waits for that would come or be lost before then. A bed that
      would sleep past it is led to from nowhere: not by the lead, the way to it, its keeper's talk or a rest in the open;
      but for one of them under half their hit points, and then with what it costs said. Whether it is let and can be paid
      for stays CompanyLodging's, which asks now whether its keeper is able; and no sleep slept through mends
      nothing (OR-11329), so that is not asked. Read of the acceptance: no bed is led to that
      would sleep past ten. One taken from eight until one is over by nine that evening, and is led to still
    When: M22-beta, Game
