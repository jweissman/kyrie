# VI. Platform › The engine.
# A capability of the feature map (doc/architecture/feature-map.json): its words, then its proof. A met
# scenario names the spec that proves it (Spec, In, Test); a wanted one says what we add and how
# (doc/architecture/registers.md). Run: bun scripts/features.ts run <this file's name>.
Feature: Fast feedback while shaping content: a change seen in motion at once
  An author who changes a scenario, rule or setting sees it play out at once, not across a slow rebuild.

  Scenario: Fast feedback: a bare module played from the command line says why an act is refused, in Kyr
    Spec: test/small/single-module.test.ts
    In: a bare module, from the command line
    Test: is played, and says why an act is refused, in Kyr
    Sources: the owner, 29 Nov (doc/design/direction-2026-11-29-negative-space.md (archived: docs-prune-2026-12-28)),
      Platform › Authoring (Writing
      Rules, Situations, and Worlds That Compose): "Fast feedback loops while shaping content"
    Note: crosses V forms (kyrie lint)

  Scenario: The books' rope-works: every entry knows the file and line it is read from
    Spec: test/small/book-sources.test.ts
    In: where each entry of the books is read from
    Test: knows the file and line of every entry but a few, and the few only fall
    Sources: the owner, 24 Dec (asks/2026-12-17-encyclopedia-design.md): "the encyclopedia itself can take you to the
      line it's referencing so you can edit it and hot-reload … give me a rope-works"; OR-9994
    Note: the census of entries without a source is held by ratchets.json's book-sources.untraced (43 of 2366 on
      24 December), which only falls

  Scenario: The books' rope-works: an entry opens its line in the editor, for an author alone
    Spec: test/small/source-links.test.ts
    In: the way to the line
    Test: opens a line in VS Code, in WSL by the distribution's remote form
    Sources: the owner, 24 Dec; OR-9994
    Note: offered only where the page is served by scripts/author-serve.ts on this machine (Options' Sources row is
      absent elsewhere); the checkout's path and the WSL distribution are read by the server at run time, never built
      into the site

  Scenario: The books' rope-works: a changed record is rebuilt and the open book reads it again
    Spec: test/small/author-serve.test.ts
    In: the author's server
    Test: builds the books again when a record changes, and serves the change under a new stamp
    Sources: the owner, 24 Dec; OR-9994
    Note: measured on 24 December, the real books: a save of data/catalog/animals.json to the rebuilt book served in
      2.2–2.4 s (median 2.3 s), the page polling every half second and reading book.js again where it stands

  @OR-7958 @P3 @direction
  Scenario: Deem's callbacks gathered back into Kyr
    Wanted: Deem aggregates callbacks back into Kyr for later evaluation (how is open), on the language and maturity
      track | the owner, 7 December
    Status: open (7 Dec)
    When: M22-beta, Game

  @OR-9280 @P3 @direction
  Scenario: The authoring dividend measured
    Wanted: As the architecture matures, an unusual piece of content needs fewer native changes, less bespoke control
      machinery, faster tests, smaller authored expressions and less time to inspect and revise. The dividend is
      measured, per exercise: native files touched, Kyr lines written, forms used, time from edit to a passing check
      and the papercuts met, as the first authoring exercise (18 December) measured the herb-dealer's boar: no native
      change, fifteen lines, four minutes, four papercuts | the owner's archaeology, 21 December
      (asks/2026-12-16-archaeology.md, P14)
    How: recorded, not activated
      (doc/architecture/mission-22/beta/archaeology-reconciliation.md (archived: docs-prune-2026-12-28), P14): the
      exercise
      repeated on each gamma commission, its numbers kept beside it, read by the next mission; BRIEF.md §11's
      authorial leverage the condition it informs. The second exercise, a favour in Tethys (26 December, OR-11669): no
      native change, 62 lines, twenty-one minutes, twelve papercuts
      (doc/architecture/mission-22/beta/authoring/2026-12-26-tethys-favour.md)
    Status: open (21 Dec): recorded, not activated; in no slice or queue

  @OR-9994 @P1 @direction
  Scenario: From an entry to the line it is read from, edited and reloaded
    Wanted: From an encyclopedia entry to the line of data or script it is read from, edited and reloaded at once: the
      owner's "rope-works so that I can help you help me", the inner loop of authoring shortened; with the data
      folder's housecleaning and reorganisation (OR-8329, OR-9211) as its ground | the owner, 24 December
      (asks/2026-12-17-encyclopedia-design.md)
    Spec: test/small/author-reread.test.ts
    In: the page, served by the author's server
    Test: reads the book again once when the stamp moves, under the new stamp, the page kept but for its book
    Status: closed (24 Dec, triage-1224): the loop is whole, each step with its spec. Every entry of the books but a
      ratcheted few knows the file and line it is read from (test/small/book-sources); the line opens in the editor,
      offered to an author alone (test/small/source-links); the author's server (`bun run author`) builds the books
      again when a record changes and serves them under a new stamp (test/small/author-serve); and the open page,
      asking for the stamp twice a second, reads the book again where it stands (test/small/author-reread). Its
      remainders are rows already: the source marks in the book apart and the Spectrum's leaf, OR-10000; the data
      folder's housecleaning and reorganisation, named here as the loop's ground, OR-8329 and OR-9211
      · before: open (24 Dec)
    When: M22-beta, Instruments

  @OR-10000 @P3 @requirement
  Scenario: The rope-works in the book apart and the Spectrum's parts
    Wanted: The source marks drawn in the book apart (encyclopedia/*.html, the search's pages) and beside each rule in
      the Spectrum's leaf, as the frame's book draws them (the Spectrum offers the entry's Source row alone) | OR-9994's
      remainder, 24 December
    Status: open (24 Dec)
    When: M22-beta, Instruments

  @OR-10001 @P3 @direction
  Scenario: Kyr's declared things keep their source span
    Wanted: An Entity (a place, a recipe, a plane) parsed by kyr-lang keeps the file, line and column it is declared at,
      as occasions and promises keep theirs, so that the books' origins read a Kyr declaration's span rather than
      finding it by its text (EncyclopediaOrigins.read) | OR-9994's remainder, 24 December
    Status: open (24 Dec)
    When: M22-beta, Instruments

  @OR-10002 @P3 @requirement
  Scenario: The books' untraced entries given a source
    Wanted: The 43 entries with no file and line (ratchets.json book-sources.untraced): the weapon-focus perks and the
      favours of the gods, made in code; the tongues, read from the languages package outside the checkout; a draught
      named in camel case. Each led to the record or the code that makes it, the ratchet lowered | OR-9994's
      remainder, 24 December
    Status: open (24 Dec)
    When: M22-beta, Instruments

  @OR-10003 @P3 @direction
  Scenario: The books rebuilt only where a change reaches
    Wanted: The author's server rebuilds the whole encyclopedia on a save, in a fresh process (1.5–2.2 s: the process
      and its imports some 0.5 s, the catalog lowered for the handbooks some 0.85 s, the book 0.15 s, its content and
      origins 0.3 s, the pages written). A warm builder that reads again only the changed file, and remakes only the
      chapters it feeds, toward an edit redrawn in under a second | OR-9994's remainder, 24 December
    Status: open (24 Dec)
    When: M22-beta, Instruments

  @OR-10004 @P2 @requirement
  Scenario: The author's server rebuilds the engine on a change
    Wanted: A save under data/ or src/ rebuilds the engine the page plays (a life's making: the callings', peoples' and
      perks' pages; play) as well as the books, and the page says the new engine is ready rather than reloading under
      the author; today the engine is built once, as the server starts, and a change to it wants a restart | OR-9994's
      remainder, 24 December
    Status: open (24 Dec)
    When: M22-beta, Instruments

  @OR-10005 @P3 @requirement
  Scenario: Each part of an entry traced to its line
    Wanted: Beyond a creature's abilities (BookEntry.rulesFrom), each part of an entry its own line: a calling's level
      row, a spell's text in data/catalog/abilities.json, a people's gifts, a weapon's row | OR-9994's remainder, 24
      December
    Status: open (24 Dec)
    When: M22-beta, Instruments

  @OR-10006 @P3 @requirement
  Scenario: A generated record's source leads to where it is authored
    Wanted: An entry read from data/catalog/orsino/ (generated by bin/kyrie orsino catalog) leads to where an author
      changes it: the hand entry that would replace it (naming the same source.orsino) or the adaptation ledger, not the
      generated line that the next generation overwrites | OR-9994's remainder, 24 December
    Status: open (24 Dec)
    When: M22-beta, Instruments

  @OR-12484
  Scenario: A scene that will not install is said so by its own lint (OR-12484)
    Spec: test/small/scene-play.test.ts
    In: a scene script played from the terminal
    Test: is refused by the lint at its line where the brick would not install
    Wanted: Every fault of a scene that is known before play is said by `bin/kyrie scene lint` at the scene's line. Four
      found in writing six favours passed it with no error, and each was met only when a specification installed the
      scene: a skill the rules have not (strength, for brawn); a temperament in the cast with inhabitants not among its
      `rules:`; a beast nobody has; and a condition nothing can ever make so (that a band yielded to the company, where
      a band beaten is routed). Acceptance: each of the four, put back in a scene in memory, is refused or warned of at
      its line by scene lint, in under ten seconds for one scene | the favours of OR-12456 and the friction they cost,
      27 December
    Status: closed (27 Dec, scene-installs-1227): `bin/kyrie scene lint` puts a brick it finds no fault in into the small
      world `scene play` makes for it, and says what stops it: the skill the rules have not, at its line; the temperament
      without inhabitants, with the rules to add; the beast nobody has. The wait for a band to have yielded is warned of
      at its line (SceneTraps, test/small/scene-traps). One scene takes about two seconds; the library's 43, all of which
      stand, 24. The beast and the temperament are said of the file and not of the line
    When: M22-beta, Instruments

  @OR-12781 @P3 @requirement
  Scenario: A greeting that can never be said is told of by the lint
    Wanted: a person's lines (`Speaks`, a SCENE's first line, a TOPIC) whose conditions no world can meet are named by
      `bin/kyrie lint`, as an act nobody reaches is. The mornings after wrote a greeting for a sergeant who has always
      gone by then, and only a reading of the file found it | both friction.md of the Straw King, 27 December
    Status: open (27 Dec): `bin/kyrie reach` counts lines never heard over its own walks, which is a question of luck
    How: the reading FactReach makes of acts, made of greetings: a line waiting on a fact nobody writes, or on a person
      who by the facts it waits on stands elsewhere
    When: M22-beta, Instruments

  @OR-12863 @P3 @requirement
  Scenario: Every name of an adventure's that is taken is said at once
    Spec: test/small/canonical-names.test.ts
    In: the canon's names
    Test: reads a scene script's flags and its pages, every one that is taken at once
    Wanted: `bin/kyrie names --in <id>` says every relation, measure, query, rule and ending of the adventure's own that the shared rules or the canon have, together. Four had been met one at a time, by a load that stopped at each | the friction.md of The Hill Goes Home (adventure/soulby), 27 December
    Status: closed (27 Dec, soulby-1227): it reads the module's own files, the flags and pages of its scenes among them, and ends with how many names it read
    When: M22-beta, Instruments

  @OR-13550 @P2 @requirement
  Scenario: A spec that fails by the die says which step the die decided, and how a spec says it
    Wanted: "a spec can say that this check succeeds, or fails": two authors asked for it in one day, and one had tried
      four seeds for a knife stolen. `Roll pass.` and `Roll fail.` had been there since OR-5760, in one table of one
      guide, and nothing that an author runs said so | the friction.md of Smoor and of Kettlewarm, 29 December
    Spec: test/small/spec-play-claims.test.ts
    In: the spec dialect's later claims, played both ways
    Test: says of a claim that fails after a check which step the die decided, and how a spec says it (OR-13550)
    Status: closed (29 Dec, adventures-1229): said where the spec fails, and in the spec that `bin/kyrie new` writes
    When: M22-beta, Instruments

  @OR-13551 @P3 @requirement
  Scenario: What two authors were refused is refused in words that mend it
    Wanted: `Rule bell once says …` was answered with six words that might have followed; a measure asked of the company
      where it is nobody's, with a shape and no more; and `bin/kyrie names settled` said "free" over the line that
      says it is not | the friction.md of Smoor and of Kettlewarm, 29 December
    Spec: packages/kyr-lang/test/parse-diagnostics.test.ts
    In: a parse error
    Test: says that a Rule's condition comes before how often it is told
    Status: closed (29 Dec, adventures-1229): each says how it is written. The other things they asked for are in the
      language, and the author's checklist has them now: an ending that says more where more is so, somebody there who
      cannot be talked to, somebody who walks with the company. A script's cast may say the pronoun of one with no page
      of their own. Tried on main, a STATE called `dead` is refused by nothing, and its author
      had met a relation of that name. `people` named beside `world`, to have somebody join, was "Duplicate action recruit",
      and is installed once (test/rule-packages)
    When: M22-beta, Instruments

  @OR-13253 @P3 @requirement
  Scenario: A story can say once what a clock calls, and what a draw names
    Wanted: Two things an author wrote out by hand. A lot that is put up at eleven, stands an hour, and goes to somebody
      if nobody has it by then is a thing with three states, two rules and a query to each hour. And an act that goes by
      what the seed drew (tap your nose, pull your ear, cough) is three acts, three sights and three discoveries, for a
      label cannot say what a measure holds. A walk through a check that may fail writes the act three times over, two of
      them passed over where the first came off | Lot Forty-One's friction.md, 28 December
    Status: open (28 Dec); a check's outcome is settled by `Roll pass.` or `Roll fail.` before the walk (OR-13550)
    How: a THING's state with an hour to it ("at eleven: block; at one, unsold: ring"); a label that takes a word from a
      list by a measure; a walk's step that is tried until it comes off, or names the roll it is played with
    When: M22-beta, Instruments
