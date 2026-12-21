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
    Status: open (29 Nov)
    Sources: the owner (as cited); re-heard by the asks audit of 29 Nov from the bankrupt batch, where it was MT-27
      (doc/architecture/register-archive.md)
    When: re-heard, 29 Nov

  @OR-7740 @P3 @direction
  Scenario: A play server and character accounts, after beta
    Wanted: A play server once performance and memory are under control (it would trim the start and permit character
      accounts); productization (free to play, gems for cosmetics) hypothetical, wanting a services layer | the owner, 4
      December: held for M25 or later
      Archaeology (21 Dec, P16): before accounts and services, a local play server as an experimental instrument: an
      external agent given a bounded authoritative interface to creation, campaign loading, observation and action, so
      that it can play, narrate or oppose another player without inventing world state | the owner's archaeology, 21
      December (asks/2026-12-21-archaeology.md, P16).
    Status: open (7 Dec, register-1207)
    How: held
    When: M25
