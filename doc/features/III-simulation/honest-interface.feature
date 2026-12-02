# III. Simulation › Perception, evidence and knowledge.
# A capability of the feature map (doc/architecture/feature-map.json): its words, then its proof. A met
# scenario names the spec that proves it (Spec, In, Test); a wanted one says what we add and how
# (doc/architecture/registers.md). Run: bun scripts/features.ts run <this file's name>.
Feature: A page that shows only what the character may know, uncertainty included

  @OR-6304 @P2 @requirement
  Scenario: The character page draws what the engine's sheet holds, and the yard's reading as an engine page
    Wanted: The page draws the sheet's skills by name only (web/reader/character-page.tsx: CharacterPage.Skills),
      though the engine's sheet holds each skill's check; and the yard's reading (spar) is told as narration, three
      sentences, where a small page of its own (the ladder's rungs as marks, how far the company stands, its strengths
      and weaknesses) would let a build be compared at a glance | the sheet census and the yard, 1 Dec (yard-1201)
    Status: open (1 Dec)
    How: the frame carries the reading as a page hint (an instrument, as the stars are for astronomy), the page drawing
      it in its fixed frame with the emblems it already has; a contact sheet at 1280 and 390
    When: M22-beta, Game
