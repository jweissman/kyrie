# VI. Platform › The engine.
# A capability of the feature map (doc/architecture/feature-map.json): its words, then its proof. A met
# scenario names the spec that proves it (Spec, In, Test); a wanted one says what we add and how
# (doc/architecture/registers.md). Run: bun scripts/features.ts run <this file's name>.
Feature: Documentation and the register

  Scenario: Every link and cited path is found
    Spec: test/small/doc-links.test.ts
    In: the documentation
    Test: finds what every link names, and every path the code cites

  @OR-2102 @P3 @requirement
  Scenario: The feature map is a markdown file
    Wanted: The feature map is a markdown file: the owner asks to see it as a web page, beside the lookbook (OR-543),
      read top-down with its aspects, capabilities, pins, rows and negative space | the owner, 28 November
      (`scripts/support health`: "good information but hardly human readable")
    Status: closed (29 Nov, lookbook-1129): `bun scripts/feature-map.ts --html <file>` (scripts/feature-map-page.tsx)
      draws the tree from FeatureMap.data() alone on the backstage's folio, each capability opened to its pins and
      rows, then the negative space; the site's build publishes it at lookbook/feature-map.html, linked from the
      lookbook
    Spec: test/small/feature-map-page.test.ts
    In: the feature map's page
    Test: draws every capability of the tree, each aspect, and the negative space
    When: M22-beta, Instruments

  @OR-7949 @P2 @requirement
  Scenario: The project's news generated, with a delivery rate
    Wanted: doc/NEWS.md generated after each landing and nightly: rows closed, the sprint, the workstreams, links to
      sheets, cold scores and health, rows closed a day and a projected date at that rate | the owner, 6 December
    Status: open (7 Dec)
    When: M22-beta, Game

  @OR-7951 @P1 @requirement
  Scenario: The record reconciled with the code
    Wanted: Broad language rows split into their landed slice and what remains (binding families, once/done semantics
      vs latch removal, the phase views filed, Gate 6 narrowed to one direct silver constructor), and the health
      page's readings refreshed | the external review adopted by the lead, 6 December
    When: M22-beta, Game
    Status: closed (8 Dec, record-1214): the language track's rows walked against main at 575078820. OR-700, OR-1370,
      OR-1371 and OR-6500 closed on their landed slices (test/small/kyr-symbol-table, packages/kyr-lang/test/
      action-once), each remainder named: the binding families OR-7968, once/done's receipts and the latch's removal
      OR-7634, the corpus's hand latches OR-8066 (split); the phase views filed and met (OR-8065, on f526d3ed7);
      Gate 6 narrowed to one generated family as values (OR-8067, split from OR-7970); gates 2, 4, 5 and 6 of
      doc/architecture/mission-22/beta/gates.json name their rows (OR-7968; OR-7634; OR-6503 and OR-6504; OR-8067),
      what has landed gate by gate in
      doc/architecture/mission-22/beta/language-gates.md (archived: docs-prune-2026-12-28); the health page written
      again from the tree (its nightly readings are the nightly's, the critical-path review's Gate 0) · before: open
      (7 Dec)
    Spec: test/small/mission-gates.test.ts
    In: the mission's gates
    Test: files a row for every criterion of the language track, each gate reconciled with the code (OR-7951)

  @OR-7959 @P1 @direction
  Scenario: The authoring trail taught story-first and scene-first
    Wanted: A new author's first file is a scene script (people, what they say, what can be done, how it ends), with
      Kyr the layer reached when a scene needs a rule; the trail rewritten in that order once the conversion is broad;
      the guide becomes the reference, not the introduction; the exemplary code reflects how we want people to write |
      the owner, 7 December
    Status: open (7 Dec)
    When: M22-beta, Instruments

  @OR-14096 @P2 @requirement
  Scenario: A ruling, and a row in a new worktree, are each answered in some lines
    Wanted: `hs info DR-676` finds nothing, for the provider prints no rulings; and in a worktree just made `hs show OR-13905`
      finds no item until the whole of `hs verify` has run. So both are looked for by printing the page | the lead, 31 December
      (asks/2026-12-31-short-readings-and-packages.md, DR-679)
    How: the provider gives the rulings, with their state and what replaced them; and worktree.sh leaves a new tree with the
      last reading of the commit it was made from
    Status: closed (31 Dec): the provider gives the 646 rulings, each with its title, its state, what replaced it, its line
      and as much of its words as a screen holds; worktree.sh runs `hs verify` (3 s) at its end; and the census of names
      is written again at every landing (scripts/landing/rebase-register.sh), since a proved scenario reworded had left
      `hs` with no reading on main
    Spec: test/small/haystack-census.test.ts
    In: what haystack is told
    Test: of a ruling: its title, how it stands, what replaced it, and its words as far as a screen of them
    When: M22-beta, Instruments

  @OR-14087 @P2 @requirement
  Scenario: Code is read by its name, and not by the page
    Wanted: Some 80% of what commands print to a helper is .ts source and specs, 37% of all the text comes in prints of over
      15,000 letters, and 18% of the files printed had been opened already in the same window; the guides are 3 to 7% of
      what is read | the lead's measure of the day's transcripts, 31 December
    How: scripts/support outline says what a file holds, a line each; show prints one thing of it whole, found by its name in
      whatever file it is (scripts/code.ts, the TypeScript parser's reading), and cuts what is over 160 lines
    Status: closed (31 Dec): src/campaign/module-bundle.ts, 40 KB, is outlined in 4; a name is found and printed in 0.5 to
      0.8 s, one declared in some two hundred files in 1.7
    Spec: test/small/code-by-name.test.ts
    In: the code by name
    Test: finds one by its whole name, its own, or some words of it, from the comment over it to its end
    When: M22-beta, Instruments

  @OR-14098 @P3 @requirement
  Scenario: A page that has done its work is in the archive, and not in the tree
    Wanted: 588 pages stand under doc/. The two triages of 24 December are 284 KB, and three other pages or fewer name each |
      the owner, 31 December (asks/2026-12-31-short-readings-and-packages.md, DR-679)
    How: what still holds is moved to the page that is current, the links are mended, and the rest goes to the archive tag. The
      asks stay, each being the only copy of what the owner said
    Status: open (31 Dec)
    When: M22-beta, Instruments
