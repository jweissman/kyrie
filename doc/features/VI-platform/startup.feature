# VI. Platform › Saves and start-up.
# A capability of the feature map (doc/architecture/feature-map.json): its words, then its proof. A met
# scenario names the spec that proves it (Spec, In, Test); a wanted one says what we add and how
# (doc/architecture/registers.md). Run: bun scripts/features.ts run <this file's name>.
Feature: Start-up and loading

  Scenario: keeps the game once, however many legs it goes
    Spec: test/journey-kept-once.test.ts
    In: a journey
    Test: keeps the game once, however many legs it goes

  @OR-126 @P1 @requirement
  Scenario: The first fifteen seconds as four clicks in about 4 s
    Wanted: The first fifteen seconds as four clicks in about 4 s: new game, accept the world, generate a character,
      light a candle; the start one of a few constrained set-outs (an oubliette, a ravine, the depths of an arcology),
      in the dark, a light the first act (the owner, 19 November, night; with OR-120 and OR-121: the world prepared
      before the title, the character rolled)
    Status: open (19 Nov)
    How: after the Atlas P0 and the content beats
    When: M22, lead

  @OR-137 @P1 @requirement
  Scenario: The start itself to about a second, and kept
    Wanted: The start itself to about a second, and kept: restored across loads rather than drawn again (9-17 s
      headless each load); the preparation finished for a fast hand (a press before ready waits on it); further
      regions prepared incrementally; the shared texts' parse (some 2 s cold: a prebuilt parse artifact), the drawn
      country's own (some 1.6 s), installing (4 s: SP-02's lazy materialization), the name in every placement's
      context (OR-08: the install chain cannot start before the last choice, hold to first page 10.8 s on a laptop)
      (split from OR-121, 20 November)
    Status: open (20 Nov)
    When: M22 reserve, M23

  @OR-144 @P1 @requirement
  Scenario: Set out now is still slow (the owner's playtest, 20 November
    Wanted: Set out now is still slow (the owner's playtest, 20 November: "We should be able to set out now almost
      immediately; still very slow"): the start to about a second (OR-137's target), measured on the deployed build |
      the owner's playtest of the deployed build, 20 November (main 87a51dfe2)
    Status: open (20 Nov) · 25 Nov, the owner's playtest
    How: "A New Life, at Once" (the quick start) still "takes forever"; the start's path, named costs first (OR-521):
      blocked by AX-04 (the re-parse of the generated Kyr) and AX-03
    When: M22, perf

  @SP-02 @P1 @direction
  Scenario: Eager instantiation of distant content (130,826 facts, 30 modules, 23.8 MB checkpoint, ~500 MB…
    Wanted: Eager instantiation of distant content (130,826 facts, 30 modules, 23.8 MB checkpoint, ~500 MB RSS):
      deterministic lazy materialization, proven against eager
    Status: open (19 Nov, re-checked)
    How: a first country 230k → 33k facts and a kept start 28.5 → 14.2 MB (Experiment B, M21); no commit since 13 Nov
      touches lazy materialization: distant content is still instantiated eagerly, its steps 4–5 (deterministic lazy
      materialization proven against eager) not begun; re-measured 27 Nov (mission-22/beta/memory-2026-11-27.md):
      provinces and countries beyond are already installed only when first reached, and what a start installs eagerly
      is the first country's placed stories and their words, every one four or more hexes from an s0 start: held back,
      the start falls 5.3 to 3.2 s, the heap kept 198 to 136 MB, the peak 625 to 457 MB. The design, a pending request
      installed when first neared or revealed and proven against eager at each first touch, is
      mission-22/beta/lazy-provinces.md; its precondition OR-418 is closed, OR-1745 closed. Its second slice built (27
      Nov, behind KYRIE_LAZY_PLACEMENTS=1, off by default): PendingPlacements holds back a first-country placement and
      its word that its scenario lets wait, two hexes or more from the start and imported by nothing installed, takes
      it up within one hex (or when a country beyond, a renewal or a herald needs it) as at the world's start, and
      catches it up through the watches it waited (CampaignTick.caughtUp). Proven by test/lazy-placements (a fragment
      world, eager and lazy step by step, 64 hours waited and the fever taken up as the eager world holds it; kept and
      replayed) and test/lazy-placements-s0 (s0's four held placements, thirty hours, each taken up equal). On s0,
      interleaved: start 4.0–4.2 → 3.8–3.9 s, heap kept 198.3 → 194.7 MB, peak 625–630 → 608–615 MB; the large stories
      cannot wait yet (OR-1821, OR-1822)
    Sources: E121, headless §1.4, headless rec 2, headless §7 (M21)
    When: M21, lead

  @SP-05 @P1 @requirement
  Scenario: No measurement on a real iPad or under Safari/WebKit
    Wanted: No measurement on a real iPad or under Safari/WebKit; play never verified on a real tablet
    Status: Open risk
    How: still no tablet or WebKit figure (gb, 14 Nov: none is here); the only browser figure is a desktop Chromium's,
      17–19.5 s from Start to play (SP-01), against Node's 5–6 s
    Sources: UNT-118, BRF-16, E107 (owner's iPad report)
    When: M21, owner

  @OR-1746 @P2 @requirement
  Scenario: Kept parses and compiled modules are still copied where they are kept and where a module's own…
    Wanted: Kept parses and compiled modules are still copied where they are kept and where a module's own files are
      read: ParseCache.set and CompiledModules.set clone what they keep (the lead's profile: 139 and 124 ms of two
      starts), and ModuleBundle.parsed clones each of a module's own files as it is read; much of a start's garbage,
      its peak three times what it keeps | the platform builder, 27 Nov, the remainder of OR-1744
    Status: open (27 Nov). Wanted
    How: copied on write only where the caller changes what it was given after keeping it (CompiledModules.set: the
      module compiled is then sized and given the canon's entities, for which the owned copy loading already makes on
      the kept path, ModuleBundle.owned, would serve in place of a whole clone; ParseCache.set, in the language, by
      the same proof), and read uncopied wherever the reader writes nothing. Pinned by test/frozen-modules and the
      peak of an s0 start (world-memory.ts) · **28 Nov (perf3-1128):** the shared rules are joined from each rule
      file's parse uncopied (ModuleBundle.shared: joining makes its own arrays and writes nothing of a file's;
      test/frozen-modules now clears the joined rules and joins them again from the frozen parses), 43 ms of an s0
      start; what is left of an s0 start's 225 ms of structuredClone: Campaign.fork 55 ms, CreatureStore.insert 46,
      ModuleReads.parse 17, ModuleBundle.parsed (a module's own files, at a compile) 19 · **28 Nov (memory-1128):**
      given the disk's store, which copies (OR-2280, OR-2281), CompiledModules.set and ParseCache.set no longer clone
      what they keep: the store's writing is the copy; the browser's store, which keeps what it is given, still has
      them cloned
    When: M22-beta, Instruments

  @OR-1960 @P2 @requirement
  Scenario: What a fresh world still parses and draws once its templates and shapes are filled (AX-04, 28…
    Wanted: What a fresh world still parses and draws once its templates and shapes are filled (AX-04, 28 November):
      the grammar still matches some 1 100 of a fresh s0's declarations (170 KB of 970): its Relations, which
      DeclarationShapes never fills (209), and the shapes first met in that world (about 700 declarations, 137 KB);
      and drawing the country (1.6 s) and composing the world (3.1 s) are now most of its 4.9 s start, the parse 0.57
      s. The shapes kept for every world (2.3 MB in the store, written again every 512 declarations met unfilled) want
      a measure in the browser, where IndexedDB keeps them | the tmpl-1128 builder's measure, 28 November
      (scripts/performance/fresh-start.ts rounds and --shapes)
    Status: open (28 Nov)
    How: acceptance: a fresh s0's start measured by phase (drawing, composing, parse) by fresh-start.ts rounds, its
      next lever named and taken by its own row; the shapes' store write measured in the browser's start · **28 Nov
      (perf3-1128), the next levers taken:** from a CPU profile of an s0 start, four walks quadratic in what they
      read: ModuleSource.whole (StoryPeople.held, 0.16 s: one pass), ModuleAssembly.references (each feat and ability
      looked for among every entity, 0.1 s: a set), CreatureStore.insert (every record's things gathered again for
      each of 631 creatures: an index), the shared rules joined from copies (43 ms: OR-1746). Three rounds interleaved
      against 735ac1801 (world-memory.ts): the start 4.52-4.61 -> 3.87-4.00 s, drawing 1.17-1.29 -> 1.01-1.04 s,
      composing 3.08-3.18 -> 2.63-2.75 s; the golden walk's answers and s0's canonical record the same. Named next, by
      the same profile (inclusive, of 5.7 s profiled): the grammar's match 0.44 s (what is still parsed), the region's
      files written 0.62 s (RegionWriter.files; its news 0.40), the joined module validated 0.48 s
      (ModuleCompiler.validate, AX-03), compose 0.77 s, Campaign.refresh's first projection 0.39 s. Not measured here:
      fresh-start.ts rounds (a new seed) and the shapes' store in the browser
    When: M22-beta, maturity

  @OR-2402 @P2 @requirement
  Scenario: Horizons stage 4
    Wanted: Horizons stage 4: a world's hexes generated on approach. 88–95% of a world's places and creatures lie
      outside the start hex, and every one is drawn and composed at a start: after stage 2, an s0 start is 3.8–4.1 s,
      of which drawing the country is about 1.6 s and composing it 2.0 s, against the owner's second |
      horizons-plan.md, stage 4; horizons2-1129, 29 Nov
    Status: open (29 Nov). Wanted. 29 Nov (start-1129), its design note and census:
      doc/architecture/mission-22/beta/hexes-on-approach.md (archived: docs-prune-2026-12-28), writer by writer, from
      scripts/performance/hex-census.ts
      (each writer's declarations counted by the farthest hex they name): of the 3.0 MB s0's region writers write,
      2.08 MB (69%) names places two hexes or more from the start (RegionGates 596 KB, RegionWorks 491, RegionTracts
      291, RegionGrowth 161, the settlements 136), 0.6 MB the start's hex and the next, 0.28 MB no place. The unit held
      back is a hex's part of the region module, as a placement's modules are (each declaration in the part of the
      last hex it names; held only where nothing installed reads it, by the symbol table's declared reads), taken up
      on approach and caught up as stage 2's. The world made ahead (OR-2710, OR-2711) now answers the default starts;
      stage 4 is for the rest (OR-2712's creation lives, a seed named, the country beyond)
    How: the region writers emit per-hex modules (as values: AX-04, OR-1900), the start installs only the hexes within
      reach and holds the rest pending as placements are, each hex's needs read from the symbol table's declared reads
      (OR-1370, OR-1371); its own design note first, writer by writer, after AX-04's remaining phases (OR-1960).
      Acceptance: start ≤ 1.5 s on s0 and a1, peak resident set and heap kept halved, eager-equal at every hex
      installed
    When: M22-beta, Instruments

  @OR-2122 @P3 @requirement
  Scenario: CampaignTick.heardAnywhere lets a rule be that waits on the company in any way it reads (the…
    Wanted: CampaignTick.heardAnywhere lets a rule be that waits on the company in any way it reads (the company's
      key, or what it carries, knows or is with), wider than one that answers what the company did: a story's rule on
      the company's gold, or on a shared fact the company learned elsewhere, is counted fit to wait, and in the world
      installed whole would be heard far off; only the eager-equal proof would see it | horizons-1128, 28 Nov
    Status: open (28 Nov). Wanted
    How: waiting on the company read as reading what of the company the story itself writes (the symbol table's
      declared reads, OR-1370, OR-1436), so that the census and unfit see what the proof sees
    When: M22-beta, Instruments

  @OR-2403 @P3 @requirement
  Scenario: Catching up a placement taken up late costs what the watches it waited cost
    Wanted: Catching up a placement taken up late costs what the watches it waited cost: every watch is run, its clock
      set, its rules passed twice and its people's planner asked, whether or not anything of it is woken. On s0, taken
      up after 100 hours the brood costs 1.3 s (Garth's planner 1.1 s of it: 600 watches at 1.6 ms), after 200 hours
      1.4–1.8 s; all ten held placements taken up after 200 hours 7.4 s together. Over the golden walk, lazily, rules
      solved 5,575 → 7,962 and the schemas' groundings asked again 3,417 → 3,949 (its two placements caught up and the
      menu grounded again once each is joined); the reads census walks the country whole (PlayTool --whole), so that
      it holds each turn's own work. In play it is a hitch: on the golden walk the turn that takes the second den up
      costs 1.06–1.11 s lazily against 0.49–0.68 s eagerly, the one that takes the tower up 1.47–1.69 s against
      0.58–0.80 s (the walk's p95 373–490 → 547–634 ms; the page prepares the parse ahead, the terminal does not) |
      horizons2-1129, 29 Nov
    Status: open (29 Nov). Wanted
    How: a catch-up that skips the watches in which none of its rules is woken and none of its people would choose
      anew (the clock's next reading that any of its conditions turns on; a planner's answer kept while what it reads
      is unwritten), equal to the watch-by-watch catch-up on test/lazy-placements-s0
    When: M22-beta, Instruments

  @OR-2713 @P2 @requirement
  Scenario: A new process's first frame and first act cost what the world's size makes them, a world made…
    Wanted: A new process's first frame and first act cost what the world's size makes them, a world made ahead or
      not: the golden walk's first frame 230–290 ms (the screen 125–170, the glance 30, the leaf 35, observe 25: the
      legal actions grounded, the observation texts lent, the chart planned) and its first act 240–260 ms, each as
      much again as a warm process's (145–190 ms a frame). Wanted: the first frame's readings kept with the world made
      ahead or made incrementally, so that a start taken up tells its first frame in tens of milliseconds |
      start-1129, 29 Nov (the CPU profile of a snapshot start)
    Status: open (29 Nov)
    When: M22-beta, Instruments

  @OR-2716 @P3 @requirement
  Scenario: The site's pool of worlds made ahead grown, so that a new life is not one of four worlds
    Wanted: The site's pool of worlds made ahead grown: the title names a seed of the pool where the site has one
      (EngineAhead, OR-2711), so that every new life's world is one of four (pufopude, talirawe, nuvabefu, tazegoze)
      until the pool grows. Wanted: more seeds made ahead (SiteSnapshots.pool), within what the site's build and its
      size allow (each seed about 7-10 s to make and 11.4 MB of JSON, about 0.9 MB on the wire), or a pool rotated
      between builds, so that a player's New Game draws among many
    How: scripts/site-snapshots.ts makes the pool from a fixed draw FreshSeeds takes; a larger pool is its count, a
      rotated one its draw keyed by the build. Measured by the build's time and the site's size
    Status: open (29 Nov): the lead's call, 29 Nov: the four-world pool is the trade-off for now
    Sources: start-1129, 29 Nov
    When: M22-beta, Instruments

  @OR-2714 @P2 @requirement
  Scenario: The page's Play to its first act on a world made ahead, in Chromium
    Wanted: The page's Play to its first act on a world made ahead, in Chromium: the site served (a page from a file
      fetches nothing beside it), Play pressed the moment it shows, A new life, at once at once; measured by
      test/play-ahead-browser (the nightly's browser lane, KYRIE_BROWSER), not on the builder's machine (browser runs
      are CI's). Its reading wanted in the register beside OR-23's (cold, a world drawn: 15–18 s) | start-1129, 29 Nov
    Spec: test/play-ahead-browser.test.ts
    In: Play to the first meaningful action, its world made ahead
    Test: at 1280x800, cold
    Status: closed (r5). Nightly 50756729877, job 156626036976. Three cold Chromium runs at each size reached the first act in a median 2172 ms at 1280 and 2003 ms at 390. This closes the measurement only. · before: open (29 Nov)
    When: M22-beta, Instruments

  @OR-2712 @P3 @requirement
  Scenario: Creation's choices joined to a world made ahead
    Wanted: Creation's choices joined to a world made ahead: a snapshot is of one start's whole ask, so a life made in
      creation (another name, people or calling) draws its world again. What couples a world to its company: the names
      its stories' people are drawn apart from (the protagonist's among them: every placement's request carries them),
      an origin's protagonist (the letter home answered by their people, RegionLetters; a kin origin's household
      names), and the company's creatures made at the campaign's load. Wanted: the world drawn apart from its company,
      the company joined after, eager-equal | start-1129, 29 Nov (measured: s0's 125 files the same for Wenna, a human
      warrior, and Brannoc, an elf mage, but for the campaign's manifest: its party and the names every request is
      drawn apart from)
    Status: open (29 Nov)
    When: M22-beta, Instruments

  @OR-2715 @P3 @requirement
  Scenario: What a drawn start still parses as text, once the default starts are taken up from a world…
    Wanted: What a drawn start still parses as text, once the default starts are taken up from a world made ahead
      (OR-2710): a fresh s0 parses 52 texts, 903 KB, in 0.9 s of a 5.1–6.4 s start (fresh-start.ts), the grammar
      matching some 1 750 declarations (210 KB) that no known shape filled: Place 282, Relation 209, Initially Assert
      173 (leadsTo 115 of them), Person 153, Observe 137, Entity 115, Discovery 105, Passage 100, Item 94, Kind 88,
      Rule 80, Topic 42 (--shapes). A start taken up parses none. For the language lane's writers (OR-2155, OR-2560),
      in that order of what the grammar reads | start-1129, 29 Nov (the brief's third step)
    Status: open (29 Nov)
    When: M22-beta, Instruments

  Scenario: Predictable cadence: a new world, warm, starts within its budget
    Spec: test/new-world-warm.test.ts
    In: a new world, warm
    Test: starts within its budget, its new Kyr parsed among the stages
    Sources: the owner, 29 Nov (doc/design/direction-2026-11-29-negative-space.md (archived: docs-prune-2026-12-28)),
      Platform › Operating (The Machine
      in Your Hands): "Predictable pacing and tactile responsiveness"
    Note: crosses VI felt-weight

  Scenario: A module installed as a part of another is what its lines were as one of the host's files
    Spec: test/small/module-extension.test.ts
    In: a module installed as a part of another
    Test: is what its lines were as one of the host's files: its ids, its draws, its company

  Scenario: A country kept for the lives after it is taken up only by the starts that kept it, as begun whole
    Spec: test/country-kept.test.ts
    In: a country kept for the lives after it
    Test: is taken up only by the starts that kept it, and the life it begins is the one begun whole

  Scenario: Lives begun into a country kept are each a fresh company, and resumed games take nothing kept
    Spec: test/country-lives.test.ts
    In: lives begun into a country kept
    Test: are each a fresh company, nothing of the life before, as begun whole; resumed games take nothing kept

  Scenario: Where the country depends on who comes is counted, each crossing found where it is made
    Spec: test/small/start-crossings.test.ts
    In: where the country depends on who comes
    Test: is each crossing still open, found where it is made, and no more than the ratchet

  @OR-4543 @P1 @requirement
  Scenario: A new life not made ahead assembles its whole world for whoever comes: about 4 s headless
    Wanted: A new life not made ahead assembles its whole world for whoever comes: about 4 s headless (perf6, 30 Nov,
      the golden walk's start, warm parse store, three runs 3,970 to 4,140 ms to the first frame, 4,120 to 4,290 to the
      first act; from a world made ahead, as New Game's Play and Set out now take it, 343 to 358 and 583 to 610: BRIEF
      §3.1's 1.5 s met headless on that path). By phase (Costs, and a CPU profile of the start): the campaign assembled
      2.3 s (36 modules installed about 1.0 s, compiling and validating them 0.5, the creatures' facts projected 0.4),
      the world written for the company 1.2 s (the region's files: news 0.4, the undertown 0.3, shops and market 0.5,
      the names drawn 0.2), creation's catalog and the country read for it 0.4 s. The world and the campaign are written
      for who comes (WorldAssembler.built takes the party: an origin's protagonist, their kin, contacts), so a life made
      in creation (Build a character) on a seed made ahead still draws them whole: OR-23's Setting out. Wanted: the
      country and its installed modules made once a seed, apart from the company's own (its protagonist, kin and
      contacts written as a module of their own), so that any life on a seed made ahead assembles only that; proved by
      the start's digests and the golden walk's equal to the whole assembly's | perf6-1130, 30 Nov
    Status: open (30 Nov) · done: a name drawn held apart from the names given by lookup, not each in turn
      (name-chain-apart against the old reading, now the languages library's test/Namer.test.ts), the start's names 183 -> 133 ms
    When: M22-beta, startup

  @OR-4544 @P1 @requirement
  Scenario: The start's seam: what of the country is written from who comes, moved to the company's own module
    Wanted: The start's seam: what of the country is written from who comes, moved to the company's own module
      (OR-4543's lever, perf7, 30 Nov: doc/architecture/mission-22/beta/start-seam.md (archived: docs-archive-2026-12-28)). A second life on the same seed
      in one process still takes 3.2 to 3.3 s headless (the world written 0.85 s, the campaign 2.2 s, 36 installs 0.95):
      what is left is written and installed for the company. Seven crossings found: the region module's company.kyr
      (with the undertown and outskirts under the home town, sized by the company), the region's letter and origin,
      the family read by the placements' names, contacts read by their words, the inn's count, a kin origin's name,
      and the campaign file. Wanted, in four steps each proved by the first frame's digest and the golden walk's (each
      origin on s0 and s4, and a custom build): draws moved by the protagonist re-keyed; company.kyr a module of its own
      installed under the region's namespace and random identity; the rest read through it; then the country made
      ahead once a seed and the company's module installed at Play (about 0.7 to 0.9 s reckoned, not yet measured)
      | perf7-1130, 30 Nov (three lives in one process timed by Costs; WorldAssembler.built read for every party read)
    Status: open (30 Nov)
    How: 30 Nov, perf8: step 1's first finding (doc/architecture/mission-22/beta/start-seam.md (archived: docs-archive-2026-12-28)): the protagonist's name out of the placements' `taken`
      changes nothing on the golden walk (digests, rules fired, turns said, marks identical), so the draws are keyed by
      identity already; what it buys is the rule that no story person shares the protagonist's name, which must move to
      the company's side. The lead's call: the name stays in `taken` until step 4's cached country, then creation checks
      a name against it · 30 Nov, seam-1130: step 2 done (doc/architecture/mission-22/beta/start-seam.md (archived: docs-archive-2026-12-28)): company.kyr a module of its own
      (company.json), installed after the country as a part of it (BundleRequest.under, ModuleExtension), the company
      first among the country's own, the deep under the reference woods written with the country; the golden walk
      (first frame, 59 answers and digests, 630 rules fired) and every origin on s0 and s4 and a custom build on each
      (first frame, digest, fifteen gold-follower steps) identical to the whole; about 150 to 250 ms dearer until step
      4. Next: step 3 · 30 Nov, seam2: the country kept by a player's starts, never the process (CountryCache an
      instance, EngineStarts.countries; test/country-kept, test/country-lives), the crossings counted with a ratchet
      (test/small/start-crossings: five open, the letter moved); Play to the first act measured 2.5 to 3.8 s on a prepared country, unmet
      (doc/architecture/mission-22/beta/start-seam.md (archived: docs-archive-2026-12-28)) · 1 Dec, start2-1201: the kits that name nothing of the company's part installed with the
      country; the region module's files and the kits' composition kept with it for a company like one before; the
      first look finding people by id; a player's start handed its campaign uncopied. Play to the first act 1,099 to
      1,460 ms on iscoed and kite (met); the company installed 575 to 737 (OR-4970) and the first frame 308 to 345,
      unmet (doc/architecture/mission-22/beta/start-seam.md (archived: docs-archive-2026-12-28))
    When: M22-beta, startup

  @OR-4970 @P2 @requirement
  Scenario: A life taken up into a prepared country installs its company in 0.6 to 0.7 s, over the 0.5 s budget
    Wanted: A life taken up into a prepared country installs its company in 0.6 to 0.7 s, over the 0.5 s budget
      (start2-1201, 1 Dec, iscoed and kite, the first and second lives after the country: 575 to 737 ms). What is left
      (CPU profile, doc/architecture/mission-22/beta/start-seam.md (archived: docs-archive-2026-12-28)): the company's part compiled and joined again for every life (about 260 ms, its
      text the same for a company like one before), every actor's facts projected again at the last install because
      the module grew (Projection.dirty reads a changed module as all changed: 140 to 200 ms), the joined whole
      checked again (80 to 110 ms), the country copied as it is taken up (40 to 56 ms). Wanted: the part's compiled
      draft kept with the country for a company like one before, and the projection after an install reading again
      only the actors the installed modules can change; proved by test/country-kept and the start's play oracle
      | start2-1201, 1 Dec
    Status: duplicate of OR-7850 (31 Dec, register-1231), which asks the same start for less and is read by the gate
      each night (New life to first frame). It is not met: a life taken into a country kept in memory took 1.7 to 5.8
      s to begin on a busy machine today
    When: M22-beta, startup

  Scenario: The pure interpreter begins a world in microseconds, and parses a small module in under five milliseconds
    Spec: packages/kyr-lang/test/interpreter-start.test.ts
    In: the interpreter, headless
    Test: begins a world in microseconds
    Sources: OR-7494, the owner, 4 Dec: "the pure headless interpreter should start in microseconds, and the headless
      campaign in millis" (doc/architecture/audits/inner-loop-2026-12-04.md (archived: docs-compact-2026-12-28): about 4 µs, held under 50; a parse about
      0.4 ms, held under 5)

  Scenario: A tiny headless campaign starts again in a process in milliseconds
    Spec: test/small/tiny-costs.test.ts
    In: a tiny world, again in a process
    Test: starts on the kernel in milliseconds
    Sources: OR-7494 (about 25 ms on the kernel, held under 100)

  Scenario: The spec files that start a whole world are counted, and held to fall
    Spec: test/small/world-starters.test.ts
    In: the spec files that start a whole world
    Test: are no more than the count kept
    Sources: OR-7494, the owner, 4 Dec: "why so many tests would need the full power of the campaign"; 731 to 721,
      ten moved to fragments and the language's package (inner-loop-2026-12-04.md)

  Scenario: The spec files with no time kept are few, so that the push lane keeps only what is quick
    Spec: test/small/untimed-held.test.ts
    In: the spec files with no time kept
    Test: stay within the kept ceiling outside test/small and the packages
    Sources: OR-7494: 744 untimed specs, 87 over ten seconds, had grown the push lane to 85 CI-minutes against its 20
      kept; their times kept from run 47226956519 (scripts/timings-from-ci.ts)

  @OR-7495 @P1 @requirement
  Scenario: The whole-world specs left on the push lane moved down to fragments, a dozen a week
    Wanted: The 103 spec files on the push lane that still start a whole world (inner-loop-2026-12-04.md, its plan)
      moved to a fragment with its horizon or into their package where pure, each proving the same behaviour, broken
      and restored; content-specific ones (an adventure's own lines) to the adventure's specs, run by
      scripts/test-adventures.sh; test/world-starters.json lowered with each
    Status: open (4 Dec)
    How: the audit's plan, ordered by kept time; test/support/tiny.ts and Horizon
    Sources: OR-7494, the owner, 4 Dec
    When: M22-beta, instruments

  @OR-7496 @P1 @requirement
  Scenario: The night keeps the suite's times, so that a new spec never runs untimed for long
    Wanted: The nightly run writes the times of the specs it timed that have none (scripts/timings-from-ci.ts on its
      own run) as a pull request or a commit the lead lands, so that test/small/untimed-held never needs a hand
    Status: open (4 Dec)
    Sources: OR-7494: the times had last been kept by hand, and 744 specs had none
    When: M22-beta, instruments

  @OR-7494 @P1 @requirement
  Scenario: The inner loop fast at every layer: tests as low as they can go, run only when their package changes
    Wanted: CI's wall time is creeping up again: find whether loading campaigns is quadratic somewhere, and move
      tests as low as they can go: into a package, run only when something in it or its dependencies changes, the
      layers isolated. Testing, verifying, deploying, spinning up a case and running it fast at every layer: the
      headless interpreter starting in microseconds, a headless campaign in milliseconds, the browser in what it
      needs | the owner, 4 December ("inner loop performance has got to be absolutely optimized for us")
    Status: open (4 Dec)
    How: acceptance: CI's minutes a lane and the test files that start a world counted and held to fall; the
      interpreter's start and a fragment campaign's start measured in a ratchet

  @OR-7432 @P1 @requirement
  Scenario: The first country's contents drawn on first read, not at the start
    Wanted: Of 8,144 entities the golden walk's start writes into the world (2,803 facts, 1,949 items, 1,126
      passages, 765 places, 453 people, 373 scenery), its 58 turns name 441 (5%), and 448 of 453 people are made as
      creatures without being met. Drawing a settlement's people, the deep's levels below the first and the far sites
      when first read, as templates of the tree (OR-7431), would save by estimate 1 to 1.6 s of a warm 4.3 to 5.8 s
      start: Deem itself is 2 to 5% of the start, Kyr's parse, install and filled templates the rest. SP-02 and
      OR-2402 are the same case for countries beyond | the Deem clearing-house, 4 December (doc/architecture/audits/deem-content-2026-12-04.md (archived: docs-compact-2026-12-28))
    Status: open (4 Dec)
    How: measured by scripts/performance/deem-share.ts --reach; first proof a deep level drawn on first descent,
      the start's `world` and `install` stages falling by its share, the kept traces' play unchanged
    When: M22-beta, Instruments

  @OR-7439 @P3 @requirement
  Scenario: Deem.parse cached where the catalog is checked, Kyr template holes kept
    Wanted: The catalog's amounts are checked by Deem.parse uncached (src/rules/amounts.ts:17, 24;
      src/rules/stat-expressions.ts:17: 355 parses, about 50 ms of every start) where Amounts.parse caches; Kyr
      templates' holes are parsed cold at about 1 s with no parse store | the Deem clearing-house, 4 December (doc/architecture/audits/deem-content-2026-12-04.md (archived: docs-compact-2026-12-28))
    Status: open (4 Dec)
    How: through Amounts.parse; acceptance: the start's Deem.parse under 5 ms in deem-share.ts
    When: M22-beta, Instruments

  @OR-7711 @P1 @requirement
  Scenario: names each stage the start spent, with its milliseconds
    Spec: test/small/start-stages.test.ts
    In: the start broken down beside its headline
    Test: names each stage the start spent, with its milliseconds
    Wanted: The start reads 5.4 s to the first frame against a 1 s target; its breakdown (worker, world read, install,
      first question, first paint) is reported beside the headline, with staged targets (an acknowledgement under 100
      ms, the first question under 500 ms) | the sprint's intake, 6 December; the external recommendation report the
      lead took the same day
    Status: closed (7 Dec, start-1207): the quality gate's start line names its stages (the country drawn, the
      campaign composed, its installs, their binding), and two of them are ratchets of their own beside compile and
      bind (country 846 ms, compose 1793 ms locally); scripts/performance/start-stages.ts repeats the start in a
      process a run, median and p95 by stage (seven runs, warm: the country 707/716 ms, the campaign composed
      1739/1765 ms with its installs 796/819, bind 6, the first frame told 270/294, the first act 163/216; to the
      first frame 3213/3241 ms). No one stage is most of it: the composition outside its installs is some 0.9 s
      spread thin (the region's texts written then read again, the projection refreshed, the people placed)
    When: M22-beta, Instruments

  @OR-7712 @P1 @requirement
  Scenario: asks the engine for a new life's seed, and sets out in the country of that seed
    Spec: test/small/terminal-ahead.test.ts
    In: the terminal takes up the worlds made ahead
    Test: asks the engine for a new life's seed, and sets out in the country of that seed
    Wanted: Play starts from a prepared snapshot of the world, so that the first frame comes near its 1 s target | the
      sprint's intake, 6 December
    Status: closed (7 Dec, start-1207): the page took up the site's worlds made ahead already (OR-2711); the
      terminal's New Game, which drew every world ("Wait a moment: the world is being made"), now asks the engine
      for its seed and takes up a world of the pool made in the checkout (TerminalAhead:
      `bun scripts/site-snapshots.ts node_modules/.cache/kyrie-ahead`). Set out now at once to the first frame
      (start-stages.ts --title, one process a run): drawn 5020 ms p50, 7057 p95 (five runs); made ahead 932 ms p50,
      1001 p95 (seven runs). The remainder is OR-7774 (a life built in creation, or no pool made) and OR-7775 (the
      pool made without asking, and the title's start a ratchet)
    When: M22-beta, Instruments

  @OR-7774 @P1 @requirement
  Scenario: A life built in creation set out near a second
    Wanted: A life built step by step (or any start with no world made ahead) still draws and composes its world at
      Play, 3.2-3.6 s headless to the first frame: the reference country built once ahead, and at Play only the
      company, standing, origin and opening installed on a versioned prepared snapshot of it; distant placements and
      take-ups (OR-7702) deferred past the first frame | split from OR-7712, 7 December (start-1207)
    Spec: test/country-snapshot.test.ts
    In: a life begun into a country kept
    Test: is the same world, act by act, as one drawn whole
    Status: closed (9 Dec, snap-1209, by the lead; proved by test/country-snapshot.test.ts, "a life begun into a
      country kept"; first frame 3.31 s to 1.97 s kept, a cold start 3.60 s to 2.98 s; the sub-second target is
      OR-7850): the country a player's lives come into (CountryCache:
      the campaign before who comes, and the region's lines and files as written, CountryWritings) is kept on disk under the tree's content
      hash where a composition root gives a store (the terminal's play and New Game: TerminalAhead.countries;
      start-stages --countries), and each life installs only its company's part, start, origin and kits into a
      restored copy (7 installs, not 37). The same seed and choices give the same world: the golden walk's life begun
      into a country made for an elf ranger answers its first 30 lines with the cold start's every digest. A life
      named with no past reads only the origins the country offers (Creation.origins), not its protagonist's names:
      the unattributed half second was that reading (408 ms, now 138). Take-ups (OR-7702) already wait for the
      frames after the first (PlaySession.takeUp): the first frame needs none. Golden walk to the first frame
      (start-stages.ts, a process a run, three runs, p50): cold 3312 ms before, 2983 after (the quality gate's start,
      three runs); into a kept country 1973 ms. The sub-second remainder is OR-7850; the store's pruning OR-7851
    When: M22-beta, Instruments

  @OR-7850 @P1 @requirement
  Scenario: A life set out into a kept country to its first frame under a second
    Wanted: Into a country kept on disk the golden walk's life reaches its first frame in about 1.97 s (asking where
      it begins 138 ms, the country's drawing and writing taken up 390, composed 1059: the country restored and
      copied about 115, the company's part installed about 340, the last kit and settling about 220, the joined check
      130; the first frame told 274); the target is under 1 s | split from OR-7774, 9 December (snap-1209)
      Amended by the owner's ruling of 18 December (asks/2026-12-18-performance-direction.md (archived: docs-decisions-2026-12-28)): under 1 s stays the
      target, a direction and a forcing function, not this row's close; accepted when the dominant stage is deferred
      (what the one hex does not yet need, installed when it is), the start's fall measured on an equivalent workload
      (the quality gate's startSteady on CI, from 28 December; startRatio, 1363 at the open, before it) and the next target set from it. Exit condition 3 reads
      this row
    Status: open (28 Dec, opened again the day it was closed). start-1226 (26 Dec) takes work done twice out of a
      country drawn afresh and of its composing. Kyr is read in little more than half the time (a rule's spaces passed
      over as characters, an alternative entered only where its first word stands next); a file's values are taken from
      their lines and written and read once, and its parse is kept for every set of rules it is read beside (54 texts of
      72 KB parsed at a start of s0, from 65 of 174); an installed module's checks, dice and names are looked up, and
      copied only where they change; a first page makes the company's beginning once, from 65 times. Read by
      scripts/performance/fresh-start.ts rounds against c2080e4e41, one process each, the two trees in turn, five rounds,
      medians: s0's first frame 5185 -> 4284 ms and first act 5465 -> 4474, every round faster by 773 to 1032 at the
      frame; on a busier machine s0 5632 -> 4717 and 6063 -> 4894, a1 6000 -> 5273 and 7626 -> 7037 (four of a1's five
      rounds faster). A quieter hour's stages of s0: asking where it begins 273 -> 196, drawing the country 1758 -> 1403,
      composing the world 2628 -> 2172. Ten seeds' countries, worlds and first pages are the same by digest. The target
      is not met. What is left is spread: the largest single parts are the template declarations no other world has read
      (185 ms, 843 of them on s0) and the shared rules composed, checked and named again for each of 22 modules (100 to
      200). turn-1228 (28 Dec) takes two costs out of it: the
      generation setting's formulas are read ahead by the install (test/small/kept-formulas; 185 read by the grammar at a
      start, 132 ms, now 51, 24 ms), and the first aims read a town's rooms from the troubles drawn, not from its whole
      undertown written (test/small/first-aims-rooms; 33 ms a town, now under 1); and the setting's catalogs are
      checked by the specs and `kyrie validate`, not again as each life begins (test/small/content-valid; about 70 ms).
      On CI, on two runners of one speed (nightlies 51334549285 and 51346670379), the start into a kept country fell
      from 1345 to 1141 ms: drawing 254 to 215, who comes installed 589 to 542 (creatures 63 to 32). The start of a
      country drawn afresh did not move, 3443 and 3415 ms, startSteady 211 both times, so this row's fall is still to
      be shown there. Sampled (28 December), a drawn start has no one cut left in it: copying and writing out what is
      made (JSON, clones) is about a sixth of it, spread over dozens of callers at about 1% each, and no function of
      the game's own takes more than about 1% itself. Its fall is to come from making less, not from a faster part. What the one hex does not need is
      held back or comes in when it is come to, but the fall it was closed on was not the start's: startRatio, the start over a rehearsed
      fight, went from 1363 to about 704 as the fight grew slower with the SRD's spells (2.8 to 3.84 ms before noon of
      22 December, 3.6 to 7.46 after; OR-10492), while the start itself read 3353 to 3752 ms before and 3202 to 4959
      after, 42 to 46 of its own turns before and 43 to 54 after. The start is now read over a fixed reckoning the game
      cannot change (startSteady, scripts/quality/steady-reckoning.ts), its fall to be shown there. A kept country's
      first frame under 1 s is OR-10491's. (8 Dec, kept-1214:
      where it stands by stage, start-stages --countries, three runs a side, p50, main and the branch alternated at load 4.9-5.2: to the first frame 2411/2452 -> 1941/1929 ms). Done: the drawing kept
      beside the country (asking where it begins 156-161 -> 6-7); its kits' placing kept beside it (RegionHeld, the
      ledger made again in one pass: placed 249 -> 42-45); the country checked as it is kept, and who comes checked for
      what it adds where it is set among the country's (the joined check 153-217 -> 24). Remains, against the review's
      budget (2026-12-08-critical-path-review, Gate 3): the country's files written again for who comes 330 (budget
      with the restore 125: RegionWriter.write 90, WorldStart.begun 80, spread 55); the country restored and copied
      142; who comes installed 858-908 (budget 300: its modules loaded and compiled about 400, of it the shared rules
      validated again at each install about 120, OR-5411; the newcomers' creatures made 80; the last install
      projecting every actor again about 190, as the company's part adds remedies, and its rules settled about 100);
      the first frame told 318-358 (budget 250). The projection's share is not cut by a remedy-only re-reading: a
      country restored settled registers as projected the kits' actors, never projected before it was kept, so a
      narrower re-reading leaves their facts unwritten (tried: 3,100 facts fewer); first the country's projection kept
      as it stands at its keeping
    Note: what a fresh start is made of (28 Dec, speed-1228; scripts/performance/start-stages.ts, five runs on one
      machine, p50 and p95): asking where it begins 149 and 178 ms, the country drawn 962 and 1508, the world composed 1613
      and 2515, the first frame told 409 and 422: 3232 and 4593 to the first frame, 4452 and 6222 to a press made at
      once upon it (the first act 173, the take-up between them 1060). By part, on the golden walk's country: its writers
      360 to 400, its region drawn 100, its files and places read back and filed 270, its kits placed 75; twelve modules
      installed 740 to 790 (the region 285, the canon 140, the company 125); the campaign made 360 to 380 (358 creatures
      120, prepared 120 to 150, the town peopled 55, the joined check 44 to 51, which the page leaves until after its
      frame). One cut was left worth making: the places a kit is placed among are read from the lines that say a place or
      a way, not from all of a stock opening's (test/inn-count-held), 2972 to 2916 ms to the first frame, six runs a side
      in turn, the page and the world the same by digest. Deem copies its whole table of functions at every call a formula
      makes, 19,000 times a start; looked up instead, 2916 to 2876, which is a change to that package. The rest is flat.
      Of what is made, the first town holds a sixth: 1,329 of 8,352 entities, 459 of 1,167 rules, 149 of 358 creatures
      (s0 1,140 of 14,313; kite 1,237 of 13,609). Were all that grows with the country cut to the town's share, which is
      the most that rooms and countries written later could give (OR-11174), about 0.85 s would go, and the frame would
      come at 2.3 s. So no fresh start comes under a second by that alone; a world made ahead does (nightly 51989231327:
      `ahead` 651 ms, `aheadFirst` 907, against start 3722 and first 3866), and what is left to win is to
      have one made ahead for more of those who begin
    Note: a fresh start by what a player waits for (30 Dec, coldstart-1230; findings only). A life of a warrior alone, begun as the
      page begins one (what is near held through the first frame), a process each, six runs of two seeds in turn on a machine
      other builders shared; the middle, and the least and the most, in ms.
        asking where it begins        s0  254 (235 to 268)     kite  188 (171 to 216)
        the country drawn             s0 1241 (1088 to 1294)   kite 1066 (969 to 1195)
        the world composed            s0 2126 (1946 to 2596)   kite 1782 (1631 to 2210)
        the first frame told          s0  728 (674 to 840)     kite  695 (655 to 903)
        to the first frame            s0 4388 (3948 to 4934)   kite 3703 (3449 to 4472)
        what was held, taken up       s0 1294 (1159 to 1603)   kite 2538 (2337 to 3101)
        the first press itself        s0  175 (152 to 215)     kite  353 (327 to 420)
        first entry to a place held   s0  488 (433 to 554)     kite  798 (657 to 848)
      Composing is the largest part of the wait for a frame, near half of it, and drawing a little over a quarter. The press
      is not what costs: what is taken up behind the first frame is, seven times the press on both seeds, and a press made at
      once waits for it (one that stays on the road in goes before it: OR-9363). kite's is twice s0's, so it is by what stands near the
      company that this wait is set, and not by how large the country is. An entry into a place whose module was held (s0's
      inn, the first step; kite's barracks, the fourth) is a half to three quarters of a second where a step between places
      already in is 150 to 230 on kite, and the module's own installing is the least of it, 69 of 488 and 122 of 798: some
      120 and 240 are the whole take-up, and more than half is the frame after it, whose readings are of another module and
      are all worked out again. So two things are worth trying, in this order: to take up what is held a part at a time, so
      that a press waits for one part and not for all; and to carry the page's kept readings over a module that joins and
      touches none of what they read, which would serve the entry and the take-up alike. One seed more, a1, walked 150 steps
      with nothing left held, all of it taken up behind its first frame (3.3 to 4.0 s, two runs)
    Note: the first of those two tried, and not landed (30 Dec; the branch coldstart-1230-parts, 78cf775e68). A press waits
      only for the placements that bind the place it goes to, and the rest come after it, instead of a part at a time: one
      by one the parts cost about twice the whole (read on a busy machine). Through the page's own host, both commits in turn in one job on
      CI's runner (On demand 52821426259), six runs, the middle and the least and most, in ms.
        first step, pressed at once       s0 1025 (987 to 1162) -> 344 (321 to 357)     kite 2212 (2166 to 2300) -> 1903 (1876 to 1951)
        first step, a second after        s0  196 (174 to 227)  -> 207 (175 to 230)     kite 1210 (1153 to 1233) ->  883 (837 to 935)
        then into kite's barracks         at once 664 -> 149, with a second between 736 -> 238
        then into s0's inn                at once 419 -> 133, with a second between 437 -> 420
        kite's inn, the fourth at once    225 -> 930, its stories no longer made behind the first press
      Read before the rule was put right: on s0 the inn grumbles of whoever tolls the road out of town, and the band that
      does was not yet in, so the step to it now waits for all, and 133 is not to be had. The first steps need the same
      placements as when they were read. It is not landed since the golden walk's record is not byte for byte the one
      with all of it in (test/lazy-placements-s0): a creature's remedies are listed by the kinds of thing the world has
      declared, and fewer are declared yet; its faces and all the company could know were the same at every step. Left:
      that; test/journey-receipt, test/prepared-toward and test/placements-a1 to be run again on the branch; and the
      paintings of the raiders' camp and the college's rider, made after everyone else's there so that no story's
      face turns on them, which gives those few other faces in a new world
    Note: a company one way off a green has no story made for its first page (26 Dec, framed-1226;
      test/placements-a1). Of 14 seeds, a1, kite, a3 and orrery made six to nine there, for a way offered to the
      green; left out, nothing the page or the terminal says changed but the town's plan, which was laid out again round
      each. A town's own places are now laid first and a going-on's about them (PlanPlaces), so none moves as one is
      taken up, where 22 to 25 of 24 to 27 had; a few of the going-ons' ways are drawn longer for it. One process a start,
      the two sides in turn, five a side, medians to the first page: a1 7.1 -> 4.2 s, kite 7.2 -> 5.2, a3 10.5 -> 7.3 (a
      busier hour). Read with the press after it, OR-9363. A company that begins among them (iscoed) has eleven made
      before its page, eight of them because it stands there, as before
    Note: the drawn stories (28 Dec, gaps-1228; OR-10481): none is installed at the start now, each coming in by the
      command that comes to it. The start's fall is within the noise of six countries timed here, so it is CI's to say
    Note: lazy activation's third batch (19 Dec, lazy2-1219; design-lazy-activation.md): a kit placement's tellers wait
      apart from its body (Placement.tellers, a word LazyUnit; the raiders' two, 14 and 19 hexes, held and taken up at
      s5 and s4), and a placement held back contributes nothing (LazyProof.contributed, test/lazy-placements). The
      record after every command byte for byte main's over the golden walk lazy and whole and the lazy placements'
      fixture; the start within the noise (two word modules). Found: the howe's and the arcology's first-town hooks
      read their bodies' running state, so they can wait only until their first hook may fire (a time, not a place);
      every offered placement held through the first frame took 3410 -> 3103 ms warm and 6532 -> 5771 cold off the first
      frame but added 485 warm and 1221 cold to the first act in a client with no frames between (a projection per
      placement taken up), and moved the record's order (a placement taken up is appended to the world), so not landed.
      Next: take-up in the world's order, one projection per take-up, a placement due by its first hook's hour
    Note: lazy activation's fourth batch (19 Dec, takeup-1219; design-lazy-activation.md, 5 and 6): a placement taken
      up joins where the world installed whole holds it (JoinOrder, World.placed: its installation, declarations,
      people, creatures, facts and measures after what the world held at its slot), and placements taken up together
      are projected and settled once. The record after every command: the golden walk whole and the lazy placements'
      fixture byte for byte as before; the golden walk's life loses every order difference of its take-ups, and with
      its five near placements held at the start and taken up before its first command it is byte for byte the same
      life. Their take-up between frames 552 ms warm (807 before placing read by identity). A game opened again keeps no
      slots, so a world made ahead differs from the world drawn from its first take-up (test/start-snapshot-world red):
      not landable until slots are kept with a game. Holding every offered
      placement through the first frame was tried again (takeup-soon-1219): the quality job's start 4240 ms (main's
      nightlies 5161, 5497) and startRatio 1073 (1500, 1374; the baseline 1363), but fourteen specs red where the world
      is read before the first command (a first frame on the placement's green, the first hour's bands, the page and
      the terminal no longer alike, a world made ahead opened again without slots), so not landed. Next: slots kept
      with a game; a placement held through the first frame only where nothing before the first command reads it
    Note: lazy activation's fifth batch (19 Dec, takeup-1219; design-lazy-activation.md, 7 and 8): a game keeps where
      what it holds back joins (the save's joins: KeptJoins, WorldSlots), so a world made ahead, a country kept on disk
      or a game kept in the page takes it up where the game never kept would (the golden walk drawn and taken up from
      its world made ahead, all 58 lines the same digests). What is near is held through the first frame where a life
      asks it (Assembly.lazy 'frame': the page's lives and the terminal's; PlayTool's --frame, the quality gate's
      start): those the first frame reads taken up before it (PendingPlacements.framed), the rest by the session's own
      step, take-up:<ids>, in every client alike (PlaySession.soon: the page's host at once after the first frame, any
      other client before its first step), their people painted after everyone else; the golden walk so is the same
      life, its record byte for byte. The quality job's start 4386 and 5319 ms (main's nightlies 5161, 5497), its
      startRatio 1102 and 1139 (main's 1500, 1374; the baseline 1363), the first act 4485 and 5542 (5299, 5654); a world
      made ahead 385-411 to its first frame and 613-666 to its first act, as before. Locally, six a side interleaved,
      to the first frame 3263 -> 3036 ms warm and 6382 -> 5489 cold, the take-up between frames 595 and 1275. Its p95
      journey leg read 202 and 232 ms on CI against main's 62 and 110 (the baseline 91; locally the same as main's, by
      the walk's legs): not yet explained. Remains: a far placement's catch-up written where the world whole wrote it
      (the golden walk's command 59), and the instruments' lives held so too
    Note: lazy activation's sixth batch (19 Dec, cold-1219; design-lazy-activation.md, 9 to 11): the cold start
      measured by its parts (an empty parse store, as CI's): within the start an empty store's writes (some 3,200
      files, and the checks' table whole sixteen times) and installs the first frame never reads. Cut: the store
      written once writing rests or at exit (ChecksKept.rest, ParseStore.rest); the first town's goings-on and the
      raiders' hold and price wait through the first frame only (LazyUnit.frame), so the golden walk's life installs 10
      modules at its start, not 21; the terminal's play on a world named takes up a world made ahead. The record after
      every command byte for byte main's (the golden walk lazy, whole and --frame, the lazy fixture), the first twenty
      frames the same, LazyProof.contributed empty for what is held. The quality job, two pairs with main: to the first
      frame 3678 and 4035 ms (main's 4616, 4957), startRatio 1013 and 982 (1181, 1203; the baseline 1363), the first
      act 3788 and 4143 (4723, 5078). Remains: the country's own module (its writing and its install, about half the
      cold start) is one module the first frame stands in, and cannot wait unsplit
    Note: the start's measure read as the page ships it (19 Dec, split-1219; design-lazy-activation.md, 12 and 13):
      the quality gate's start and first act with the parses the page's build makes (ParsePack, made as the build
      makes it), the start with none and nothing parsed kept reported beside them (packless), never a gate. CI's
      quality job 49692412084: 4100 ms with the pack, 4670 without, in one job; locally from nothing parsed 4403-4475
      against 5264-5290. Its baseline is lowered from a green main run once landed. The country's own module measured
      by section (growth 22% of its text, tracts 14%, the deep 12%, none named by the first frame or act) and not yet
      split: its earlier lines name what later ones declare, the record reads its order, and a part does not yet join
      in its host's order (13's cut, in order)
    Note: measured by its six stages (9 Dec, coldstart-1209: start-stages.ts --kept, five runs, p50, local): to the
      first frame 1911 ms; the country restored 146, its drawing taken up 329, who comes installed 870 (its modules
      loaded and compiled 350, everyone projected 185, its people placed 107, its rules settled 92, their creatures 88,
      joined to the world 82, the rest 51), the joined check 24, settling 15, the first frame 329, outside them 202. The
      night's quality job prints the same table (an instrument, never a gate). The dominant stage is who comes
      installed, its load the first cut (OR-5411's shared rules validated again at each install)
    Note: measured again (10 Dec, start-1210, on e6ab179e8: start-stages.ts --kept, p50, local; warm: five runs a
      side twice; fresh parse store: three runs, one each): to the first frame warm 1608-1642 ms, fresh 1629/1879/2329;
      restore 121-125, drawing 276-280, who comes installed 729-755 (load 302-308, project 152-153, populate 77-81,
      rules settled 72-82, prepare 68-70, creatures 61-64, the rest 43-44), joined check 21, settle 12, first frame
      261-283, outside the six 174-183. Of the load, the company's part of the region (region-company) is about 200-235
      of the seven installs' 300, every one a compiled hit (CompiledModules): composing it 125-150 (its validation
      70-90, the host's header and the shared rules joined), drafted 30-40. Tried and taken back: checking only what an
      extension adds against its host's header (the header's entities not each again): 35 ms less by an instrument
      within the process, nothing by start-stages (load 303-316 against 308-310), so not landed. No one cut of a
      stage reaches the second: the next are the projection kept with the country (152), the country's writings
      shared as kept, not copied (CountryWritings.take and companyIds, about 100 of the drawing), and the region-company
      compose (about 130)
    Note: the two cheaper cuts (10 Dec, writings-1210; each by start-stages --kept, five runs, alternated with
      start-1210). The country's kept writings are not copied: CountryWritings.take copies a record of strings
      (shallow, no cost); its 32 ms are reading the kept files back from disk (JSON.parse), and companyIds' 23-32 are
      the town's workings generated whole to learn which rooms they hold (FirstAims.rooms, twice a start, 37 ms each).
      Cut: the rooms read once a start (FirstAims.rooms, kept on the region, not enumerable; equal to a fresh reading
      at every call of a kept start, 2 of 2): drawing 266/266 -> 251/245, to the first frame 1539/1567 ->
      1612/1544 (within the load's noise). The region-company compose is not the country's alone: its files are the
      company's lines (its contacts, approach, opening and home: RegionWriter.company), written for each life, so it is
      not kept with the country; what could be is its host's header and the shared rules' join, checked as the country
      is kept (a check of what the extension adds alone moved nothing: start-1210)
    Note: what the projection cut (152 ms) would take: the country's creature facts kept as projected when it is kept
      (CreatureFacts' projection of every actor, with the inputs it read: each actor's creatures, their conditions and
      gear, the remedies held), restored with it, and at the last install a re-projection of only the actors whose
      inputs the company's part changed or whom a remedy it adds helps; checked against a whole projection by a spec
      that compares every fact (the narrower re-reading tried before wrote 3,100 facts fewer, a country restored
      settled registering the kits' actors as projected though they never were)
    How: the country's writings for who comes taken up whole beside it (RegionWriter, WorldStart, spread); the
      shared rules validated once per content (OR-5411); the country's actors projected as it is kept, its projection's
      inputs kept with it, so that the last install reads again only those a remedy helps
    Note: the owner's order of 21 December (asks/2026-12-16-arch-review-and-hang.md, item 5), taken in turn (start-1221;
      design-lazy-activation.md, 14 to 17): 1 to 3 stand built (JoinOrder; one take-up a boundary, projected once, now
      held by test/lazy-placements, OR-9362); 7, the first frame and first act read together (OR-9361: the gate's
      atOnce, start-stages --frame, fresh-start); 4 built and refuted by the record oracle (OR-9360: the howe and the
      arcology held to their day, the first act pressed at once 3553 -> 3312 ms warm, interleaved quiet, but three
      commands' records differ from the walk installed whole, so not landed: branch start-1221-due). Quiet, warm, as
      the page begins a life (quickest of three interleaved): to the first frame 2494 ms, held through it 791, the
      first act after it 258, the first act pressed at once 3553
    Note: the later OR-9360 proof below supersedes the first experiment. The howe and arcology now wait.
      In r5, restoring the same prefix of a list once per opening reduced entries across distinct
      slot arrays from 801,043 to 349,932 on the golden start. Job 156756061628, test/start-snapshot-world
      and test/lazy-placements. See design-lazy-activation.md for the timing and limits.
      (31 Dec, plans-1230: a start drawn afresh, by its parts, each moment counted once, scripts/performance/stage-ledger.ts;
      means of three runs in ms, --frame, in Bun and not the page.) Modules read and compiled, kite 1194, s0 2104; the
      country written 872, 1392; the first frame drawn 807, 1027 (OR-14053); the country drawn and its kits placed 653,
      732; people made and facts projected 568, 757; joined, checked and settled 468, 538; the whole 4561, 6549. None can
      save a quarter. The compiling is mostly of the world's own modules; the authored files, the same in every life, are
      about 200 and 260 of it. The checks are put off in the page already. Of s0's writing about a quarter is its deep
      places (one profile), which might wait. Composing the country ahead saves nothing (OR-13898): the first frame of
      kite, medians of six, 4130 before and 4117 step by step, 4210 and 4346 with the whole composed first; s0 so, 7420
      and 8140
    When: M22-beta, Instruments

  @OR-10800 @P1 @requirement
  Scenario: A world drawn in the page comes to its first frame in a second and a half
    Wanted: A life made in creation has its world drawn in the page, and waits for it: 5998 ms from Play to the first
      frame on nightly 51427434995, 9453 on 51455836131, whose runner was 1.45 times slower; from a local file
      7.6 to 8.0 s and 11.1 to 12.0 (test/play-first-act-browser, the same two). Last read 7667 ms, on 51472553039, a
      runner 1.31 times slower than CI's usual. The target is 1500 (BRIEF §4, a
      direction and not the bar, DR-286). Its two largest parts: the country drawn, and drawn again for its texts,
      some 2.6 s; its people placed, 1.7 to 2.2 s. The opening's own first page stands over the wait | split from
      OR-1138 and OR-23, 28 December (speed-1228)
    Status: open (28 Dec)
    Note: held from growing by test/world-in-the-page-browser's `drawn` (test/world-in-the-page.json), which only falls
    Note: taken out of it already (speed-1228, 28 December): the parses it copies are copied by a plain copy (PlainCopy,
      packages/kyr-lang/test/plain-copy) and not by structuredClone, which had been a tenth of it, 900,000 objects; a module's file
      is copied once and not twice as its kinds are settled (ModuleBundle.own); and a declaration's names are read from
      where each list had come to (DeclarationSites.since). In V8, alternated pairs on one seed, the same world to the
      byte: some 6 parts in a hundred of its processor time in the quiet pairs, more in the noisy ones; and a headless
      start on s0 with nothing kept, three pairs, holds 241.7 MB at its end where it held 245. In the browser, their
      runners' speeds read out, some 5800 ms (51472553039, with them) against some 6500 and 6600 (51455836131 and
      51467401839, without): one run with them, so a gain likely and its size not yet known
    Note: where the time goes, one profile in V8 before those cuts (8.0 s of processor time on this machine): the
      country's texts written 2.0 s (its lines 1.0, its deep places 0.35, its files cut 0.18), its modules composed and
      checked 1.0, its files parsed 0.65, the memory given back 0.58, the first frame 0.49, the world begun 0.48, and
      no one function of the game's own above 3 parts in a hundred
    Note: read again by its parts in V8 with the site's parses given (28 Dec, speed-1229), a1 and kite, a world drawn and
      set out on at once, some 5.0 to 5.5 s of processor time on a machine 1.7 times slower than CI's: the country written
      1.2 s and its places and files filed 0.3, its modules loaded and bound 0.9, the campaign made and its people
      projected 0.9, the first page and its telling 1.1, the memory given back 0.35. Half a second of it, in every part, is
      the grammar, over some 960 short texts, of which two seeds share a half: a pack drawn from more seeds would hold
      more of them, for a tenth of a second at most. In Chromium, set out on after a second and a half on the title, six
      starts: 5.1 s at the median (4.5 to 9.5), from Play. No one part of it is to be left out: what is left is to write
      less of the country (OR-11174)
    Note: who waits for it (28 Dec, speed-1229). A life set out on at once on the site takes one of the worlds that the site's
      build made ahead, whose frame is there 0.15 s after Play, and one made in creation comes into its country kept. A
      world is drawn in the page for a people or a country asked for by name, on a site built without its worlds, and
      where the build has changed since the page was opened; and it is begun as the title is drawn, or as it is asked for
    Note: the country is written once and its count again (RegionUntold, 3 December), not twice whole: timed at the
      terminal on 28 December for s0, s4 and kite, on a busy machine, 2.3, 1.7 and 1.1 s and then 0.34, 0.34 and 0.57. Since
      26 December it is written once (OR-11296)
    Note: read by part, nothing mended (29 Dec, turn-time-1229): the golden walk's start as the gate takes it, with the
      page's parses, a process each, five runs on the owner's machine; each part's own time, its median in ms. Whole,
      3698 (3608 to 4441), and 2112 the second to fourth time in one process, so that some two parts in five are code
      met for the first time. The country drawn 1230 (written 761, laid out 243, the region 101, its kits 77, the rest
      48). Modules installed 934: three are 686 of it (the region 318, who comes into it 200, the canon 168), and the
      other nine 248 together, so that holding more stories back has little left to give. The campaign made of them 940
      (made 295, its 355 creatures 170, joined 148, the rest). The first frame 509, 281 of it the screen. In a profile some
      320 is checking declarations, within installs and the making, which the page puts off till its first frame has
      gone (OR-12320) and the gate's start does not: the gate reads the start as so much longer than a player's
    How: the first writing, by its largest parts; its people placed as they are come to; then what is left of the second
    When: M22-beta, Instruments

  @OR-10491 @P2 @requirement
  Scenario: A life set out into a kept country reaches its first frame in a second
    Wanted: Into a country kept on disk a life reaches its first frame in 1464 to 1489 ms on CI (28 December, runs
      51132170739 and 51141138104); the target is 1000. What is left of it is said by stage in OR-7850's status, the
      largest who comes installed (their modules compiled, their creatures made, every actor projected again) | split
      from OR-7850, 28 December
    Status: open (28 Dec)
    Note: seen again 26 Dec (rooms-1226) in a country kept in the process and not on disk: the copy a life is given holds
      nothing of its projection (Projection.forked, the country kept after its last module joined unprojected), so that
      all 415 actors of s0 and all 486 of a1 are read again for a second room, where the first read the 174 and 337 that
      came in; everyone's projection is 0.3 to 0.5 s of that room's 1.9 to 2.8
    When: M22-beta, after r5

  @OR-12120 @P2 @requirement
  Scenario: A room the same build wrote is opened again without its facts being worked out again
    Spec: test/room-settled.test.ts
    In: a room taken up again by the build that wrote it
    Test: has its facts as they were written, and is the same life as one whose facts were checked
    Wanted: A process begun again answers from a room kept on disk in 2.1 to 2.6 s, and about 1.0 s of it is the room
      restored (`rooms.ts --openings`, s0, a1, kite and iscoed). Over a third of that is every creature's facts worked out
      again to check the ones the same build wrote (CreatureFacts.saved). A room of the same build, known to be as it was
      written, is taken as settled: some 0.35 to 0.4 s less, by the profile and not yet tried | OR-11899's reading, 26
      December
    Status: closed (26 Dec, settled-1226): a room's facts are taken as they were written where three things hold, and in
      any other case are worked out again of its creatures and refused where they are not the same, as before.
      The build is the one that wrote it (PlayRecord.build, one hash of the engine, the language, the rules and all the
      data but the paintings and the sources the catalog is made from): any other rule or datum is another build. The room
      is as it was written: its file begins with the digest of the rest, and its country and what was installed there are
      known by theirs. And the facts were settled then: each time a room is written its game is asked whether everyone's
      are what their creatures project (Campaign.settled), and the digest is written only where they are.
      Measured by a process begun again on each room, five runs a side after one uncounted, sides in turn, load 9 to 11,
      medians on s0, a1, kite and iscoed. The facts: 302, 354, 387 and 259 ms -> 11, 24, 18 and 10. The country's digest,
      which each read had worked out twice: 137, 150, 157 and 88 -> 59, 74, 78 and 41. The room answered, whole: 1862,
      2188, 2203 and 1743 -> 1487, 1726, 1629 and 1355; and the first press after it 1104, 921, 1066 and 741 -> 986, 798,
      823 and 722. The ranges of these last two overlap, those of the parts do not
    How: the same acts of every kind on both sides, 158 over the four seeds: the same digest after each, the facts found
      settled at each, and a projection of everyone afresh the same each time (Projection.against). Asking costs 0.1 ms a
      command and the digest 2 to 3. A checked room is taken as settled too once its facts are found the same, so that the
      first act after does not project everyone again. test/room-settled holds a room changed on the disk refused, and one
      another build wrote checked, whatever it says of itself
    When: M22-beta, Instruments

  @OR-12123 @P3 @requirement
  Scenario: A room is opened again without a quarter of a second going to its strings
    Wanted: Every string of a room read back is made one with its likes before the game is made of it (SharedStrings,
      OR-10681): 208, 234, 254 and 141 ms of a restart on s0, a1, kite and iscoed (medians of five, OR-12120's), now the
      largest part of the restore. Nothing before the first press asks for it, and it is for memory alone: with it a room
      holds 104, 128, 129 and 93 MB, and without it 108, 132, 133 and 96 (medians of three, after a collection), so that it
      buys 3 to 4 MB | settled-1226, 26 December
    Status: open (26 Dec)
    How: not begun. To be chosen between: left out where one room is taken up, if 3 to 4 MB in 130 is not worth it; or done
      for the room's own file alone, its country being shared by every room opened in it. Acceptance: a restart shorter by
      what it saves on the same seeds, the game the same byte for byte, and the memory of one room and of several said
    Note: a start made ahead, its facts kept apart with each name once, is no longer gone through (OR-13480): 2.2 MB
      in the 94 a first page of pufopude holds, for a third of its taking up. A room's own file still is
    When: M22-beta, Instruments

  @OR-12124 @P3 @requirement
  Scenario: The first page after a restart is told as quickly as one told later
    Wanted: The first frame told to a room by a process begun again is the largest part of its answer: 743, 973, 897 and
      882 ms on s0, a1, kite and iscoed (medians of five, OR-12120's), of 1.4 to 1.7 s. About half of it is the screen
      made (ScreenModel: 417 to 598 ms in twelve readings of 776 to 1391), then the glance and what may be done. About
      half is the process's own first time: the same room taken up a fourth time in one process is told in 429 to 674 ms,
      where its first was 807 to 1254 (medians of three, another run) | settled-1226, 26 December
    Status: open (26 Dec)
    How: not begun. What is slow of the first time is not yet known by its parts (code run cold, or tables made once), and
      is to be profiled before anything is built. A start made ahead keeps its forecasts and paintings beside it
      (StartSnapshots), and a room keeps neither. Acceptance: the first frame after a restart shorter on the same seeds, the
      same frame word for word
    When: M22-beta, Instruments

  @OR-9360 @P2 @requirement
  Scenario: A near placement waits past the first act to the day its first hook may fire, its record the same
    Spec: test/lazy-placements-s0.test.ts
    In: the golden walk held back and whole
    Test: holds what is near through the first frame, and is the same life
    Wanted: The owner's review of 21 December, item 5.4 (declared time-based activation for early hooks): a near
      placement held through the first frame waits on past the first act until the day its first hook in the first
      town may fire nears, or a place it binds is where the company stands or an offered act goes, and the life's
      record is byte for byte the walk installed whole | start-1221, 21 Dec
    Status: closed (21 Dec, takeup-1221; design-lazy-activation.md 15 and 20). Refuted first (start-1221-due): three
      commands' records differed from the walk installed whole, the arcology's mirror unwithheld far off as the torch
      was lit (command 0) and the recruit Dai proficient in every item kind of the world (commands 4 and 11). The
      precondition: proficient said of the kinds a member carries, the mirror withheld only where the company stands at
      its ring (every world's record moved once, the kept trace re-pinned: it comes where it came). Then the howe (day
      2) and the arcology (day 3) declared due (ScenarioManifest.due), taken up between frames as the page takes them up,
      or by the session's own step before the next where nothing took them up between (the runner, the terminal). The
      golden walk's record in all four ways (whole, lazy, held through the frame as the runner and as the page play it)
      differs from the walk installed whole only where far placements' catch-up writes (lines 36, 37, 46, 47 and 51
      from 0, as before). Against main, interleaved, warm, quickest of three: taken up between frames 1210 -> 680 ms,
      the first act pressed at once 4390 -> 3808 (the walk whole 3400-3531)
    When: M22-beta, Instruments

  @OR-9363 @P1 @requirement
  Scenario: What the page holds through the first frame costs a press at once less than it saves the frame
    Wanted: Read together (OR-9361), holding what is near through the first frame is a slower first act for a press at
      once: the first frame earlier by about half a second, the first act later by as much, since taking up the held
      placements between frames costs nearly twice what installing them whole within the start did. The owner's review
      of 21 December, item 5.7: "A faster frame followed by a slower first act is not a gain" | start-1221, 21 Dec
    Status: open (21 Dec, start-1221, measured, quickest of three, a process a start, PlayTool's --frame against none).
      The golden walk, warm: to the first frame 3010 -> 2473 ms, to the first act pressed at once 3168 -> 3684 (the
      take-up 925-1104). s0 drawn fresh (fresh-start.ts, the census store): to the first frame 4633 -> 4074, the first
      act 4829 -> 5190 (the take-up 922-969). Within the take-up, the twenty modules' installs 780-1350 against 600-770
      within the start, JoinOrder's placing 170-250 (its lists 104-130, World.placed 50-100) and a second projection and
      settling 90-110; the start saves less than the installs it holds (470-540)
    How: the take-up made as cheap as the installs it holds: the join placed once a take-up, not once a module
      (JoinOrder, WorldPlacing), the facts written since read from the fork's own writes rather than every name's
      facts; then what a held placement costs at the start besides (its files read, its slot kept, its people
      painted apart) measured by part. Until the take-up costs less than the frame saves, the gate's atOnce and the
      health page say so
    Note: cut in part (takeup-1221, design-lazy-activation.md 18 and 19; the record of every command byte for byte as
      before, whole, lazy and held through the frame). A reordered list keeps its index (KeyedList.moved); what
      JoinOrder reads kept from one placement to the next (JoinLookups); the facts a placement writes read from what was
      written over the base its world shares (SharedFacts.written). Interleaved, warm, quickest of four: JoinOrder's
      placing 160 -> 133 ms, prepare 85 -> 59, the take-up 881 -> 874, the first act pressed at once 3520 -> 3479 (the
      walk whole 3139-3170). Still open: the placing writes every list and name a module touches afresh, twenty times a
      take-up. The health page's condition 3 reads atOnce beside the first act, against its 1.5 s
    Note: a company one way off a green (26 Dec, framed-1226): nothing made before its first page, and what is held and
      what is due already taken up as one batch after it (PlaySession.soon), where there had been one before the page and
      one at the press. The page and an hour waited at once, together, five a side: a1 8.3 -> 6.8 s, kite 8.5 -> 7.7, a3
      12.3 -> 12.1, which is nothing. The press alone is later, 1.1 to 2.1 s -> 2.5 to 4.5. Made in two batches where the
      company begins among them (iscoed), the two together had cost 0.5 to 0.7 s more, so there it is one, as before
      The batch is the same whoever asks for it: a journey set out on before the page had come to it left out what was
      due, and what is seen from the green was not learned there (test/journey-receipt and prepared-toward, on kite)
    Note: a press that stays goes before the batch (26 Dec, press-1226; test/placements-a1): an act done where the
      company stands, with none of what is held there, in the life's first hour (PendingPlacements.first); and turning
      to someone, taking leave of them, or taking up an aim, the commonest first press, which change nothing of the
      world (an aim taken up on nine lives in seven worlds, answered in 70 to 114 ms: the world a watch after the batch
      the same in all nine, the page in eight; the ninth's plan of the town lacks its circus until the batch is in, as
      the first page's own does). Through the
      page's own host, a life a process, the two sides in turn, medians of four, the machine busy (load 8 to 18): a
      word to whoever is on the road, pressed half a second after the first page, a1 3.0 -> 0.29 s, kite 2.8 -> 0.21,
      a3 2.6 -> 0.21, s0 0.58 -> 0.51 (its batch is all but done by then); at once after it, a1 3.6 -> 0.55; a second
      press straight after the first is answered in 0.13 -> 0.18. Every such row and pairs of them, over nine lives, 268
      runs: every page, and the world a watch later, as with the batch first. The way into the green waits as before (a1
      4.6 and 3.5 s, their ranges one), and so does any other way: who is met on it before the town's people are in the
      world changes face as they come. Still open for those, and so is the batch's own cost. The page had heard no press
      while it made a batch, whose installs never turned the worker's loop; it does so now between two modules of this
      one. What is come near later (EngineTakeUp.run: four times on the golden walk, 470 to 990 ms each) still heard a
      press only at its end, though it is asked at every module whether to give up
    Note: what is come near hears a press as well (27 Dec, turn-1227; test/small/read-ahead-yields, test/lazy-placements):
      a turn of the worker's loop before each of its modules, and before each part of what the last is followed by, in
      this batch too: everyone projected, the world settled, the watches they waited run through (test/placements-a1:
      given up before any of the three, the same game). What the next page reads is worked out in more steps, a
      forecast's fights stop at eight milliseconds and not at three fights, and a world new to keep has its differences
      found in a turn of their own. The longest that a press made while the player reads would have waited, over six
      ways, four runs a side taken in turn, the machine busy: a1 132 -> 88 ms at the median way and 210 to 251 -> 96 to
      186 at the worst, kite 152 -> 94 and 198 to 394 -> 106 to 336; after the first page the longest is as it was,
      300 to 560 and 240 to 470, one module's install or everyone's projection. Still open for the way into the green
      and for the batch's own cost
    When: M22-beta, Instruments

  Scenario: A press that stays on the road in is answered before the first town's stories are made
    Spec: test/placements-a1.test.ts
    In: the first page of a life in a1
    Test: answers such a press first on the page, and begins them again after it
    Sources: OR-9363, whose way into the town is still to be made as quick

  @OR-12320 @P1 @requirement
  Scenario: A new life is checked after its first page, not before it
    Spec: test/small/checks-after-frame.test.ts
    In: the checks of a life begun in the page
    Test: are none before its first frame, nor as its stories are taken up, and all made after
    Wanted: A world's declarations are checked as it is made, each module and then the whole, and a check says only
      yes or no: no page and no act reads one, and a new life's first page waited 434 ms (297 to 837) for them | the
      owner's review of 26 December (asks/2026-12-26-first-frame-demand.md; DR-475), frame-1226
    Status: closed (26 Dec, frame-1226): the page's worker asks that a life's checks wait (EngineStarts.owes,
      OwedChecks); they are made last of the work done while the player reads, a module at a time, a press heard
      between them. The same checks, in their order and words. One that fails is counted for the census and /health,
      whose smoke is red by it, and thrown under a spec. A spec's, a gate's and the terminal's lives are checked
      first, as before. Through the page's own host, a life a process, the two sides in turn, twenty starts a side,
      load 4 to 12, medians: a1 4437 ms to 3983, kite 4506 to 4074, s0 4928 to 4527, a new prince 5361 to 4794; pair
      by pair 486 ms sooner, and sooner in 74 of the 80 pairs. A press that goes before the held stories (an hour
      waited), at once: 156 to 142, 131 to 145, 158 to 178, 151 to 151; half a second later 202 to 210, 216 to 233,
      370 to 379, 399 to 419. One that may not (the way into the town), at once: 3887 to 3692, 3623 to 3371, 1010 to
      943, 1209 to 938; half a second later 2621 to 2646, 2422 to 2285, 691 to 470, 631 to 455. The first ten pages
      and the game's digest are the same over seven lives, pressed on at once and at rest
    When: M22-beta, Instruments

  @OR-12322 @P3 @direction
  Scenario: The country far from the first town is made after a new life's first page
    Wanted: The country's own module is written, parsed and installed whole before the first page, which reads the far
      parts of it only as a map and as lists | the lead's ask after OR-12320, under the owner's review of 26 December
      (asks/2026-12-26-first-frame-demand.md; DR-475), country-1227
    Status: deferred (27 Dec, country-1227): tried by hand and not built (design-lazy-activation.md, 24). The bar was
      300 ms or more off the first frame at the median and no press median over 50 ms worse. With the growth and the
      open country over 5 hexes from the first town joined after the frame: 245 ms sooner (69 to 1344, 8 pairs over a1,
      kite, s0 and a new prince). The join is one pass of 201 to 567 ms, which the way into the town would wait for if
      it were made with the held stories; made after them, kite's pages change when pressed on at once (a portrait, and
      a mark on the map). At rest the world is the same, fact for fact, in another order. The way into the town pressed
      at once was timed in 4 pairs and the other presses not at all
    How: a slot in the world's order for a part under its host, paintings shared among people not yet made, the map's
      far marks drawn before their stretches, and a join in more than one step

  @OR-9361 @P1 @requirement
  Scenario: The first frame and the first act are read together
    Spec: test/small/start-together.test.ts
    In: the first frame and the first act, read together
    Test: charges the act pressed at once with what was held through the frame
    Wanted: The owner's review of 21 December, item 5.7: "Measure first frame and first act together. A faster frame
      followed by a slower first act is not a gain." The gate's first act left what the world held through the first
      frame to the reading between (some 0.8 s warm), which a press at once waits for | start-1221, 21 Dec
    Status: closed (21 Dec, start-1221): the experience gate reads atOnce beside start and first (the start, what was
      held taken up, the first act: StartTogether), held from its first CI baseline, the health page against the first
      act's 1.5 s; start-stages --frame and fresh-start read the first frame and the first act in one process. Warm,
      quiet, locally: first frame 2494 ms, first 2752, atOnce 3553
    When: M22-beta, Instruments

  @OR-9362 @P1 @requirement
  Scenario: Placements due at one boundary are taken up as one batch, projected once
    Spec: test/lazy-placements.test.ts
    In: a placement held back until it is neared
    Test: taken up between frames by a step of its own, is what the world whole holds, and replays so
    Wanted: The owner's review of 21 December, items 5.2 and 5.3 (batch all placements due at the same boundary;
      project once after the batch), held by a spec: built on 19 December (takeup-1219), held by none | start-1221
    Status: closed (21 Dec, start-1221): every take-up between frames in the lazy fixture projects everyone once
      (Costs' project), one of them several placements at once; the golden walk's first take-up, twenty modules,
      one projection
    When: M22-beta, Instruments

  @OR-8417 @P2 @requirement
  Scenario: A kept start's creature facts held to a whole projection of its world
    Spec: test/country-snapshot.test.ts
    In: a life begun into a country kept
    Test: is the same world, act by act, as one drawn whole
    Sources: OR-7850's projection cut (the coordinator's round 23, 10 December)
    Status: closed (10 Dec, projected-1210): at the first frame of a life drawn whole, of the life that kept the
      country and of one begun into it, every actor projected afresh changes nothing of the world (Projection.
      against: none missing, none extra, the world as it is); it failed the relief-only re-reading below before
      the country was kept projected, 2,743 facts missing (able(arcology__ass) …), as the row's narrower attempt had
    When: M22-beta, Instruments

  @OR-8418 @P2 @requirement
  Scenario: A remedy a company brings re-reads only what relieves whom it helps
    Spec: test/country-snapshot.test.ts
    In: a life begun into a country kept
    Test: is the same world, act by act, as one drawn whole
    Sources: OR-7850's projection cut (the coordinator's round 23, 10 December)
    Status: closed (10 Dec, projected-1210): at a kept start's last install 232 of the country's 315 actors were read
      again whole for one reason, an elixir of strength and a fireproof salve in the company's part, remedies that would
      help anyone (Redeclared.relieved); for those, only what relieves them is read again (CreatureFacts' relieving,
      all a whole projection changes of them, in its order). The country is kept with the actors its projection had
      read (CountryCache: projected), and restored settled as to those alone (Projection.settled), so that its kits'
      people, joined unprojected, are read whole as the life begun whole reads them: a country kept projected whole
      instead had kept the same facts in another order (test/country-kept, test/country-lives: the save byte for byte),
      and one restored as all read had left 2,743 facts unwritten (OR-8417). start-stages --kept, five runs,
      alternated with writings-1210: project 148/158 -> 122/122 ms, who comes installed 707/697 -> 685/676, to the
      first frame 1546/1537 -> 1502/1504
    When: M22-beta, Instruments

  @OR-7851 @P3 @requirement
  Scenario: The countries kept on disk let go when the tree moves on
    Wanted: Each country kept is some 1.7 MB (the campaign and the region's writings, gzipped) under the tree's content
      hash, and every edit to src or data keys them afresh, so node_modules/.cache/kyrie-snapshots only grows; those of
      another content hash should be let go | split from OR-7774, 9 December (snap-1209)
    Status: open (9 Dec, snap-1209)
    How: StartSnapshotFiles prunes files whose content prefix is not the tree's when it opens, past a few
    When: M22-beta, Instruments

  @OR-7775 @P2 @requirement
  Scenario: The worlds made ahead without asking, and the title's start held
    Wanted: The terminal's worlds made ahead are made only when someone runs site-snapshots (28 s, once for each
      state of the tree); they should be made without asking (after install, or in the idle time of a session), and
      the title's Set out now to its first frame from them a quality ratchet beside start and ahead | split from
      OR-7712, 7 December (start-1207)
    Status: open (7 Dec, start-1207)
    How: start-stages.ts --title's reading taken by the quality gate where the pool is made
    When: M22-beta, Instruments

  Scenario: is open on the disk before any bundle is read
    Spec: test/small/parse-store-opened.test.ts
    In: the parse store, where the engine is hosted
    Test: is open on the disk before any bundle is read
    Sources: the r3 brief, 7 December ("why every fresh process re-parses about 1.4 s"): a fresh start's first frame
      8.2–8.5 s without the store, 4.1–4.2 s with it warm, 162 texts parsed to none

  @OR-7969 @P2 @direction
  Scenario: The conformed module kept on disk as a bound artifact, by a narrow key
    Wanted: The parse store keeps a conformed (silver) module, not an ordinary Module wearing a brand: keyed by its
      source or declared values' hash, the grammar and compiler's version, the vocabulary's edition and the identities
      of what it imports, so that an edit to an unrelated catalog or to application code reads nothing afresh (today
      the store's version hashes all of kyr-lang, src/information, src/canon and data/catalog) | the owner, 7 December
      (asks/2026-12-07-maturity-path.md (archived: docs-decisions-2026-12-28), §4B)
    Status: open (7 Dec)
    How: after OR-7968 gives silver its bound identities; the store's key named from them, proved by a catalog edit
      that reads none of the shared rules again
    When: M22-beta, Instruments

  @OR-10400 @P1 @requirement
  Scenario: The first frame of a world made ahead is the engine's own, told once and kept beside its start
    Spec: test/first-kept.test.ts
    In: the first frame kept beside a world made ahead
    Test: is kept for every seed of the pool
    Sources: OR-23, OR-1138 and OR-7110 (r5's fourth critical-path step, 28 December)
    Status: closed (28 Dec, start-1228): scripts/site-snapshots asks the engine's host what Set out now asks for each
      seed and keeps its answers (FirstKept, about 140 KB a frame); the page names the seed from the site's index and
      draws them at the press (KeptStart), the worker asked the same behind it, and its own frame, held equal, changes
      nothing drawn. For every seed, its opening apart or not, the kept frame is the one the engine tells in a process
      of its own. Another content hash, seed, or anything the address asks takes the way before it
    When: M22-beta, Instruments

  Scenario: A press on the first frame before the engine is ready is held, and answered by the engine in order
    Spec: test/small/kept-start.test.ts
    In: a press on it before the engine is ready
    Test: is asked of the engine after its start, in order, and answered by it
    Sources: OR-10400
    When: M22-beta, Instruments

  @OR-13225 @P1 @requirement
  Scenario: The first press on a kept frame waits for nothing that neither its start nor itself reads
    Spec: test/small/read-when-idle.test.ts
    In: the catalog's abilities, found sound as the engine was built
    Test: are those the build lowered, the same to the letter, and no rule is read for them or for a vocabulary
    Sources: the coordinator, 28 December: the browser lane's `ahead` answered its first press in 1,432, 1,465, 1,528
      and 1,562 ms on runners of usual speed, against 1,500, so that a nightly was red about every second night
    Status: closed (28 Dec, firstpress-1231): between Play and that press the worker had fetched the start, 19 MB, once
      it had begun and heard which seed; made the life's own page, answered to nobody; read the rules and their parses,
      which only a world drawn asks; lowered the catalog's 760 abilities and looked each over; written every fact of the
      world twice and looked up every name in each; and read what falls to a band's fall. The page fetches the start as
      it names the seed and hands it over (SiteSnapshots.given); a start's facts are written once, apart from its save
      (KeptFacts), 12.8 MB; the build lowers the abilities (WorkerAbilities); the rest waits until the engine has been
      asked nothing for two seconds (EngineLull), or until the player reads. The kept frame is still held the same as
      the engine's own. The spec's own line, main (cf9f29c68f) and this by turns on one busy machine, the median: 3,193
      ms then 2,359, eight of each; a new world unkept, four of each, 4,013 then 2,792; and one that no site made ahead,
      drawn in the page, no slower: sixteen of each, 13,117 then 12,288, the quickest 7,213 and 7,169
    When: M22-beta, Instruments

  Scenario: The start is fetched by the page while its engine's script is read
    Spec: test/small/kept-start.test.ts
    In: the start a kept first frame is of
    Test: is read by the worker from what it was handed, and fetched there only where that did not come
    Sources: OR-13225
    When: M22-beta, Instruments

  @OR-13681 @P2 @requirement
  Scenario: A start made ready has its first page told before it is asked for
    Wanted: Set out on once the country had been drawn while the title was read, a life came to its first page in 0.35 s on the night's runner until 28 December and in 0.7 s after it: a village now has places to set out for on that page, and the ways to them were searched from nothing at the press | the browser lane's own timings read over the revision (PLAY … warm), 30 December
    Spec: test/set-out-ready.test.ts
    In: a life made by the engine, set out on
    Test: is the very game a cold set-out with the same choices makes, though made ready while it was chosen
    Status: closed (30 Dec, nights-1230): the first page of a start made ready is told once before it is asked for, while the title or creation is read (EngineStarts.look), its ways and places to set out for with it, and none of its parts is worked out at the press; the game and the page are a cold start's to the letter. On this machine the engine's answer to Set out now took 310 ms before, 160 on 28 December and 44 now, by three rounds in turn
    When: M22-beta, Instruments

  @OR-13480 @P1 @requirement
  Scenario: The first press on a kept frame waits for no fight fought again
    Spec: test/small/start-snapshots.test.ts
    In: a start made ahead
    Test: brings with it the fights already reckoned and who hangs in which painting
    Sources: OR-13225, OR-11262; the coordinator, 29 December: the browser lane's `ahead` answered its first press in
      1,733 ms, 1,617 as on a usual runner, against 1,500, and was red the night before as well
    Status: closed (29 Dec, press-1229): the wait was read by its layers. Two of them had nothing to do with the
      runner. A start kept its forecasts told whole and not the verdicts a page asks in their place since OR-13453, so
      that the first page's fights, 84 of them on pufopude, were fought out again behind the press: every answer is
      kept now, whatever was asked, and none is fought. And the engine's script, 33 MB, is read whole by the browser
      before the worker answers anything, 0.48 s here, of which the last 0.2 to 0.3 fell after Play: its data is given
      as JSON to parse, its files as plain strings, and no letter past ASCII stands in it, 0.30 s. Three smaller:
      DEEM's grammar and the Atlas were read from their texts by every worker and page as it began; a start's strings
      were gone through to be held once, for 2.2 MB in 94; and a start was held at two bytes a letter. What is left is
      the world taken up, its first page told and the walk itself, no part of it a tenth of the whole. The press is a
      walk out to the green since the village opens on it, where it had been the following of a mark: 360 ms in the
      worker against 60. Main and this by turns in one browser, twelve of each, the machine busy: the worker's own
      time to the press answered 2,936 ms then 2,214 (medians), the press answered 2,073 then 1,601, the quickest
      1,784 and 1,413
    When: M22-beta, Instruments

  Scenario: A script of the site reads no text as it begins
    Spec: test/small/engine-prebuilt.test.ts
    In: the engine as the site builds it
    Test: gives the browser's scripts DEEM's grammar made, and none makes it of its source
    Sources: OR-13480
    When: M22-beta, Instruments

  Scenario: The engine's script and the authored files' beside it are written in ASCII alone
    Spec: test/small/engine-prebuilt.test.ts
    In: the engine as the site builds it
    Test: writes every letter past ASCII by its number, in the engine's script and in the authored files' beside it
    Sources: OR-13480
    When: M22-beta, Instruments

  @OR-13481 @P2 @requirement
  Scenario: The authored files' texts are no part of what a new life waits to have read
    Spec: test/small/texts-apart.test.ts
    In: the authored files' texts, apart from the engine's script
    Test: are no part of what the engine is built of
    Status: closed (29 Dec, texts-apart-1229): the texts of the 2,382 authored files are a script of their own beside
      the engine's (AuthoredTexts), named by the stamp of the engine built with them, so that no other build's are
      ever read. They are fetched once the engine has been asked nothing for a while and is answering nothing
      (EngineLull), or at once where a world is to be drawn or a text is asked for; a page opened from its file reads
      both in. The engine's script is 13.95 MB from 35.17, and 3.06 from 8.33 compressed; what a page fetches before
      the first press on a world made ahead is answered is 7.4 MB from 12.7. Old and new by turns in Chromium, three
      runs of each, medians, the machine at other work: the worker's first answer 399 ms from 579 at 1280, and 1,706
      from 2,549 at 390 with the renderer at a quarter of its speed. Play to that press answered, at 390 and that
      speed: 6.9 s from 12.3 over ten megabits a second; from this machine's own disk 6.4 from 8.2, one of the new
      three 12.4. At 1280 from its disk no difference is to be seen (1,655 and 1,580 ms, within the spread of the
      runs). None of the 63 first presses tried on three worlds of the pool asks for the texts. A world drawn waits
      for them and is the same, and so is a life made at creation (test/engine-ahead, whose walks begin without them)
    When: M22-beta, Instruments

  Scenario: No reading of an authored file fails because the texts are not in
    Spec: test/small/texts-apart.test.ts
    In: the authored files' texts, apart from the engine's script
    Test: are fetched again where a fetch failed or brought something else, and no reading fails by it
    Sources: OR-13481
    When: M22-beta, Instruments

  Scenario: A press does not wait on texts asked for by what is taken up while the player reads
    Spec: test/small/texts-apart.test.ts
    In: the authored files' texts, apart from the engine's script
    Test: are not asked for by what is taken up while the player reads, which is left until they are in
    Sources: OR-13481
    When: M22-beta, Instruments

  @OR-13485 @P2 @requirement
  Scenario: A life begun cold in Safari is answered in a few seconds, as the site is served
    Wanted: The nightly's WebKit lane read 14.2 to 15.1 s from Play to the first frame, cold, where Chrome read 7.7 to
      12.5: the page was opened from its file. Whether a player in Safari waits so on the served site | the
      coordinator, 29 December
    Spec: test/world-in-the-page-browser.test.ts
    In: A new world in the page
    Test: ahead
    Status: closed (29 Dec, safari-1229): no. Over http, nothing cached, on CI in WebKit and in Chrome (medians of
      four, runs 52532952475 and 52529727598): the title drawn in 1,048 ms and 710, the first page 217 ms after Play
      and 88, and the first press on it, made at once, answered in 2,123 ms and 1,529 (3,307 on a second runner half
      as slow again, run 52539918760); with no first page kept, 2,758 and 2,110; a world drawn in the page, 10,191 and
      7,425 (OR-10800). A page opened from its file takes no world made ahead, so that it drew one, 14 s of it: the
      worker, its script and the first country 3.3 s; a start made ahead for the title 5.3 s; the entry's own 5.5 s.
      The WebKit lane now opens the page as the site is served, its times held by baselines of their own
      (test/world-in-the-page.json, webkit)
    Note: in those 5.3 s the worker was busy with the start made ahead while the entry pressed waited behind it. Over
      http on a slow device it may be the same wait, where a world is drawn
    Note: Chrome's first press is held to 1,500 ms from Play, as on CI's usual runner; Safari's is 1,651 and 1,715,
      held by its baseline and not by that bar, which it has yet to meet (DR-286)
    When: M22-beta, Instruments

  Scenario: A start's facts are written once and read back once
    Spec: test/small/start-snapshots.test.ts
    In: a start made ahead
    Test: holds each of its facts written once, and read back once, the game kept to the byte
    Sources: OR-13225
    When: M22-beta, Instruments

  @OR-8385 @P1 @requirement
  Scenario: A life made at creation for a seed made ahead comes into its kept country, never drawn again
    Spec: test/engine-ahead.test.ts
    In: the page's Set out now on a world made ahead
    Test: brings a life made at creation into the seed's country kept, its first frame the same
    Sources: OR-7110 and OR-1138 (the page's start two to four times the headless one); the coordinator's round 3,
      9 December: the title always has a world ready, so pressing Play never waits on a fresh draw
    Status: closed (9 Dec, coldstart-1209): the site kept only Set out now's start for each seed of its pool, so a life
      made at creation (any choice changed) drew and composed its country again in the worker. scripts/site-snapshots
      now keeps each seed's country beside its start (its drawing, its kits' placing, its writings, the country:
      CountryCache's store, the keys named in the index); the worker's starts read them (SiteSnapshots, a read-only
      CountryStore), fetched once a choice is made in creation, never on the title. Headless through the page's host:
      a life made at creation 4.4-4.7 s -> 2.5 s, its first frame byte for byte the same. About 40 MB of plain JSON a
      seed on the site, served compressed. What is left of OR-7110 (the worker's own start, the set-out's first look) is
      untouched
    When: M22-beta, Instruments

  @OR-8386 @P2 @requirement
  Scenario: A country restored is not validated whole again at its first install
    Wanted: A start into a kept country validates, at its first install in a new process, all of the country's
      declarations whole (1750 of 1750, 59-63 ms of the install load's 262-297 on a quiet machine): the country was
      checked in the process that kept it, and its checks' notes were not kept with it. Within a process the shared rules
      and the country hold after the first install (CheckedActions, OR-5411's first slice: 2633 of 4455 passed) | the
      maturity track's measure (sharedcheck-1209,
      doc/architecture/mission-22/beta/shared-validation-2026-12-13.md (archived: docs-prune-2026-12-28))
    How: CountryCache.keep writes each declaration's check notes beside the save, by position, and CountryCache.read gives
      them back (CheckedActions.restore), so that the first install asks the notes as a pack and checks whole only where
      an answer changed; the shared rules' notes beside their parse in the store. Held by check-packs' oracle
      (CheckedActions.oracle) and a spec that the restored order is the kept one. About 50 ms of a kept start
    Status: open (13 Dec) · **13 Dec, night (the lead, built and measured, reverted):** the How above saves nothing. A
      kept country's declarations at keep are joined copies whose checks went with their originals (0 of 945 actions
      kept a check), and checked again at keep and restored (4,388 declarations) the first install's validation is
      the same, 105 against 108 ms over three alternating runs. Timed call by call, a kept start's validation is the
      `region` bundle's own (526 actions, not joined: 65 of 95 ms), the others 2-5 ms each and the joined whole 12.
      Its declarations are copies made as it is instantiated from the compiled store, and a copy is passed on its
      original's check only in a joined pass (CheckedActions.copied, OR-5410), so it is checked whole at every start,
      even a fourth in one process. The cut: the compiled module's checks kept beside it in the store, and an
      instantiated copy passed on its original's notes in an unjoined pass too, held by the oracle
      (CheckedActions.oracle) and check-packs. About 60 ms of every start, the kept and the fresh alike
    Note: within a process, 10 Dec (checks-1210): measured call by call first (scripts/performance/validate-calls.ts,
      s0's fourth life in one process): the country's own module (1,253 acts, 4,598 declarations) and the circus's
      (1,418) checked whole at every start, 92-96 and 40-43 ms, their declarations new objects each time (read from a
      store that copies, lowered afresh), neither their own check nor an original's to pass on. Now a declaration the
      same as one checked before (by its content's hash) is passed on that check where each lookup it made answers as
      it did, by the same rule or a laxer (CheckedActions.alike; kept under the caches' budget); and a copy is passed on
      its original's check in an unjoined pass too, where the original was checked unjoined (its parameters looked
      up as entities among its notes). Validation of the fourth life 215/223 ms to 133/132 (alternated, --before),
      the country's module 92-96 to 45, the circus's 40-43 to 15; held by test/small/check-alike (passed again,
      refused as the oracle refuses where a lookup answers otherwise, checked whole under the oracle) and
      check-packs. Left: the first install in a new process (the kept start this row names): the checks are not kept
      beside the country on disk, so it is still checked whole there
    Note: across processes, 10 Dec (persist-1210): the checks kept by content written beside the parses, under the
      language's edition (ChecksKept, in ParseCache.store: a table of their notes and a row for each declaration, its
      capabilities by their content's hash), read once at a process's first miss and written back once its turn ends,
      an entry read back and passed again not written anew. A kept start in a fresh process, steady runs alternated:
      validation 102 to 65 ms, the load 285 to 254, the start ~1,250 to ~1,235; all 1,822 declarations of the region
      bundle passed from disk. Held by test/small/checks-kept (passed in a process begun with only the store,
      checked afresh under other capabilities, refused in the oracle's words where a lookup answers otherwise).
      Left: the browser's store (IndexedDB, ParseKeep) is given the same table by the port, unmeasured there

  @OR-8387 @P3 @requirement
  Scenario: A join that adds remedies reprojects only what relieves those it would help
    Spec: test/country-snapshot.test.ts
    In: a life begun into a country kept
    Test: is the same world, act by act, as one drawn whole
    Sources: install-projection-2026-12-10.md and the measured change under OR-8418
    Status: closed (20 Dec, r5) by OR-8418. CountryCache saves the IDs already projected. Projection.settled
      restores that set, so the next install reads newcomers in full and updates only relief for an otherwise
      unchanged actor helped by a new remedy. OR-8417 compares the first frame's facts against a full projection.
      The earlier five-run comparison under OR-8418 measured 148/158 to 122/122 ms for projection.
    When: M22-beta, Instruments

  @OR-8388 @P2 @requirement
  Scenario: A life into a kept country takes its country's writing up, and writes only what differs by who comes
    Wanted: A start into a kept country writes the country's files again for whoever comes (the drawing taken up:
      261-281 ms locally, 257 on CI), and two lives of the golden walk's, a human warrior and a dwarf cleric, wrote 112 of
      113 files byte for byte the same (6.06 MB); only the campaign manifest differs, at its party | the maturity track's
      measure (drawing-1210,
      doc/architecture/mission-22/beta/drawing-taken-up-2026-12-10.md (archived: docs-prune-2026-12-28))
    How: the written files kept beside the country (CountryCache), keyed by the country's key and all else the assembler
      is asked (origin, opening, memorial, chain, standing, framework), and of who comes as far as it reaches the files
      (the party's size; an origin-less company's members, whose contacts are drawn from them; an origin's protagonist,
      kin binder and held gear); only the manifest written per life. Held by an oracle of lives that share and lives that
      do not, the files equal byte for byte and the module fact for fact; kept traces and the first frame unchanged.
      About 250 ms of a kept start
    Status: open (10 Dec)

  @OR-8389 @P2 @requirement
  Scenario: A life into a kept country writes its files as the country drawn afresh does
    Spec: test/country-kept.test.ts
    In: a country's writing taken up for a life
    Test: writes every file of each life as the country drawn afresh writes it
    Sources: the maturity track's oracle for OR-8388 (writing-1210,
      doc/architecture/mission-22/beta/drawing-taken-up-measured-2026-12-10.md (archived: docs-prune-2026-12-28))
    Status: closed (10 Dec, writing-1210): six lives (an origin under two names and two callings, a company of three
      with no origin, the kin origin, a commoner alone, the oubliette's held gear) each set out into iscoed drawn afresh
      and into it kept by another life's start: every file equal byte for byte. The oracle any keeping of the writing
      must pass; it passes on today's keeping (CountryWritings, RegionHeld, WorldDrawings)
    When: M22-beta, Instruments

  @OR-8490 @P1 @requirement
  Scenario: A fresh start realises the first town's hex, the rest of the country held back until neared
    Wanted: A fresh start makes the whole country at once: 676 people on wren (the company's hex, region__s1, holds
      91 of them; the other settlements, lands and deep sites the rest), with their creatures made (233 ms), their
      facts projected (163 ms) and placed (180 ms), and the region's files written whole (715 ms), of a fresh
      process's 4.2-4.3 s begin (13 December, the lead's profile of one begin in a fresh process, warm parse store).
      What the start makes is held to where the company can reach: the other settlements, lands and deep sites
      held back as placements (OR-6680's take-up, between frames at a recorded step), each realised when first
      neared, the world installed whole equal to it (OR-3181's oracle) | the owner, 13 December ("keep going on
      the perf work"); the reference game's ruling (deterministic and lazily realised, the world still living
      where unvisited)
    Status: open (13 Dec) · **13 Dec, found on starting it:** the stories are not where the people are. Of wren's
      twelve placements that may wait, one is held (players): the rest read as 0 hexes off, because their word is
      told in the first town's taproom, shrine and shop (the unquiet tower's site is 4 to 9 hexes away), and a word
      imports its story's hook facts (ScenarioWord.of), so a story cannot wait while its word is installed. Dropping
      the words to let them wait by their own places alone held two more (the tower, brood hollow), took the
      creatures only from 676 to 664, and made the begin slower (7.5-8.2 s against 4.4; not yet explained, likely
      the take-up). The people are the country module's own: the settlements' residents and the region's company,
      written whole as one installation
      **28 Dec, one site held back was tried on a copy:** the first town cannot be cut, and the best first piece is the
      country's one deep work, about 8% of a start's facts and of its creatures. Written and installed late it gave
      the same world line for line, but for twenty travellers' acts that must be declared early. The gain is estimated
      at 0.2 to 0.45 seconds of the first frame and could not be measured under that day's load, and the approach
      costs more than it saves. The lead's call: it proves the contract (DR-391) and buys no speed, so it goes ahead
      of nothing. What must be said early if it is ever built: the site's face and way in, the keeper's and the
      merchant's topics on it, the aim it raises, and the rivals' chief
    How: the country itself split into installable units (each settlement beyond the company's hex, and the deep
      sites, written by RegionWriter as units of their own), held back and taken up on approach as placements are;
      the word's hooks declared where its carriers are, so that a story may wait while its word is told; the
      catch-up kept within OR-2403's costs; measured by the fresh begin's creature count and time, the world gate
      (bun run quantity) unchanged
    When: M22-beta, Instruments

  @OR-8500 @P1 @defect
  Scenario: No press waits behind the country beyond being drawn ahead
    Spec: test/small/drawn-ahead-turns.test.ts
    In: a country drawn ahead
    Test: hears what is waiting between its writers, and is the country drawn whole
    Wanted: The country beyond a march-stone is drawn ahead while the player reads (Frontier.prepare, WorldAssembler.beyond), and its writing (CountryWritten.write: RegionWriter's body, the region's templates matched as text) is one block of 0.4-0.55 s in the engine's worker. An act pressed then waits for it: 0.23-0.6 s before the worker hears it (the press's crossing, Timings.crossed), the browser walk's p99 of 0.6 s where its median is 60 ms. Acceptance: no block over 50 ms in the worker while a country is drawn ahead (its writers given a turn of the loop between them, or the drawing done in a worker of its own), the walk's p99 wait under 50 ms | the lead's browser spikes, 13 December (the owner: "keep pushing here very decisively"): kite's 40-step wander in Chromium, scripts/journey-browser.ts with its crossing columns and --worker-profile
    Status: closed (28 Dec, speed-1228): the block is gone. The drawing is done a part at a time and gives the loop a
      turn wherever it has held it 12 ms (src/world/turns.ts), as the row asked: its land, its towns, its works, each
      writer after them and each file read. Kite's southern country, asked on the map, the worker's bundle in V8, three
      runs of each alternated at load 12 to 14: the longest hold 1625, 2148 and 1791 ms before and 118, 150 and 146
      after. The country is the one drawn whole, file for file. The acceptance's 50 ms is not shown: what still holds
      the loop longer is OR-10803. · before: open (13 Dec)
    How: RegionWriter's writers sequenced with a turn between (an async body for drawing ahead alone, the start's kept synchronous), or the drawing moved to a worker of its own (OR-8470's boundary); measured by scripts/journey-browser.ts --think 1000, the crossing's `to` column
    When: M22-beta, Instruments

  @OR-8501 @P2 @defect
  Scenario: A life begun gives up what the title was making ready
    Wanted: The title rolls a seed and makes ready the start Set out now asks for it (EngineForesight.foreseen, EngineStarts.foresee), and a life begun otherwise meanwhile did not give that up: the start for the title's seed (lemelefa) was assembled after the life's first act, a second of the worker's, and the second act pressed waited 0.4-0.7 s behind it. Seen when a life is begun before the title's work is done (the browser walk began at once: it now waits on kyrieMono.idle, as a player reading the title does); whether a player's own path meets it (a life made with a seed of its own, a game opened as the title draws) is not yet shown. Acceptance: a life begun drops the title's foresight (EngineForesight.drop), and no start is assembled while a game is played | the lead's browser spikes, 13 December (the owner: "keep pushing here very decisively"): kite's 40-step wander in Chromium, scripts/journey-browser.ts with its crossing columns and --worker-profile
    Spec: test/small/begun-drops-foresight.test.ts
    In: a life begun while the title's country is drawn
    Test: has no start assembled for the title's seed once that country comes
    Status: closed (24 Dec, triage-1224): the host's begin gives up the country being drawn ahead
      (EngineForesight.begun), so that a country come during play makes no start ready behind it. The spec begins a
      life while the title's seed is drawn and counts the starts assembled after: the life's own and no other, where
      it counted the title's too before the mend. The starts themselves are not dropped as EngineForesight.drop drops
      them, since Set out now takes the start the title made ready, which the spec's second case holds. Shown on the
      engine's own path; no browser walk of a player's path to it is written · before: open (13 Dec)
    How: the host's begin dropping the foresight it did not take, as opening a kept game does (EngineHost: abandon, foresight.drop); a spec that begins a life while the title's seed is drawn and counts the starts assembled after
    When: M22-beta, Instruments

  @OR-8502 @P2 @requirement
  Scenario: The first act of a life is answered as quickly as the rest
    Wanted: In the browser a life's first act takes 0.27-0.32 s in the worker against a median of 30 ms after it (kite's first road; the parts read cold: the glance's ways, the attention's scans, what KeptParts has not yet kept). Acceptance: the first act within twice the median; what it pays for is prepared while the first page is read | the lead's browser spikes, 13 December (the owner: "keep pushing here very decisively"): kite's 40-step wander in Chromium, scripts/journey-browser.ts with its crossing columns and --worker-profile
    Status: open (13 Dec)
    How: profile the first act alone (--worker-profile over one step), and move what it reads cold into the first frame's after-work, as AttentionReads.ready is
    When: M22-beta, Instruments

  @OR-8509 @P2 @requirement
  Scenario: A life's first frame reads the danger its start reckoned, never fights it out
    Wanted: Served as the site is, a site seed's life begins in 2.28 s, the worker busy 1.7 s of it: the first frame
      418 ms, its telling 254 ms, of which 141 ms is a whole fight played out (the narration's culmination asking the
      danger's forecast: forecast, trial, fought), the danger reckoned ahead not yet run for a life just begun. A site's
      start is made at its build (EngineAhead): its first room's reckonings kept with it (the same fights, keyed by
      their seeds, DangerSense), read by the first frame as a later frame reads them. Acceptance: the first frame plays
      no fight; its telling unchanged | the lead's browser profile of a life begun, 13 December (scripts/journey-browser.ts --url, --worker-profile)
    Status: open (13 Dec)
    How: the kept start's snapshot carrying ReckonedAhead's results for its first room (scripts/site-snapshots.ts); the
      browser begin measured before and after; told words held equal by the snapshot's own spec
    When: M22-beta, Instruments

  @OR-8563 @P1 @requirement
  Scenario: The start measured with the whole world placed, and nothing placed later contradicting it
    Wanted: "It does feel like we're cheating on our perf goals if we're hiding 90% of the content from the engine
      entirely … I'm fine with doing deferred generation, ie only the plot hooks for the adventures need to be
      completely drawn into the world, _but_ … we'd need to run at least some kind of initial placement so that there
      aren't contradictions later." The start's measures (scripts/quality, start-stages) read with every adventure's
      hook placed (OR-8562), never with the content held back; a site's interior realised later is checked by the
      contradiction census (src/autoplay/contradictions.ts) against what was placed | the owner, 14 December (asks/2026-12-14-one-world-simplicity.md (archived: docs-decisions-2026-12-28))
    Status: open (14 Dec)
    How: the placement pass first, measured; then the deferred interiors, each realised in a walk that runs the
      contradiction census before and after it; acceptance: start and first-act baselines held with all hooks placed,
      no contradiction from a realisation
    When: M22-beta, Instruments

  @OR-8587 @P1 @requirement
  Scenario: A decision measured apart from the screen, toward microseconds
    Wanted: "I don't get why decisions aren't microseconds for this engine." The world's transition reads 22.6 µs (the
      quality gate's move), a still turn about 90 ms: it touches 376 source files, its costliest function 1.9 ms; the
      kept readings are honest (32% missed, 77% of them of `at`, mostly the company's own move), so the cost is
      breadth, every view the page might draw worked out every turn (doc/architecture/mission-22/beta/turn-breadth-
      2026-12-14.md). In order: a decision kernel measured apart (the act, its consequences, the legal actions after
      it, without the frame's project, glance and narrate), held by the experience gate; the page's views worked out
      when drawn; then the watch loop and rules woken by what changed, and the legal actions kept by their guards'
      read sets | the owner, 14 December; the lead's measurements that afternoon
    Status: open (14 Dec)
    How: the kernel measure first (walk-timings: the act's execute and the legal actions after it, timed apart), its
      baseline the reading; each step after it behind an oracle against the full recompute, as the checks were
    Note: the owner, 14 December: "maybe inversion-of-control could help; ie a high-level framework for constructing
      the ply flow? … can we please do less than 600 things a turn" (asks/2026-12-14-less-a-turn.md (archived: docs-decisions-2026-12-28)). The ply driven by
      one framework that owns its order (the act, the world woken by what changed, the page's views), each view
      registered with what it reads and worked out only when the page draws it; and "fewer things a turn" a measure,
      the readings a turn asks for (about 280 a still turn), held by the experience gate as a count that only falls
    Note: measured again on main at 82a066ae, 25 December (nightly 51876650896), against 51752214824, two machines of one
      speed (the fixed reckoning 24.95 and 24.67 ms): the median turn 106 ms, where it was 102; of a turn's mean the
      projection 61.2 ms, where it was 45.7, and the background 48.1, where it was 26.7; the slowest still turn 1070,
      where it was 426. The start fell from 4728 to 4579, and a press at once from 6077 to 6014
    Note: what grew, found the same day by timing both trees on one machine: most of it is the road, not the drawing.
      The walk goes another way from its 36th move on and meets more bands there, so the fights tried out ahead went
      from 834 to 1704 (3.8 to 8.2 s over the walk). Over the 34 moves both walks share, the projection reads 39.7 ms,
      where it was 35.9, the background 59.7, where it was 44.9, and a turn 124, where it was 106. So a trial fight is
      made cheaper first, and then the views are worked out when drawn (DR-433)
    When: M22-beta, Instruments

  @OR-8705 @P2 @direction
  Scenario: A warm process for verification: the start paid once a process
    Wanted: "we could spin up a play server so that cost is absorbed once per process anyway. Maybe that's creating two
      problems (how/when do you invalidate/reset things?)". Specs and the author's checks asked of a warm process that
      holds the parsed and compiled modules once; first answered: what is shared, what a case resets, how a changed
      file invalidates (campaign isolation held, OR-8702's kind of leak impossible). With the warm session of OR-8697 |
      the owner, 18 December (asks/2026-12-18-packages-and-inner-loop.md (archived: docs-decisions-2026-12-28))
    Status: open (18 Dec)
    When: M22-beta, Instruments

  @OR-8706 @P1 @requirement
  Scenario: The fast gates honest, and the inner loop one programme
    Wanted: "making sure the quick tests and fast gates aren't just advertising ... ordering and hierachizing and
      strategically cheapening tests ... we desperately need to move the lever back so that Kyr isn't the bottleneck --
      these need to be small number of milleseconds tests ... we need to bring all those efforts together and solve
      this, since it feels like it blocks the rapid experimentation that will actually break us out of beta". First:
      what check:fast and test:small actually prove and cost, measured (wall time, specs, what each starts, what a
      change can break that they cannot see); then the tests tiered by what they start (Kyr alone, a fragment, a
      world, a walk), each tier's cost held by a ratchet, the slow specs made cheaper at the lowest tier that proves
      their claim; perf, deferred generation (OR-7850) and the packages (OR-8703, OR-8704) brought to it together.
      OR-7494 raised to it | the owner, 18 December (asks/2026-12-18-packages-and-inner-loop.md (archived: docs-decisions-2026-12-28))
    Status: open (18 Dec; 19 Dec: test/small's one-process outlier, 20 s for a spec of 1 s, halved and found to be
      the corpus's cold lowering, not anything earlier in the process; the worktree seed now keeps it
      (doc/architecture/perf/inner-loop-2026-12-18.md); 28 Dec: the ledgers, kept times and registers merge
      themselves in any rebase (test/small/ledger-merge), and `bun run test:for` runs the specs nearest a change
      (test/small/test-for))
    When: M22-beta, Instruments

  @OR-11294 @P1 @requirement
  Scenario: The hours between two places are reckoned when a story asks for them
    Spec: test/small/ledger-restore.test.ts
    In: a ledger made again from its commitments
    Test: reckons the hours when asked: rounded up, by the nearest room, a world apart with no way, none to itself
    Status: closed (25 Dec, hours-1225): a country keeps its rooms and ways (RegionWays) and searches once for each place
      asked about. Every fact, placement, refusal and reason is the same over ten seeds; a country commits some 800
      facts where it had 45,000 to 90,000, and its stories are placed in about a third of the time (s0 829 ms to 223)
    When: M22-beta, Instruments

  @OR-11295 @P2 @requirement
  Scenario: What is not made yet is never taken for what is not there
    Spec: test/small/held-settles.test.ts
    In: what a placement held back has settled
    Test: answers as the world installed whole does, before whoever keeps the toll is made and after
    Status: closed (26 Dec, batch-1226a): a kit that may wait says what it has settled that others ask after
      (KitManifest.settles), and it stands in the world from the start. On s0 to s3 the toll had been held back while
      the towns its road joins charged the open road's price and went on being restocked. Whether the road is tolled,
      whether by nobody and by how many each answer as the country made whole answers, before and after they are made
    When: M22-beta, Instruments

  @OR-11296 @P2 @requirement
  Scenario: A country's stories are placed before its texts are written
    Spec: test/small/typed-placement.test.ts
    In: kits placed against a country as its writers declare it
    Test: are placed and refused as against its module read back, for the same reasons, and none of it is read
    Status: closed (26 Dec, typed-placement-1226): a drawn country's rooms, ways, company, exports and commitments are
      values its writers' lines already hold (CountryPlaces), given to the ledger as they are (Geography.read,
      Composition.expand); its kits are placed against them, and then its module is filed, once, with what the inns
      count. The second writing is gone, and what kept its parts (RegionUntold). A campaign loaded from its files still
      reads the country's module, by the same planner. The two ways are held the same on ten seeds, and on the oubliette's
      start, its rooms said as Kyr as every stock opening's are (test/inn-count-held): placements and what is bound,
      commitments in their order, the trace, refusals and reasons, modules, and what the inns say; and one kit no place
      can hold is refused with the same words. Every file of twenty worlds is what it was, five of them from the stock
      openings. Before and after on s0, a1 and kite, five starts each in turn on a busy machine, medians: the world's
      making 1365, 1395 and 1330 ms, and then 1187, 1120 and 1073; the whole start 4255, 4702 and 4814, and then 4221,
      4563 and 4315, within the spread of the runs. For the boundary (DR-470)
    When: M22-beta, Instruments

  @OR-11897 @P2 @requirement
  Scenario: The same small country is opened from typed values and from Kyr
    Spec: packages/kyr-lang/test/world-two-ways.test.ts
    In: a small country opened of values, and of Kyr
    Test: is the same world as it begins, and answers alike
    Wanted: An inn, a store and a tolled road made of values alone, with no parser, campaign, player or page, and the same
      made of Kyr through the ordinary binder: the same identities, relations and first answers, and the same delta after one
      change | a review the owner passed on, 26 December (asks/2026-12-26-openable-world.md; DR-437)
    Status: closed (26 Dec, batch-1226q): an inn, a store and a tolled road made of values alone and of Kyr by the
      ordinary binder have the same identities and relations, begin with the same facts and first answers, and one change (the
      keeper gone, the price down) gives the same delta of each. The values want no parser, campaign, player or page
      (test/world-alone and test/language-alone there). Nothing in the kernel had to change: what a country asks of its
      host is in its rules, which only a campaign runs (OR-11898)
    When: M22-beta, Instruments

  @OR-11898 @P2 @requirement
  Scenario: A watch passes in a country nobody is playing
    Spec: test/watch-unplayed.test.ts
    In: a town nobody is playing
    Test: fires the rules the campaign does, in its order, and stands as it does after every watch
    Wanted: The settling of rules is called with a world, its bound rules, a clock and its draws given to it, and no campaign:
      a toll set up and taken away, prices and stock following, in the same order and with the same results as the campaign's
      own passes, the keeper made or held back. What the kernel still asks of a host is named by it. Combat, people's own
      decisions and the telling stay with the campaign | two reviews the owner passed on, 26 December (asks/2026-12-26-openable-world.md, asks/2026-12-26-prepare-once-open-twice.md; DR-437, DR-439)
    Status: closed (26 Dec, maturity-1226): CampaignTick.rules asks a RuleHost, a world and its module's rules, and a firing's
      world taken as the host's own (commitPaid, the one duty moved: the purses had been counted within the settling). The
      clock and the watch's dice are facts written before it (CampaignTick.clock). Who plays and what they were told
      are asked only where somebody does. Four lives of a town of two roads (three seeds, and one its keeper held
      back), some 290 watches each, agree with the campaign's own after every watch, in what fired, in its order, and in all
      that stands
    When: M22-gamma, Instruments

  @OR-11960 @P2 @requirement
  Scenario: A town prepared once is opened twice, and one life's change is its own
    Spec: test/town-opened-twice.test.ts
    In: a town prepared once and opened twice
    Test: is dear in the life that had a road tolled, and in the other as it was
    Wanted: Two roads and one inn. A toll on the east road makes the inn dear in life A, and life B keeps its price and stock.
      With the east keeper held back, a watch that would restock passes and does not, and absence and count answer as the
      town made whole does. A west toll set up and the east one lifted, the inn is still dear. Kept before dawn and taken up
      again, the last toll lifted and the watch crossed, the kept life and the one played straight through agree on price,
      stock and the order of what happened, and one ration comes in. Played, the inn asks the price, and the page says why
      as far as the character can know it | a review the owner passed on, 26 December (asks/2026-12-26-prepare-once-open-twice.md; DR-439)
    Status: closed (26 Dec, maturity-1226): it was so already, and the spec holds each clause; nothing of the engine was
      changed for it. So it is of two rooms of the play service, through a restart (test/two-rooms). Whoever keeps the
      inn is asked why food is dear (OR-11961), and a haggle won there is kept (OR-11962)
    When: M22-gamma, Instruments

  @OR-11899 @P2 @requirement
  Scenario: Opening a country already determined is timed apart from making it
    Spec: test/two-rooms-country.test.ts
    In: two rooms opened in one generated country
    Test: are taken up by the process begun again with nothing of their country made
    Wanted: On one build and the same seeds: sources read and bound, a prepared country opened, what was held back made, one
      watch passed, the legal acts, the first frame, and a first act pressed at once, each its own number beside what is kept
      in memory | a review the owner passed on, 26 December (asks/2026-12-26-openable-world.md; DR-437)
    Status: closed (26 Dec, rooms-1226): `bun scripts/performance/rooms.ts --openings` reads each way a country is opened,
      every moment in one stage alone, so that the parts add up to the whole (test/stage-ledger). Five runs each on s0, a1,
      kite and iscoed, one build, a busy machine (load 8 to 13), the four seeds' medians: a country nobody has made 6.8 to
      9.6 s and 158 to 217 MB kept; a second room in it 1.9 to 2.8 s and 33 to 62 MB; the process begun again 2.1 to 2.6 s
      and 96 to 144 MB; the page's start to its first frame 6.0 to 7.8 s, and a first act pressed there at once 0.4 to
      1.4 s more, the act itself (an hour, six watches) 0.11 to 0.14 of it. Asked for again in the second room: who comes
      installed (0.8 to 1.3 s), the first frame (0.4 to 0.6), the room written and its module hashed (0.2 to 0.3 each); on
      a restart, the room read and restored (1.2 to 1.4, the restore alone 36 to 50 in a hundred of the restart in every
      run) and the first frame (0.7 to 1.1). On a1, kite and iscoed 1.4 to 2.2 s of the page's start is what it held back, made before the first
      frame all the same, since that frame reads it
    When: M22-beta, Instruments

  @OR-11297 @P3 @direction
  Scenario: Somebody far off is known by name, trade and kin before their body is made
    Wanted: A person three towns away has a name, a trade, a house and a sister, and no saving throws, until something asks
      for them; the body then made agrees with everything said before | a review the owner passed on, 25 December (asks/2026-12-25-world-determined.md; DR-414)
    Status: open (25 Dec)
    When: M22-gamma, Instruments

  @OR-11298 @P3 @direction
  Scenario: A behaviour every town has is written once
    Wanted: That a town whose road is tolled charges more is written out for each town, its roads listed in the condition.
      One rule over the towns there are, found through its relations, with the same effects and fewer declarations
      installed | a review the owner passed on, 25 December (asks/2026-12-25-world-determined.md; DR-414)
    Status: open (25 Dec)
    When: M22-gamma, Instruments

  @OR-11314 @P3 @direction
  Scenario: The engine holds less where a device has little memory
    Wanted: On a device with little memory the engine's caches keep to a smaller budget, and a deep's text is let go once
      it is read; what is held after sixty acts is read against the budget (split from OR-9665, 25 December, whose
      holders were named and none a leak)
    Status: open (25 Dec)
    How: the caches' budget is one number (25 MB of 301 to 413 held); scripts/stack-rehearsal reads what is held
    When: M22-gamma, Instruments

  @OR-2832 @P3 @requirement
  Scenario: The first frame is timed on the deployed page
    Wanted: The time from the address to the studio's mark is not measured on Pages (OR-2083's remainder) | OR-2083
    Status: open (29 Nov): acceptance: a measure of the first frame with the mark on the deployed page, written here
    When: M22-beta, Instruments

  @OR-13058 @P3 @defect
  Scenario: The end of a life names the stones that stay in the country begun again
    Wanted: "… and remembers you", and in the next life Emeny Crane said "A new face", as she should |
      impatient-presser-v3-9, P84 and P97, 28 December
    Spec: test/small/ending-page.test.ts
    In: the end of a life
    Test: says what the country begun again has of the life lost, and over whom
    Status: closed (28 Dec, goldstops-1229): "… as it was on its first day, but for stones heaped where Leofric lies";
      and the stones are over the one who plays, no more over somebody of the country who is alive in it again
    When: M22-beta, Game

  @OR-13013 @P2 @defect
  Scenario: Whoever sets out at once is told first who they are
    Wanted: "I took 'A new life, at once' and was not told who I was. I learned I was Mabel, a warrior, only by opening my
      own page about fifty presses in" | impatient-presser-v3-10, P4 to P52, 28 December
    Spec: test/set-out-now.test.ts
    In: Set out now
    Test: says first who you are, on the page shown while the world is made as on the opening's own; and not of a life made
    Status: closed (28 Dec, join-1229): a life set out with at once is told first who it is, "You are Mabel, a warrior.",
      with why the company came; so says the page shown while the world is made, and of a life set out with from a step of
      creation before its name; a life made step by step, whose name was just given, is not told it
    When: M22-beta, Game

  @OR-13894 @P1 @defect
  Scenario: Two games in one process each take up what their own world held back
    Wanted: The source that held placements are read from was one for the whole process, set by the world assembled last. A
      game resumed or copied with none of its own took up the other's: Alice's town had Betty ringing its bell | a review the
      owner passed on, 30 December (asks/2026-12-30-two-reviews.md; DR-637)
    Spec: test/two-worlds-apart.test.ts
    In: two games in one process
    Test: each take up their own world, whichever was begun last
    Status: closed (30 Dec, r6-batch12): each session has its source (AwaitedStagings, Frontier), a copy its first's, and a
      game that holds something back and has nowhere to take it from is refused in words. The play service had never met it:
      its drawn worlds have a frontier each, and its written ones hold nothing back
    When: M22-beta, Instruments

  @OR-13895 @P1 @requirement
  Scenario: A module that joins leaves standing what the page had read of all it does not touch
    Wanted: Every reading a page keeps is let go when the world's module changes (ReadoutReads, KeptParts, PresenterNode, WorldMemo),
      so that a story that comes in far off costs the whole page again: of 488 ms going into s0's inn, 69 were the install and
      more than half the frame after it. Rules and creatures already carry what they know over (RuleWakes, DeclaredJoined) | a
      review the owner passed on, 30 December (asks/2026-12-30-two-reviews.md; DR-637)
    How: one narrow family first (the company's gear, or the ways of a place known), by what the join declares beside what it
      changes; held to a reading made afresh; a merchant come in still changes the shop. Acceptance: the frame after a
      join a third less, no more memory kept
    Spec: test/small/line-kept.test.ts
    Test: is handed on to the module joined, and kept once
    Status: closed (31 Dec, first-press-1230) for the narrow family first asked: a join says what it brought (ModuleLine.brought), and
      the ways known, what bars them, the names of the people there and what each aim waits on are carried past it wherever
      it says nothing of them (LineKept, NeedsKept), held to a reading made afresh over eight joins each on s0 and kite. The
      heap after nine joins is 284 MB for 284 on kite and 262 for 272 on s0. The frame after a join is 155 ms for 187 on
      kite (the median of eight joins, each the least of four rounds), where a frame after an hour waited is 76: a third
      less of what the join adds, and a sixth less of the whole. The rest is OR-13907
    When: M22-beta, Instruments

  @OR-13896 @P1 @requirement
  Scenario: What a world holds back has settled the kinds of things it will declare
    Wanted: Placements taken up by what a press needs came to another record than the whole world's: a creature's remedies are listed
      by the kinds of thing declared, and fewer were declared yet (OR-7850's branch) | a review the owner passed on, 30 December
      (asks/2026-12-30-two-reviews.md; DR-637)
    How: LazyUnit.settles says facts now (OR-11295); it comes to say kinds too. Acceptance: test/lazy-placements-s0 the same, byte
      for byte, with only what a press needs taken up; and what asks for none, or how many, or all, is looked at apart
    Spec: test/small/held-kinds.test.ts
    Test: are said by every scenario and kit that may wait
    Status: closed (31 Dec, first-press-1230): a scenario names the kinds its placement will declare (ScenarioManifest.kinds) and a
      kit what it settles only sometimes; the world declares them as the life begins, each at its module's own place, so
      that s0's record is the whole world's, byte for byte, with only what a press needs taken up. A toll's price on a
      ration is settled so too. What asks for none, or how many, or all, is OR-13906
    When: M22-beta, Instruments

  @OR-13897 @P1 @requirement
  Scenario: The first four presses of a new life are answered at once, and the same as in a world made whole
    Wanted: Read as one sequence, on s0 and on kite: 344 ms for 1,025 at s0's first press was had by 930 for 225 at kite's fourth
      | a review the owner passed on, 30 December (asks/2026-12-30-two-reviews.md; DR-637)
    How: after OR-13896; acceptance: each of the four no slower than now on either seed, their sum a third less, and the rows
      offered and the record the same as with all of it in
    Spec: test/at-once-kite.test.ts
    Test: is answered on the page before the rest is taken up, and its record plays again
    Status: closed (31 Dec, first-press-1230) at the pace of somebody who reads: a press waits only for what the place it is made in
      and the place it goes to hold (PendingPlacements.needs), and the rest comes in between frames in two parts. With 1.5 s
      between presses, each the least of four rounds, in ms: s0's two, 175 and 428, are 161 and 200; kite's four, 652, 640,
      154 and 253, are 634, 121, 157 and 235; a1's four, 1445, 138, 181 and 4086, are 1365, 134, 172 and 384 (its last is
      OR-13904's). Pressed with no pause at all, s0's are 377 and 153 for 1118 and 437, and kite's come to the same sum as
      before: OR-13905
    When: M22-beta, Instruments

  @OR-13910 @P1 @defect
  Scenario: What an inn waits for is taken up with the press before it, one more building told of there or not
    Wanted: Since a great abbey is told of at kite's inn, the press before the inn's door took up nothing, and the door waited
      for all three | the lead, 31 December, from test/placements-a1
    Spec: test/small/held-settles.test.ts
    Test: is the fewest another needs, all of them, and never a crowd
    Status: closed (31 Dec, alongside-1231): the most a press takes along was two, fitted to that inn, and is three
      (PendingPlacements.along). Four rounds on kite, medians in ms, the press before and the door: none taken 115 and 1346, two
      of them 1026 and 835, all three 1185 and 220. Not four: s0's second press would wait 600 to 780 for a group of four.
      test/at-once-kite holds, on the page, that what goes along is what another act needs, and names no building
    When: M22-beta, Instruments

  @OR-14009 @P1 @requirement
  Scenario: The first four presses of a life are measured as they are pressed
    Wanted: The night's reading takes up all that is held before its first act (walk-timings.ts), and says of an act pressed at once
      that it waits for the whole of it (start-together.ts). A press waits now only for what it needs (OR-13897), and no
      reading can see that | a review the owner passed on, 31 December
      (asks/2026-12-31-a-path-from-what-is-measured.md, DR-676)
    How: the four presses themselves on s0, kite and a1, in three ways: with no pause; with a reader's; and in a world made whole
      beforehand. Of each: its time, what was still held after it, its frame's time, and that the rows and the record are the
      same in all three. The older reading stays beside it
    Spec: test/small/first-presses.test.ts
    In: the first four presses of a life, as the night reads them
    Test: are the first, and the slowest of the three after it, at once and after a reader's pause
    Spec: test/small/first-presses.test.ts
    In: the first four presses of a life, as the night reads them
    Test: hold no night on which a life has another page or another record than the first, however quick
    Status: closed (31 Dec, presses-1231): scripts/quality/first-presses.ts, in the night's quality job, each way three times a
      world, in turn. Held are the first press and the slowest of the next three, at once and after 1.5 s, over the fixed
      reckoning; the milliseconds of each, its frame's, and what was still held after it are said beside them, and a life
      whose rows or record are another's is counted, and none is let by. The first reading, in ms, of the faster of two of
      CI's runners (52988495749), the least of four: s0 at once 113, 102, 794, 105, read 99, 121, 318, 106; kite 965, 960,
      84, 317 and 448, 579, 95, 260; a1 1209, 814, 69, 338 and 448, 637, 90, 246. The baseline is the slower's (52992245339)
    When: M22-beta, Instruments

  @OR-13911 @P2 @defect
  Scenario: A fourth thing told of at one inn does not make its door wait
    Wanted: Each new building, story or person that an innkeeper tells of is one more placement the inn's door needs. Kite's
      has three (factors, arcology, greatabbey), and the press before takes along three at the most
      (PendingPlacements.along): with a fourth it takes none, the door waits some 1.3 s in place of 0.2 for a hand that
      presses at once, and no spec says so | split from OR-13910, 31 December
    How: whoever adds a building told of near a first town reads how many wait at its inn. The mend is a limit by what a group
      costs: the length of each placement's own rules, kept beside it as the world is assembled (LazyUnit), and a sum in
      place of a count. The code of it is small; the limit is to be fitted on kite, whose three are to go, and on s0,
      whose four (drover, collegerider, raiders, price) are not, and nobody has weighed those yet
    Status: open (31 Dec)
    When: M22-beta, Instruments

  @OR-13905 @P2 @requirement
  Scenario: Kite's first presses with no pause between them are quicker in sum, and none slower
    Wanted: Pressed with no pause at all, kite's four come to 3.6 s as they did, and its third is 314 ms for 157 (each the least of
      four rounds) | split from OR-13897, 31 December
    How: its first press goes to a green where six placements stand, and needs all six; the time is spread over loading their
      modules, placing, painting and the first frame of the place, with none above a quarter. Fewer modules to a placement, or
      the six drawn with the country and kept, come before any more order among them
    Note: read by its modules, 31 December: one that brings four entities, or none, takes 60 ms to install where the circus,
      with 904, takes 257, and half of the first press's twelve bring next to nothing (a word told of each placement).
      Two parts of the 60 are worked out again of the whole world for each: which queries read which (QueryCycles, 8 ms)
      and which observations it has already (ModuleInstallations.noticed, 8 ms by a profile)
    Status: open (31 Dec)
    When: M22-gamma, Instruments

  @OR-13906 @P1 @requirement
  Scenario: What asks for none of a kind, or how many, or all, is answered the same with some of the world held back
    Wanted: A rule or a row that asks whether there is none of something, or counts it, reads fewer while a placement waits. The kinds
      and the tolls are settled as the life begins; nothing yet refuses a scenario whose rules make another such question |
      split from OR-13896, 31 December
    How: a spec over the library: for each placement that may wait, the questions of none, how many and all that other
      modules ask of what it writes, against what it settles; one that cannot be shown the same is not held until neared
    Spec: test/held-answers.test.ts
    In: what may wait
    Test: changes no answer by its coming, whichever scenario or kit it is of
    Status: closed (31 Dec, plans-held-1231): bun scripts/held-answers.ts reads every such question in the library, the shared rules and
      a country (kyr-lang's ExpressionWalk) against what each of the 29 scenarios and kits that may wait writes with the
      company elsewhere. Four would have changed an answer. The walk of the milestones and the tolled road, which eat the
      bread of inns far off, no longer wait to be neared: they come in on the first evening, wherever they lie (`due`
      with `lazy` 'frame'), some 0.4 s between frames, once. The drover's road says beforehand that a story is set on it,
      and the hobs what their gaffer wants. It takes half a minute, so the night runs it and a push does not. It cannot
      see a question the engine asks for itself (OR-14051)
    When: M22-beta, Instruments

  @OR-14050 @P3 @requirement
  Scenario: A thing of a story's own is never taken for the kind of thing that has its name
    Wanted: The circus calls its king-pole `pole`, and as it comes in, what the shared rules say of the kind of thing named pole is
      said of it: needs(prodding, circus__pole) stands in the worlds of s0 and kite | found by the Plans helper with
      scripts/held-answers.ts, 31 December
    How: a module's own name that is a word of the shared rules' own is refused as it is compiled, or left to the module alone
    Status: open (31 Dec)
    When: M22-gamma, Instruments

  @OR-14051 @P2 @requirement
  Scenario: What the engine itself asks for none of, or counts, is answered the same with some of the world held back
    Wanted: scripts/held-answers.ts reads what Kyr asks. What the engine's own code asks of a fact by its absence or its number
      (who else wants a thing: SpareFinds, ProcessSupplies) is held only by the lives played both ways | split
      from OR-13906, 31 December
    How: the facts the engine reads so, named where it reads them, are asked with the library's
    Status: open (31 Dec)
    When: M22-gamma, Instruments

  @OR-13907 @P2 @requirement
  Scenario: The frame after a story comes in costs what a frame after an hour waited does
    Wanted: On kite 155 ms for 76 | split from OR-13895, 31 December
    How: read by its parts, none is above a tenth of it: the glance's own reading is half, the acts offered and grounded an
      eighth, the names of people a fifteenth. The next family is what the glance reads of the aims beside the one followed
    Status: open (31 Dec)
    When: M22-gamma, Instruments

  @OR-13900 @P2 @requirement
  Scenario: A page's readings are kept by the game they are of
    Wanted: ReadoutReads is one store for the process and lets everything go at another module: eight waits of two games in turn
      worked out all sixteen readings afresh, where one game and then the other kept twelve | a review the owner passed on,
      30 December (asks/2026-12-30-two-reviews.md; DR-637)
    How: what it costs a server of several rooms is measured first; the store by session, its budget still the one process has
    Status: open (30 Dec)
    When: M22-gamma, Instruments

  @OR-14053 @P2 @requirement
  Scenario: The first frame of a life is drawn in little more than a later turn takes
    Wanted: Once the world is made, the first frame takes 807 ms on kite and 1027 on s0, where a later turn takes about 90 |
      split from OR-7850, the measure of 31 December
    How: looked inside on 31 December (plans-1230). Of kite's 807 the screen is 530, the telling 222 and the rest 54; of s0's
      1027, 673, 282 and 71 (means of three runs, in Bun and not the page). About a third is first use of the code: a second
      life in the same country and the same process is told in 649 ms where the first took 973, and with the compiler off the
      second is no quicker, so no table of the process's own is worth the naming. The other two thirds are answers worked out
      once of each world, which a later frame finds done (the same frame told again takes 47). By share of kite's, sampled:
      what the telling leads with 20 in a hundred, everybody's painting 18, what is offered 16, the graph of the ways 8, what
      is withheld and why 6, what is perceived 5, the town's plan 4, what each need waits on 4, and nothing else above 3.
      The paintings were the one part that could wait (OR-14054). The page has already made the rest ahead where it can: a start
      made ready while a life is chosen is told once before it is asked for (EngineStarts.look), and the title's worlds are
      made as the site is built; so the whole of it is met only by whoever sets out before that is done. What is left is
      spread, and the next to look inside is what the telling leads with
    Status: open (31 Dec)
    When: M22-gamma, Instruments

  @OR-14054 @P2 @requirement
  Scenario: A life's first frame paints nobody but whoever is met, and those painted before them
    Wanted: Everybody in the country was given their painting as the first person in sight was drawn, 286 of them on kite, a sixth
      of the first frame | found inside OR-14053, 31 December
    How: what anybody is given turns only on those painted before them, so the painting goes as far as whoever is asked after and
      no further; the page goes on with it while the player reads (EngineTakeUp.cast)
    Spec: test/small/painted-as-asked.test.ts
    Test: stops at the first of them met, and gives everyone the same whoever that is
    Status: closed (31 Dec, plans-1230): 12 are painted of kite's 286, and it takes some 50 ms where it took about 160. The first
      frame, the median of five in turn with main, begun as the page begins a life: kite 965 to 890 ms, s0 903 to 836, on a
      busy machine whose readings lie up to 300 apart. Everyone hangs where they hung, by digest, in eight worlds as each
      begins and after what it held back has come in

  @OR-14085 @P2 @requirement
  Scenario: The page's own script is what its title draws with, and the rules come after it
    Wanted: The page's script was 10.6 MB (2.5 gzipped), read before the title, since one import of Kyrie brought the page
      all of the canon and the generation tables | the memory a game holds (OR-14084), 31 December; the lead's order of the
      same day
    How: the page is given what its setting shows (web/page-shown.ts); the rules' tables are a script of their own, fetched
      once the title is drawn, and nothing of a world is told before they are read (web/page-rules.ts); the feat and spell
      records go to the authors' tools alone. The bytes of each script are held besides (test/frame-browser)
    Status: closed (31 Dec): the page's script is 4.7 MB (1.4 gzipped), the tables' 3.2 (0.5), the engine's 14.1 from 15.7.
      A phone's page at 10 Mb/s and 60 ms away, both sites with their worlds made ahead, five pairs turn about, the middle
      of each: the title at 3.2 s from 5.3, the first frame at 5.1 from 5.6, the first act answered at 8.5 from 8.8
    Spec: test/small/page-imports.test.ts
    In: the page's script
    Test: brings in nothing of the canon, of the world's making or of the engine, and never Kyrie whole

  @OR-14086 @P3 @requirement
  Scenario: The engine says on its rows what the page still asks the rules for
    Wanted: The page reads 3.2 MB of the rules' tables beside its engine's own, for few questions: over two of the browser
      lane's six shards it asked only of abilities (a spell's emblem, a mending), traits, creatures, conditions (a trap's
      harm) and the names | split from OR-14085, 31 December
    How: each is said by the engine on the act or the row it is of (DR-006), and the tables' script goes, with the
      grammars in it: asked for one spell's emblem, the page reads the Kyr of all 760 abilities on its own thread. Then the
      engine's 14.1 MB, of which the adventures' heads are 2.5
    Status: open (31 Dec)
    When: M22-gamma, Instruments
