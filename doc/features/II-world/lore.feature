# II. World › Lore and history.
# A capability of the feature map (doc/architecture/feature-map.json): its words, then its proof. A met
# scenario names the spec that proves it (Spec, In, Test); a wanted one says what we add and how
# (doc/architecture/registers.md). Run: bun scripts/features.ts run <this file's name>.
Feature: Lore, history and the codex

  Scenario: The encyclopedia tells of the old makers and the gods
    Spec: test/encyclopedia.test.ts
    In: the Encyclopedia of Imbar
    Test: tells of the old makers, those after them, and the gods

  Scenario: a proper noun met in play is found in the in-game reference with what the company knows of it
    Wanted: a proper noun met in play is found in the in-game reference with what the company knows of it
    Toward: test/features/prose/voice-and-lore.pin.test.ts (Prose › Codex of world lore: it.todo)

  @OR-354 @P2 @requirement
  Scenario: Lore, history and the codex
    Wanted: Lore, history and the codex: the capability as its pins hold it (a proper noun met in play is found in the
      in-game reference with what the company knows of it) | the feature map, 24 Nov (doc/architecture/feature-map.md:
      a capability pinned that no request asked for)
    Status: open (24 Nov)
    How: 0 of 1 pins met; open: a proper noun met in play is found in the in-game reference with what the company
      knows of it
    When: M22-beta, feature map

  @OR-4019 @P3 @direction
  Scenario: Whether the Account bible is withdrawn as a corpus-wide authoring mand
    Wanted: Whether the Account bible is withdrawn as a corpus-wide authoring mandate and kept as one period's and one
      region's tradition (the report's first immediate action)
    Status: open (29 Nov)
    Sources: the owner (as cited); re-heard by the asks audit of 29 Nov from the bankrupt batch, where it was WB-07
      (doc/architecture/register-archive.md)
    When: re-heard, 29 Nov
