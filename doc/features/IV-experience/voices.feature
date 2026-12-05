# IV. Experience › Words.
# A capability of the feature map (doc/architecture/feature-map.json): its words, then its proof. A met
# scenario names the spec that proves it (Spec, In, Test); a wanted one says what we add and how
# (doc/architecture/registers.md). Run: bun scripts/features.ts run <this file's name>.
Feature: Voices and dialogue

  Scenario: The prose rules hold on what is said
    Spec: test/small/speech-prose.test.ts
    In: the prose rules on dialogue
    Test: finds each fault in the words said, and passes what is plain and the narration around it

  Scenario: two people of different callings and peoples answer the same question in distinct registers
    Wanted: two people of different callings and peoples answer the same question in distinct registers
    Toward: test/features/prose/voice-and-lore.pin.test.ts (Prose › Character voice and dialogue: it.todo)

  @OR-362 @P2 @requirement
  Scenario: Voices and dialogue
    Wanted: Voices and dialogue: the capability as its pins hold it (two people of different callings and peoples
      answer the same question in distinct registers) | the feature map, 24 Nov (doc/architecture/feature-map.md: a
      capability pinned that no request asked for)
    Status: open (24 Nov)
    How: 0 of 1 pins met; open: two people of different callings and peoples answer the same question in distinct
      registers
    When: M22-beta, feature map

  @OR-2504 @P3 @requirement
  Scenario: The corpus's dialogue beyond the first hour's speakers still carries what the prose rules find
    Wanted: The corpus's dialogue beyond the first hour's speakers still carries what the prose rules find: 1,462
      cluster words, 9,660 overused words, 3,426 run-ons, 1,358 lists and 942 clutter words said (the first hour's
      tables 129, 717, 114, 50 and 34). Each should fall as the lines are edited, the ratchets lowered with them |
      OR-2502's remainder, 29 November (scripts/speech-census.ts)
    Status: open
    When: M22-beta, World

  @OR-4023 @P3 @direction
  Scenario: The reference corpus
    Wanted: The reference corpus: the 30 passages a first hour meets most, read aloud by the owner and approved, then
      not polished again without the owner's word
    Status: open (29 Nov)
    Sources: the owner (as cited); re-heard by the asks audit of 29 Nov from the bankrupt batch, where it was PP-05
      (doc/architecture/register-archive.md)
    When: re-heard, 29 Nov

  @OR-7724 @P3 @direction
  Scenario: Westernesse Radio: a cold run read as a script, then heard
    Wanted: A desk-check of the literary substance: a real cold run in three versions (the full transcript; dialogue
      only with minimal events; a dramatic script with inferred scenes, no invented dialogue, any connective narrator
      marked); later, text-to-speech radio, then a /tv route with portraits, fades and musical stabs | the owner, an
      earlier ask resurfaced 6 December
    Status: open (7 Dec, register-1207)
    How: the teleplay tool (scripts/teleplay.ts, on contest-1206) first
    When: M23, World
