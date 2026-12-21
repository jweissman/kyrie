# III. Simulation › Perception, evidence and knowledge.
# A capability of the feature map (doc/architecture/feature-map.json): its words, then its proof. A met
# scenario names the spec that proves it (Spec, In, Test); a wanted one says what we add and how
# (doc/architecture/registers.md). Run: bun scripts/features.ts run <this file's name>.
Feature: A page that shows only what the character may know, uncertainty included

  @OR-6304 @P2 @requirement
  Scenario: says each skill with its check, as the engine's sheet holds it
    Spec: test/features/interface/character-does.pin.test.ts
    In: Interface › What they do
    Test: draws the slots as circles in ink, filled while ready, and says each skill with its check
    Status: closed (20 Dec, sheet2-1220): the page had drawn the sheet's skills by name only, though the engine's sheet
      holds each skill's check (the sheet census and the yard, 1 Dec, yard-1201). Slice 2 of the character page
      (doc/design/character-page-2026-12-11.md (archived: docs-prune-2026-12-28)) draws each skill with its check ("Lore
      +5 · Stealth +4"), the means
      held apart, and every act the member can choose by its kind and its dice (CharacterSheet.does); the Spectrum's
      statbox and the terminal say the same. The yard's reading as an engine page is split to OR-8190

  @OR-8190 @P2 @requirement
  Scenario: The yard's reading drawn as an engine page
    Wanted: The yard's reading (spar) is told as narration, three sentences, where a small page of its own (the
      ladder's rungs as marks, how far the company stands, its strengths and weaknesses) would let a build be compared
      at a glance | split from OR-6304 (the sheet census and the yard, 1 Dec, yard-1201) when slice 2 of the character
      page closed its first half, 20 Dec (sheet2-1220)
    Status: open (20 Dec)
    How: the frame carries the reading as a page hint (an instrument, as the stars are for astronomy), the page drawing
      it in its fixed frame with the emblems it already has; a contact sheet at 1280 and 390
    When: M22-beta, Game

  @OR-7206 @P2 @direction
  Scenario: Anything that makes a meaningful difference in the engine is observable somewhere
    Wanted: Anything that makes a meaningful difference in the engine is observable somewhere: dice at five levels
      of visibility (implicit, acknowledged, revealed, participatory, diagnostic) over the same authoritative check, a
      participatory roll never rerolled nor its odds changed; the protagonist's entitlement kept apart from privileged
      knowledge (a secret perception check); relationships, time, knowledge, conditions, abilities and effects each
      given an intelligible manifestation in narration, an instrument, the Book, a small notification or diagnostics;
      meaningful, not maximal | the owner, 2 December
      (doc/design/direction-2026-12-02-grammar.md (archived: docs-prune-2026-12-28))
    Status: open (2 Dec)
    How: a census of consequential engine operations and where each is observable
    When: the grammar of the interface, filed 2 Dec
