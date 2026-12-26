# V. Language › Generation and coherent worlds.
# A capability of the feature map (doc/architecture/feature-map.json): its words, then its proof. A met
# scenario names the spec that proves it (Spec, In, Test); a wanted one says what we add and how
# (doc/architecture/registers.md). Run: bun scripts/features.ts run <this file's name>.
Feature: A world of ships, engines, instruments and crews without Westernesse's fantasy

  Scenario: The Tethys expedition, a world without Imbar
    Spec: test/small/boundary-tethys.test.ts
    In: the Tethys expedition
    Test: is a world without Imbar: no plane, no city of the canon, its system in no plane

  Scenario: The shipped Tethys through the public lifecycle, with no canon, no night and its own currency
    Spec: test/boundary-coexist.test.ts
    In: Tethys through the public lifecycle
    Test: is begun, played, kept and taken up again as the same game, with no canon installed
    Status: closed (21 Dec, exit-1221, OR-9220): the door's Tethys (data/campaigns/tethys.campaign.json) begun by the
      engine host as the page begins it, a way pressed by its words, its receipts kept, its checkpoint taken up again
      in another host as the same game and played on; no canon installed, no night to wait for on a sealed station,
      its purse in credits (BRIEF.md §11.6)

  @OR-8616 @P1 @requirement
  Scenario: Tethys begins in medias res, an episode of raygun gothic
    Wanted: The episode opens aboard the company's own ship in flight, an idle talk broken by an alert on the radio,
      its emergency rolled on a table (pirates taking a vessel in the Pleiades), and the company answering it: a
      Buck Rogers serial whose teleplay says so plainly, its speech noir and morose, its places exuberant; its
      portraits and paintings mended to match. Acceptance: a seeded headless walk from the door's Tethys reaches the
      alert in its first three screens, two seeds rolling two emergencies | the owner, 15 December
      (asks/2026-12-15-standings-tethys-economy.md (archived: docs-decisions-2026-12-28))
    Status: open (15 Dec)
    When: M22-beta, World

  @OR-8621 @P1 @direction
  Scenario: Tethys plays as Westernesse does, in the high mathematical age
    Wanted: Its own standing ladder (drone; leave-behinder, an exile from old Earth; machine-minder, the Imperium's
      lowest nobility; first mate, near the captaincy of a fleet vessel; planetary governor, near the line of
      succession), each with its holdings as Westernesse's are; arms, a ship, jobs and crew found by play; the galaxy
      flown; and the same story's shape (an overextended empire's succession, a dark enemy rising). Acceptance: a seeded
      headless walk from the door earns, takes a job and leaves the first station within the first expedition | the owner, 15 December (asks/2026-12-15-tethys-company-rail.md (archived: docs-decisions-2026-12-28))

  @OR-8642
  Scenario: Tethys painted from the moon terrain, high science fiction from its first frame
    Spec: test/small/tethys-paintings.test.ts
    In: Tethys's places
    Test: are each painted from the moon terrain
    Status: closed (15 Dec, heap-1215, OR-8642): every place the episode declares bound in data/paintings/scenery.json's
      places to a painting of the moon terrain (the docking ring the harbor's arched hall and rocket, the station the
      domed city, the surface the regolith, the outpost the rusted gate with its lander), looked at in the painted page
      and the Spectrum at 1280 and 390 | the owner, 15 December (asks/2026-12-15-tethys-paintings-readiness.md (archived: docs-decisions-2026-12-28))

  @OR-8643 @P3 @direction
  Scenario: The moon terrain reachable in Westernesse
    Wanted: A region of the moon terrain somewhere Westernesse can reach (a plane, a legend's place), painted by the moon
      views now in data/paintings/scenery.json (moon, settlement:moon, wild:moon) | the owner, 15 December (asks/2026-12-15-tethys-paintings-readiness.md (archived: docs-decisions-2026-12-28))
    Status: open (15 Dec)
    When: M22-beta, World

  @OR-8644 @P2 @requirement
  Scenario: The owner's nine new moon paintings checked in and bound
    Wanted: academy, campfire, deepworks, pool, promenade, quarters, ruins, salon and temple (assets/bg/terrain/moon,
      untracked in the owner's checkout) checked in byte for byte from a worktree, registered and seen, and bound where
      they fit better than today's: the concourse to the promenade, the Gilded Comet to the salon, the lab to the
      deepworks | the owner, 15 December (asks/2026-12-15-tethys-paintings-readiness.md (archived: docs-decisions-2026-12-28))
    Status: open (15 Dec)
    When: M22-beta, World

  @OR-11669
  Scenario: A timed favour written in Tethys, and what it cost to write
    Spec: test/boundary-coexist.test.ts
    In: the favour asked aboard Halcyon Station, held to from the page
    Test: is led every press to its real end, by the broker or by the desk Okafor gives, whether Dova was met before or after
    Status: closed (26 Dec, tethys-favour-1226): Sully asks it for Dova Osei, who asks nobody; it may be refused, and he
      remembers; it runs out at a stated hour; it is done by a check or with no roll, and she is then somewhere else, with
      a way to wake the outpost's core. Each way it can go is a spec of the adventure's (specs/favour.kyr), and the
      walk that holds one undertaking (OR-11282) is led at every press. No native file is changed. Its forms, times,
      papercuts and the one look into the engine are kept in
      doc/architecture/mission-22/beta/authoring/2026-12-26-tethys-favour.md | a review the owner passed on, 25 December
      (asks/2026-12-25-twenty-problems.md; DR-433, 12)

  Scenario: The favour aboard Halcyon Station runs out, and is not called met
    Spec: test/boundary-coexist.test.ts
    In: the favour asked aboard Halcyon Station, held to from the page
    Test: is past doing, and never met, once the hour it is wanted by has come
