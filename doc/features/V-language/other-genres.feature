# V. Language › Generation and coherent worlds.
# A capability of the feature map (doc/architecture/feature-map.json): its words, then its proof. A met
# scenario names the spec that proves it (Spec, In, Test); a wanted one says what we add and how
# (doc/architecture/registers.md). Run: bun scripts/features.ts run <this file's name>.
Feature: A world of ships, engines, instruments and crews without Westernesse's fantasy

  Scenario: The Tethys expedition, a world without Imbar
    Spec: test/small/boundary-tethys.test.ts
    In: the Tethys expedition
    Test: is a world without Imbar: no plane, no city of the canon, its system in no plane

  @OR-8616 @P1 @requirement
  Scenario: Tethys begins in medias res, an episode of raygun gothic
    Wanted: The episode opens aboard the company's own ship in flight, an idle talk broken by an alert on the radio,
      its emergency rolled on a table (pirates taking a vessel in the Pleiades), and the company answering it: a
      Buck Rogers serial whose teleplay says so plainly, its speech noir and morose, its places exuberant; its
      portraits and paintings mended to match. Acceptance: a seeded headless walk from the door's Tethys reaches the
      alert in its first three screens, two seeds rolling two emergencies | the owner, 15 December
      (asks/2026-12-15-standings-tethys-economy.md)
    Status: open (15 Dec)
    When: M22-beta, World

  @OR-8621 @P1 @direction
  Scenario: Tethys plays as Westernesse does, in the high mathematical age
    Wanted: Its own standing ladder (drone; leave-behinder, an exile from old Earth; machine-minder, the Imperium's
      lowest nobility; first mate, near the captaincy of a fleet vessel; planetary governor, near the line of
      succession), each with its holdings as Westernesse's are; arms, a ship, jobs and crew found by play; the galaxy
      flown; and the same story's shape (an overextended empire's succession, a dark enemy rising). Acceptance: a seeded
      headless walk from the door earns, takes a job and leaves the first station within the first expedition | the owner, 15 December (asks/2026-12-15-tethys-company-rail.md)
    Status: open (15 Dec)
    When: M22-beta, World
