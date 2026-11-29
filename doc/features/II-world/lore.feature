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

  Scenario: The encyclopedia's top level is the library's nine groups, by the owner's emblems
    Spec: test/encyclopedia.test.ts
    In: the Encyclopedia of Imbar
    Test: has its chapters, each with entries

  Scenario: Every name an entry says of another is a link to it, an act's in italic
    Spec: test/encyclopedia.test.ts
    In: the Encyclopedia of Imbar
    Test: links the names an entry says of others, an act's in italic
