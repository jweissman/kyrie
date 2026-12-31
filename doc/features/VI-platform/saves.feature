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

  Scenario: A room changed on the disk is checked, and refused where its people are not what its world says
    Spec: test/room-settled.test.ts
    In: a room taken up again by the build that wrote it
    Test: is checked, and refused, where it is not as it was written

  Scenario: A room another build wrote is checked, whatever it says of itself
    Spec: test/room-settled.test.ts
    In: a room taken up again by the build that wrote it
    Test: is checked where another build wrote it, whatever that one said of it

  Scenario: A play service killed as it writes has kept every command it answered
    Spec: test/room-files.test.ts
    In: a play service stopped as it writes
    Test: killed at any moment, has kept every hour it answered and at most the one it was at

  Scenario: A narrator's note taken in a fight leaves the room as it last stood whole
    Spec: test/room-note.test.ts
    In: a narrator's note
    Test: taken in a fight met on the way leaves the room as it last stood whole

  @OR-12121 @P1 @requirement
  Scenario: What a room has had installed in it is written once, and by no command after
    Spec: test/room-installs.test.ts
    In: what is installed in a room of the play service after it is opened
    Test: is written once, for that room alone, and each room goes on from the files as if never put down
    Wanted: What a room has had installed since it was opened is kept beside the country, by its digest, and the room's
      file names it: written before the room that names it and never written over, a new installation making a new one and
      moving that room's reference alone. A country drawn beyond a march had been its room's own, 8 MB written again by
      every command after it (OR-7740) | the lead, from a review the owner passed on, 26 December, whose first ask is the
      save boundary
    Status: closed (26 Dec, installed-1226): `installed/<room>.<digest>.json` is the room's country as it has grown,
      its module, its definition and its facts told apart from the country it was opened in (RoomInstalls, RoomGround). A
      room writes one when what is installed in it changes, its opening among them, and a command after it writes the facts
      that have changed since. On s0, a life at the start and one an hour after a march that drew the country beyond,
      each an hour waited, medians of 25 in five processes a side, the sides in turn (`bun
      scripts/performance/room-writes.ts`): written by a command 2.66 MB -> 0.92 at the start, 10.94 -> 1.08 after the
      march; the room put into words 57 ms -> 25, and 156 -> 41; the command answered in 216 ms -> 155, and 407 -> 184.
      The command that marches writes 10.9 MB as it did. A process begun again answers in 1.97 s and 1.86 at the start,
      1.94 and 2.02 after the march (five a side), its room read in 0.27 and 0.36 s of that: the digest is asked now
    How: one no room names any more goes once its own room has moved on and is on the disk, with whatever a stop left for
      that room; it is one room's by name, so that no other room is asked. test/room-installs holds that, a stop at either
      file, a purchase answered once across a restart, and rooms of versions 1 and 2 still read; test/room-country-lives
      two lives in one country with the same acts offered as if never put down; test/the-long-man-company a narrator's
      ruling (DR-472), written once as anything else installed is
    When: M22-beta, Instruments

  Scenario: A room stopped as something is installed in it stands as it did, what was bought there bought once
    Spec: test/room-installs.test.ts
    In: what is installed in a room of the play service after it is opened
    Test: and stopped before the room names it, leaves the room as it last stood, a purchase there made once

  Scenario: One life crosses into the next country and another stays, and each is taken up in its own
    Spec: test/two-rooms-country.test.ts
    In: two rooms opened in one generated country
    Test: are each in its own country once one has crossed into the next, and no command writes either again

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
      command 0.15 s where it was 0.8 (26 Dec, `bun scripts/performance/rooms.ts`). What is installed in a room after, a
      country beyond a march among it, is written once too (OR-12121). A process begun again takes a room's facts as the
      same build wrote them (OR-12120); of what is left the strings are the most (OR-12123), and the first page is the most
      of the answer (OR-12124)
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

  @OR-12673 @P2 @defect
  Scenario: A kept life is played again past a journey that passed what the world held back
    Wanted: The second life of a blind run, played again from its record, parted from the game at its eighth step: a
      journey takes up nothing on its way, and is kept as its legs, and each leg played again had taken up a circus that
      the journey had passed | the lead, 28 December, replaying impatient-presser-v3-9
    Spec: test/drawn-replay.test.ts
    In: a game in a generated world
    Test: is replayed past a journey that passed what the world held back, taking up only what the record says
    Status: closed (28 Dec, join-1229): a record that has each taking up as a step of its own is played again with those
      and no others, past a journey as past any act; no kept life was lost by it, since a game goes on from its
      checkpoint. The blind run's second life, of 56 steps, is played again whole
    When: M22-beta, Instruments

  @OR-12674 @P2 @defect
  Scenario: Each life after the first in a world has dice of its own
    Wanted: Whoever fell and began again in the same world as the same person missed the same beast with the same blows,
      ten of ten at "3 in 5" over two lives: a world's draws are keyed by its seed, and a new life in it had them again
      | impatient-presser-v3-9, 28 December
    Spec: test/drawn-replay.test.ts
    In: a game in a generated world
    Test: has dice of its own in each life after the first, and is replayed with them
    Status: closed (28 Dec, join-1229): the first life a page begins in a world has the world's own dice, each after it
      has others, and so has every life in a world the site made ahead, where many begin (LifeLuck). The world and its
      people are the same, and the life's record keeps its dice, so that it is replayed with them. The odds shown were
      true: 10 or better needed, and the dice gave 8, 7, 8, 9, 1 and 1 in the second life
    When: M22-beta, Game

  @OR-13909 @P0 @defect
  Scenario: Whoever closes the page a second after a press finds their life where they left it
    Wanted: With a press going before the rest of what a world holds back (OR-13896), a new life was kept only once all the
      rest had been taken up again and its world written out, 5 s after the frame for 1.3: a page loaded again four
      seconds after a step had no Continue. One loaded again after one second had none before that either, its world still
      being written out | the lead, 31 December, from test/kept-browser
    Spec: test/placements-a1.test.ts
    In: a press made while the world still holds some back
    Test: is kept with its frame, and the same life goes on from it
    Status: closed (31 Dec, first-press-1230): what was done since the game was last kept goes to the page with the frame, a
      few kilobytes (LifeNotes), and is done again from there, each step held to its digest, before the game is kept
      whole. A reload at once, one second and four seconds after the step opens where it was left on a1, s0 and kite
      (test/kept-browser holds the last two on a1). One that comes out otherwise is let go and the game opens as it was kept;
      one of another edition's likewise, so that a life not yet kept whole does not outlast a new edition
    When: M22-beta, Instruments
