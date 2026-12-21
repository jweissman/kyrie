# II. World › Institutions.
# A capability of the feature map (doc/architecture/feature-map.json): its words, then its proof. A met
# scenario names the spec that proves it (Spec, In, Test); a wanted one says what we add and how
# (doc/architecture/registers.md). Run: bun scripts/features.ts run <this file's name>.
Feature: Learning: colleges, libraries, scholars

  @OR-366 @P3 @direction
  Scenario: Learning: colleges, libraries and scholars as institutions a company can use (study, a book to…
    Wanted: Learning: colleges, libraries and scholars as institutions a company can use (study, a book to read, a
      scholar to consult, a library's rules), none in the world yet | the feature map, 24 Nov (a capability neither
      built nor asked for)
    Status: open (24 Nov)
    When: M22-beta, feature map

  @OR-4007 @P3 @direction
  Scenario: Philosophical schools that argue in good faith, teach by dialectic
    Wanted: Philosophical schools that argue in good faith, teach by dialectic (for a fee, improving speech and
      reasoning), and contend in public for a crowd (doc/design/ten-star-ideas.md (archived: docs-prune-2026-12-28); an
      undelivered ask of an earlier
      mission)
    Status: open (29 Nov)
    Sources: the owner (as cited); re-heard by the asks audit of 29 Nov from the bankrupt batch, where it was TS-01
      (doc/architecture/record.md)
    When: re-heard, 29 Nov

  Scenario: earns the encyclopedia in a library, and keeps it on leaving
    Spec: test/small/surfaces-earned.test.ts
    In: surfaces earned
    Test: earns the encyclopedia in a library, and keeps it on leaving
