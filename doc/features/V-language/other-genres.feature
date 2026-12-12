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
