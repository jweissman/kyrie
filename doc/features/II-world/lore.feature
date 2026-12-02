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

  @OR-7170 @P2 @requirement
  Scenario: The owner's emblem sheets cut into one emblem per category
    Wanted: The owner's emblem sheets cut into one emblem per category: the nine sheets at assets/emblems/ (3×3, reading
      order), each cell cut as ink on a transparent ground and tied to its category's id in one registry; the wonders'
      nine cut as plates, not emblems | the owner, 29 November (doc/design/direction-2026-11-29-emblems.md)
    Status: open (2 Dec)
    How: a cutting script beside the library's, the registry (data/paintings/emblems.json) taking a drawn emblem per
      category; a spec that every cell is cut and mapped and no emblem stands for a single thing
    When: the encyclopedia's emblems, filed 2 Dec

  @OR-7171 @P2 @requirement
  Scenario: The encyclopedia organised by the emblems
    Wanted: The encyclopedia organised by the emblems: each section and entry headed by its category's emblem, the
      groups' emblems on its contents and on the entry page's four cards, an entry's kind line its emblem and name |
      the owner, 29 November: "Add them as category headers/markers to encyclopedia"
    Status: open (2 Dec)
    How: the engine names each entry's category; the page draws the registry's emblem inline at text size in the
      parchment ink; contact sheets at 1280 and 390
    When: the encyclopedia's emblems, filed 2 Dec

  @OR-7172 @P2 @requirement
  Scenario: An emblem drawn wherever its category is named
    Wanted: An emblem drawn wherever its category is named: the pack, a store's wares, a thing's own page, a title line
      ("[animal] Dragon"), the Spectrum in its own cells and the typewriter as a word | the owner, 29 November: "Use
      them as a more general pattern and category language to simplify interfaces"
    Status: open (2 Dec)
    How: one registry every client draws; near-monochrome, never an Atlas colour (test/small/colour-grammar holds)
    When: after OR-7171

  @OR-7173 @P2 @requirement
  Scenario: Legendary items in every category, each with its emblem
    Wanted: Legendary items in every category, each with its emblem: several per category, at least one each, of the
      18 item kinds, the 9 weapons and the mundane kinds where a legend fits | the owner, 29 November
    Status: open (2 Dec)
    How: catalog entries with their own powers, each met in play by a proof slice, rolled on Deem's treasure tables
      (rare, deep or by story), never placed by hand
    When: the encyclopedia's emblems, filed 2 Dec

  @OR-7174 @P2 @requirement
  Scenario: Each world holds one of the nine singular wonders, never two alike
    Wanted: Each world holds one of the nine singular wonders, never two alike: bone armour, the dark crystal, the oil
      lamp, the dragon-helm, black armour, the light crystal, the wizarding ring, the jeweled torc, the inner-light
      crystal; its history told and its illustration its plate | the owner, 29 November
    Status: open (2 Dec)
    How: placed by the world's generation keyed by stable identity; a spec over twenty worlds
    When: the encyclopedia's emblems, filed 2 Dec

  @OR-7175 @P3 @direction
  Scenario: Whether the owner's drawn emblems replace the line glyphs or stand beside them
    Wanted: Whether the owner's drawn emblems replace the line glyphs (data/paintings/emblems.json) or stand beside
      them, the glyphs kept only where a mark must be tiny | the lead, 2 December
    Status: open (2 Dec)
    How: decided on contact sheets once OR-7170 cuts the sheets
    When: the encyclopedia's emblems, filed 2 Dec

  @OR-7202 @P1 @requirement
  Scenario: The encyclopedia note stays with the object of attention until attention moves
    Wanted: The encyclopedia note stays with the object of attention until attention moves: soft committing to
      something may show its note, which stays until the player directs attention elsewhere; it never flickers with
      the pointer, an animation or a recomposition, and retains the last meaningful object of attention | the owner, 2
      December (doc/design/direction-2026-12-02-grammar.md)
    Status: open (2 Dec)
    How: the note keyed to the engine's attended object, not to hover; a browser spec through pointer-leave,
      animation end and recomposition
    When: the grammar of the interface, filed 2 Dec
