# VI. Platform › Saves and start-up.
# A capability of the feature map (doc/architecture/feature-map.json): its words, then its proof. A met
# scenario names the spec that proves it (Spec, In, Test); a wanted one says what we add and how
# (doc/architecture/registers.md). Run: bun scripts/features.ts run <this file's name>.
Feature: Saving and loading

  Scenario: keeps where the company stands, the hour and what it has done, across a save
    Spec: test/features/interface/persistence.pin.test.ts
    In: Interface › Save and load
    Test: keeps where the company stands, the hour and what it has done, across a save

  @OR-525 @P1 @requirement
  Scenario: Saved anywhere in the reference loop and opened again, the life never put down; its record replays to the same digests
    Spec: test/save-restore-loop.test.ts
    In: the reference loop saved and opened again
    Test: is, from every save, the life never put down; and its record replays to the same digests
    Sources: BRIEF §5C, "save/restore consistency and deterministic replay"; the critical path's sixth gate (save,
      restore and replay across the prepared start and the first expedition)

  Scenario: Restoration, carried as a beta commitment at alpha's close (trust-contracts.md
    Wanted: Restoration, carried as a beta commitment at alpha's close (trust-contracts.md: "to do") and never filed:
      a saved world resumed whole (knowledge, perception, the journey under way, the undertaking, the frame and the
      next question equal to before the save), held across representative walks, page and terminal |
      mission-22/closeout.md; trust-contracts.md; the lead's retro, 25 Nov
    Status: open (25 Nov)
    When: M22-beta, trust

  @PR-02 @P2 @requirement
  Scenario: R6: durable command aliases and step-scoped digests for kept transcripts
    Wanted: R6: durable command aliases and step-scoped digests for kept transcripts
    Status: open (26 Nov)
    How: whole-world and creature digests move with catalog changes even when play comes to the same place, watch and
      words; `scripts/trace-repin.ts` verifies the kept outcome before accepting new digests. Remains: durable
      command aliases and digests narrowed to what a step reads, without hiding meaningful changes
    Sources: R6, H §2.10, UNT-217
    When: M21, lead

  Scenario: Resuming into a world that kept its history: the day goes on from what was told in a game kept and opened again
    Spec: test/small/mornings-told.test.ts
    In: the day's turn, told
    Test: goes on from what was told in a game kept and opened again, as the same game does
    Sources: the owner, 29 Nov (doc/design/direction-2026-11-29-negative-space.md (archived: docs-prune-2026-12-28)),
      Platform › Saves, Start-Up, and
      World Continuity: "Resuming into a world that kept moving or kept its history"
    Note: crosses III world-goes-on

  @OR-4005 @P3 @direction
  Scenario: Saves carry the compiled module rather than chiefly state
    Wanted: Saves carry the compiled module rather than chiefly state (Finding F: a 2.8 MB checkpoint, 1.6 MB of it the
      compiled module); wanted: durable save schemas, content digests and references to immutable content, with
      migrations and cache-empty restore tests (Stage 5)
    Status: open (29 Nov); the play service's rooms refer to their country by its digest (26 Dec, OR-7740), and a save
      file taken elsewhere is still whole
    Sources: the owner (as cited); re-heard by the asks audit of 29 Nov from the bankrupt batch, where it was MT-27
      (doc/architecture/record.md)
    When: re-heard, 29 Nov

  Scenario: An invited advisor and the host can find the same decision after reconnecting
    Spec: test/the-long-man-company.test.ts
    In: remote play transport
    Test: shares one campaign with an invited advisor across transports and a restart

  Scenario: A DM can draw a relief situation and resolve a promise to the workers
    Spec: test/the-long-man-company.test.ts
    In: authenticated DM tools
    Test: draws two different situations, binds terms before a roll, and leaves the original deals playable

  Scenario: Two invited players and a DM see one record of a ruling and a fight
    Spec: test/the-long-man-company.test.ts
    In: an evening at the table
    Test: keeps the same adjudication and combat for the DM and two invited players

  Scenario: Two rooms opened from one prepared town are two lives, through a restart
    Spec: test/two-rooms.test.ts
    In: two rooms opened from one prepared town
    Test: keep their own price, stock and receipts, and their places by the same ids, through a restart

  Scenario: A second room into a generated country has nothing of it made again
    Spec: test/two-rooms-country.test.ts
    In: two rooms opened in one generated country
    Test: have it drawn and its stories placed once, and are two lives

  Scenario: A room's file is its own life, and the country it was opened in is kept once beside it
    Spec: test/room-files.test.ts
    In: the files of a play service's rooms
    Test: are one country, written once, and a life each, which is all a command writes

  Scenario: A room opens with the very country it names, or says why it does not
    Spec: test/room-files.test.ts
    In: the files of a play service's rooms
    Test: open with the very country they name or not at all, and none is made in its place

  Scenario: A play service killed as it writes has kept every command it answered
    Spec: test/room-files.test.ts
    In: a play service stopped as it writes
    Test: killed at any moment, has kept every hour it answered and at most the one it was at

  @OR-7740 @P1 @requirement
  Scenario: Two people share one authoritative private campaign remotely
    Wanted: One authenticated play-service boundary used by local JSONL, HTTP and MCP; durable explicit session ids,
      expected revisions and idempotent mutations; player and DM inspection kept apart; canonical receipts and
      teleplays readable without shell or filesystem authority; one Fly Machine and volume, with no external database
      Archaeology (21 Dec, P16): before accounts and services, a local play server as an experimental instrument: an
      external agent given a bounded authoritative interface to creation, campaign loading, observation and action, so
      that it can play, narrate or oppose another player without inventing world state | the owner's archaeology, 21
      December (asks/2026-12-16-archaeology.md, P16).
    Status: open (25 Dec, the owner's agentic-DM commission supersedes the 4 Dec M25 hold)
    How: first slice in src/cli/service; test/play-service and test/play-service-mcp. The rooms of one service share the
      countries they are opened in (CountryCache, test/two-rooms-country), and each country is kept once beside them, by
      the digest of what it is, a room's file its own life alone (RoomCountries, KeptApart; test/room-files,
      test/room-country-lives): on s0 2.6 MB a room beside one country of 18.8, where each room was 21.4, and a later
      command 0.15 s where it was 0.8 (26 Dec, `bun scripts/performance/rooms.ts`). Next: a country beyond a march, drawn
      in play, is its room's own, 8 MB written by every command after it; and half of a new room's file is the facts
      projected as a company comes in, the same for every life there. And a restart: restoring a room is 1.0 to 1.1 s of
      the 2.1 to 2.6 it takes to be answered (`rooms.ts --openings`), over a third of it every creature's facts worked out
      again to check the ones the same build wrote, which a room known to be as it was written need not be asked (its
      country is known by its digest already; its own file is not)
    Sources: doc/architecture/play-service.md; the owner, 25 Dec

  @OR-11597 @P3 @direction
  Scenario: KyrHub, a portable static player and invited hosted rooms
    Wanted: immutable shareable and remixable Kyr releases with provenance; a sandboxed static `kyr-player` which can
      load a pinned bundle; invited rooms where people, human DMs and participant-scoped agents share one authoritative
      campaign; guests may join without making billing, inference custody or a universal game currency prerequisites
    Status: open (25 Dec, product direction; not part of the private-play acceptance)
    How: preserve content/build identity, portable checkpoints, principal/participant/actor/author separation and one
      play-service boundary now; prove an invited room and static bundle before accounts, billing or marketplace work
    Sources: doc/architecture/kyrhub-product-direction.md; the owner, 25 Dec
