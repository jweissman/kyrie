# VI. Platform › The engine.
# A capability of the feature map (doc/architecture/feature-map.json): its words, then its proof. A met
# scenario names the spec that proves it (Spec, In, Test); a wanted one says what we add and how
# (doc/architecture/registers.md). Run: bun scripts/features.ts run <this file's name>.
Feature: Testing instruments

  Scenario: The push lane takes no file over ten seconds
    Spec: test/small/push-lane.test.ts
    In: the push lane
    Test: takes no file over ten seconds

  @OR-1151 @P1 @requirement
  Scenario: The crystal ball: the oracle on every build and every client
    Spec: test/features/interface/crystal-ball.pin.test.ts
    In: Interface › The crystal ball
    Test: names the seed, the life, the place and the last acts, saves a record that replays to the same digests, in the page's host and the terminal
    Status: closed (30 Nov): the oracle (the owner, 26 November: "an oracle ball somewhere in dev builds … with a little
      copy button"), widened by the owner, 30 November, night ("enable a crystal ball on every platform, and make sure
      you can always reach options (it can just be tucked away in a corner) but it could report useful repro
      information"): on every build (its corner mark; test/features/interface/oracle.pin, whose dev-only scenario
      changed), a row of the aside's foot (the game's own page and Options then: OpeningPages.ball) in the painted page and the Spectrum,
      and the terminal's `game` and `ball`; the engine's report with the last twenty acts, the census (collided,
      pruned, caught, the last error caught) and the start's and decisions' times; Copy the report; Save the game's
      record, which replays to the same digests. Within two presses of every page then; since 28 December the
      aside's foot alone holds it (DR-382), two presses from play and the making and three from the title
      (OR-8546; crystal-ball.pin's first case)
    When: M22-beta, Instruments

  @OR-508 @P1 @requirement
  Scenario: Standing rule
    Wanted: Standing rule: every page change lands with a contact sheet at 1280 and 390 that its builder has looked at
      page by page, the sheet's path in the report | the owner's playtest of main, 24 Nov ("still pretty intolerable";
      "it doesn't feel spot-checked"), the coordinator's calls
    Status: open (24 Nov)
    When: M22-beta, page

  @OR-1080 @P2 @direction
  Scenario: Cold-testing a fragment alone (the owner)
    Wanted: Cold-testing a fragment alone (the owner): a gauntlet scenario that elides everything but fighting and
      resting, so that a cold play can judge combat by itself; the same frame for other fragments later | the owner,
      26 November (on combat, after the playtest)
    Status: open (26 Nov)
    How: a direction; acceptance when commissioned: a gauntlet installed as its own scenario (fights in series, rest
      between), played through the ordinary page by a cold-play agent of a stated kind, with its report filed
    When: M22-beta, Instruments

  @OR-1442 @P2 @requirement
  Scenario: Not every expedition after the first opens an option and changes the loop
    Wanted: Not every expedition after the first opens an option and changes the loop: three of four do, the fourth
      (to the halls a second time) opened no new option where the company prepares or goes down, only changes in the
      world (27 of them) | the World builder's five expeditions (OR-1390), 27 November
    Status: open (27 Nov)
    How: a requirement; the quantity gate says it (renewed, 3 of 4), and holds it as a ratchet once it reaches four;
      acceptance: every expedition after the first opens an option (an option newly legal where the company prepares
      or goes down, its own things and the hour aside) and changes the world of the loop (who is dead, a thing's
      state, where a thing or band is, what is for sale, opened or searched, in the reference town and the dead place
      under its woods)
    When: M22-beta, World

  @OR-1446 @P2 @requirement
  Scenario: Of OR-1392's answers the five expeditions use only some
    Wanted: Of OR-1392's answers the five expeditions use only some: the captain is talked round on the first trip and
      lets the company be for good, so the lie (and its night), the warning (and the empty recess), the tunnel told
      of, the seal set back and the king's men loosed are proved by their pins but met by no expedition; a player who
      wants them must choose them, and the rung-3 player does not | the World builder's five expeditions, 27 November
    Status: open (27 Nov)
    How: a requirement; acceptance: a second policy (or seeds and callings) under which the expeditions use the lie,
      the warning and the seal's repair, and the gate's answered reads 10
    When: M22-beta, World

  @OR-1461 @P2 @requirement
  Scenario: The five expeditions' routine after the first trip is still 74% of their moves (138 of 186),…
    Wanted: The five expeditions' routine after the first trip is still 74% of their moves (138 of 186), against the
      review's fifth: 68 of the 138 are made above ground (the walk from the shrine to the shop to the old woods and
      back), and the deep's remaining 70 are rooms walked for the first time or changed | the World builder's five
      expeditions (OR-1390), 27 November
    Status: open (27 Nov)
    How: a requirement; the world gate holds routine as a ratchet (74) beside kept (295 watches, rooms known 7, 10,
      15, 18 by each return); acceptance: routine at most a fifth with kept not falling. The above-ground part is
      travel's (the Game builder's)
    When: M22-beta, Game

  @OR-1911 @P2 @requirement
  Scenario: The routine share is still 73% on s0 after the way down made sure (OR-1910)
    Wanted: The routine share is still 73% on s0 after the way down made sure (OR-1910). Of the 105 traversal presses
      after the first trip, about 21 a trip are the delve's own walking from room to room below, and 4 to 8 are the
      town's. The delver walks the town a door at a time where the page offers each walk about the town as one row
      ("To Levan's store"), so the instrument counts presses that no player makes | the way down made sure (OR-1910),
      28 November
    Status: open (28 Nov)
    How: acceptance: the delver takes the walks about the town that the page offers, one press each, and its share is
      read again; the remaining presses below are said by kind (a way through that is known, a room not yet been in,
      the walk back to the place made sure), so that the next compression is chosen by measure
    When: M22-beta, Instruments

  Scenario: a reading of the page changes nothing: what the player is led by next goes by the pages shown (OR-2052)
    Spec: test/small/page-read-only.test.ts
    In: a reading of the page
    Test: never changes the next page, whoever reads it

  @OR-2052 @P2 @requirement
  Scenario: Determinism is proved by seeded replay only, not by schedule independence
    Wanted: Determinism is proved by seeded replay only, not by schedule independence: no suite proves that inspecting
      an Outcome, a warm cache, running a campaign beside another or realising in the background leaves every later
      observation unchanged | the seventh review, 28 November
      (doc/architecture/mission-22/beta/review-2026-11-28-questions.md (archived: docs-prune-2026-12-28))
    Status: open (28 Nov)
    How: acceptance: a suite holding A then inspect then B equal to A then B, warm equal to cold, X interleaved with Y
      equal to X alone (test/boundary-coexist is one), and background realisation equal to foreground (the horizons
      plan's eager-equal installs)
    Note: First case (28 Dec, DR-385): one short walk's commands played cold and warm, with an Outcome inspected and not, and with
      the start's work done in the background and before the page: the same offers, receipts, world digest and next keyed
      draw; and a game begun while another's save or preparation is under way is published into by neither.
      The last half is held (28 Dec, OR-11012: test/small/keep-failed)
    Note: Held in the glance too (28 Dec, DR-387: test/small/page-read-only): a reading of the page writes nothing. What was led
      had been remembered as the page was worked out, so that a card opened, or the page read ahead while the player
      read, put an opening's rows in that memory in place of those shown, on 15 of 51 turns of kite, and on none of 80
      since; no next page had changed in those walks. Left: cold and warm, inspected and not, over a walk's offers,
      receipts, digest and next draw
    When: M22-beta, Instruments

  @OR-2190 @P2 @requirement
  Scenario: The cold-play rubric's beginning criterion cannot show a better beginning
    Wanted: The cold-play rubric's beginning criterion cannot show a better beginning: every round of 28 November
      (careful reader, aim-follower, wanderer, impatient presser) scores it 4 of 4, so the talk, the beginning's pages
      and the rail (OR-2103, OR-2104, OR-2108) have no instrument that could register them, and the hypotheses
      ledger's H-04 is unclear from the day it was made | the meter2-1128 builder, 28 November
      (doc/architecture/hypotheses.json, H-04; scripts/support health)
    Status: open (28 Nov)
    How: acceptance: the first-hour rubric's beginning read so that a round can score below its ceiling on what the
      owner's playtests name (a page that does not say how to go on, a turn of speech too long, a mark lit with
      nothing in it), a new rubric version, and H-04 restated on it as a new bet
    When: M22-beta, Instruments

  @OR-2191 @P2 @requirement
  Scenario: Three performance readings are kept by hand
    Wanted: Three performance readings are kept by hand: an act settled in the browser and Play to the first act are
      logged by the browser specs and a lead's measure (24 November), and the fresh start and the walked lives'
      plateau are printed by scripts/performance/fresh-start.ts and walked-lives.ts; the health meter's performance
      synthesis reads them from scripts/performance/readings.json, copied from their runs, so they go stale unseen |
      the meter2-1128 builder, 28 November (the performance synthesis, scripts/health/performance.ts)
    Status: open (28 Nov)
    How: acceptance: each instrument writes its own entry (its rounds' spread, the date, the sha) where the synthesis
      reads it, the browser's from the nightly's browser specs, and a reading older than a week is said as stale. 29
      Nov: `scripts/support stats` (OR-2360) says a timed reading older than a week stale; the instruments' own
      entries remain
    When: M22-beta, Instruments

  @OR-2311 @P2 @requirement
  Scenario: Which opening helps is not measured
    Wanted: Which opening helps is not measured: a factorial cold-play experiment (each opening on the same seed,
      played by each kind of cold agent, twice or more) with a table per opening and kind of the rubric's criteria and
      the Experience measures, each mean with its spread, keeping what beats the current start and retiring the rest
      with their reasons | the owner, 28 November, night
      (doc/design/direction-2026-11-28-openings.md (archived: docs-prune-2026-12-28))
    Status: open (28 Nov)
    How: acceptance: the runner's `--opening`; the first experiment over three openings and four kinds, its analysis
      written
    When: M22-beta, Instruments

  @OR-2312 @P2 @requirement
  Scenario: The first minutes are not measured by their beats
    Wanted: The first minutes are not measured by their beats: seconds and acts to first light, to all five colours
      seen, to a companion, to the release, to the first fight and to the colour chain's first close, read for every
      opening and life in the Experience tree | the owner, 28 November, night
      (doc/design/direction-2026-11-28-openings.md (archived: docs-prune-2026-12-28))
    Status: open (28 Nov)
    How: acceptance: the measures in the quality gate or the world gate and in the Experience tree, each read per
      opening
    When: M22-beta, Instruments

  @OR-456 @P2 @direction @deferred
  Scenario: Civilization assembled, censused and traversed (gamma G7)
    Wanted: Civilization assembled, censused and traversed (gamma G7): Deem assembling anchors, pins and the matrix;
      one deterministic census by seed reporting the missing and contradictory; automated and cold players reaching,
      entering and using the principal settlements and pinned content with no developer shortcut | the owner's
      direction, 24 Nov (doc/design/direction-2026-11-24-civilization.md)
    Status: deferred (24 Nov)
    How: M22-gamma (doc/architecture/mission-22/gamma/COMMISSION.md); beta prepares only its proving cases
    When: M22-gamma, Instruments

  @OR-465 @P2 @requirement
  Scenario: The opening's comprehension and pace not yet measured by the ladder's higher rungs
    Wanted: The opening's comprehension and pace not yet measured by the ladder's higher rungs: blind cold-play agents
      of stated kinds on the rendered page (does each understand the sequence, does it take 15–30 s of active play),
      and a browser timing of the whole of it | OR-441, 24 Nov
    Status: open (24 Nov)
    When: M22-beta, Instruments

  @OR-2292 @P3 @requirement
  Scenario: Timing the embers (OR-2224), the title at 1280 had one frame of 67 to 88 ms in most 10 s runs…
    Wanted: Timing the embers (OR-2224), the title at 1280 had one frame of 67 to 88 ms in most 10 s runs (one in
      390's), with no script in it (the long-animation-frame entry names none, its render 1 ms): something of the
      page's own thread outside script, likely the engine's world message taken in; the CSS embers' runs had none,
      which may be its timing | the frame timings of OR-2224, 28 November (Chromium, headless)
    Status: open (28 Nov)
    How: acceptance: the long frame named (a trace of the title's first fifteen seconds), and either gone or shown to
      be the engine's message and moved off the frames the player sees
    When: M22-beta, Instruments

  @OR-2363 @P3 @requirement
  Scenario: The instruments' tables still print their own plain text (split from OR-2101 at its closing)
    Wanted: The instruments' tables still print their own plain text (split from OR-2101 at its closing): the planning
      views, the experience and world gates' tables and the cold-play rounds' scores do not use scripts/tui.ts's
      meters | OR-2101 (the owner, 28 November: "colorized meters for most percentage things … a tiny TUI system for
      our instruments")
    Status: open (29 Nov)
    How: acceptance: the planning views, both gates' tables and the cold-play rounds' scores drawn with Tui's meters
      on a terminal, plain when piped (NO_COLOR), their numbers unchanged
    When: M22-beta, Instruments

  @OR-2365 @P3 @requirement
  Scenario: The screen's parts by part (scripts/screen-parts.ts, on screen-1128, not on main) keep no…
    Wanted: The screen's parts by part (scripts/screen-parts.ts, on screen-1128, not on main) keep no reading: the
      stats page reads scripts/screen-parts.last.json when there is one, as it reads the turn's attribution and
      frame-parts' | the stats-1128 builder, 29 November
    Status: open (29 Nov)
    How: acceptance: screen-parts.ts, landed, keeps its parts' medians (`{ parts: { <part>: { median } } }`) through
      LastReading when run as a command, and `scripts/support stats` shows them under a turn and its parts
    When: M22-beta, Instruments

  @OR-2390 @P3 @requirement
  Scenario: The nightly's costliest green browser spec, test/play-first-act-browser (385 s on the nightly…
    Wanted: The nightly's costliest green browser spec, test/play-first-act-browser (385 s on the nightly of 28
      November, a sixth of the lane): Play to the first meaningful action measured in twenty fresh browser contexts
      (warm and cold, at 1280 and 390, five runs each), each rolling a world. Not lowered: what it measures is the
      page's own clock, and a merged life cannot be cold twice | the lowering of 29 November (lower-1129)
    Status: open (29 Nov)
    How: acceptance: its readings taken into the experience gate's nightly instrument (OR-2191) with the runs and
      conditions it needs justified from repeated runs, or its runs cut where five tell no more than three; its
      ceilings never widened
    When: M22-beta, Instruments

  @OR-2392 @P3 @requirement
  Scenario: A browser spec pays a whole new life to reach a page
    Wanted: A browser spec pays a whole new life to reach a page: creation, the roll and the first frame (15 to 20 s a
      world on CI), most of the lane's cost once its stale waits are gone, where many specs test only what the page
      draws of a place a life has reached. Wanted: a started life loaded into the page from a fixture (a kept game and
      its world in the page's store, as Continue takes one up), so that a spec of the page skips creation where
      creation is not what it tests | the lowering of 29 November (lower-1129): every merge here saved a world start
      and nothing else
    Status: open (29 Nov)
    How: acceptance: a MonoBrowser helper that opens the page on a kept fixture life, proved on two specs with their
      before and after seconds
    When: M22-beta, Instruments

  @OR-384 @P3 @requirement
  Scenario: The ending's menu placed by the frame's tokens (book.css
    Wanted: The ending's menu placed by the frame's tokens (book.css: .ending-col) but measured by no spec: no browser
      walk reaches the end of a life. Wanted: test/menu-placement-browser's walk reaching an ending (a fixture where
      the company falls, or a probe campaign that ends), its two rows in the frame's column at both sizes | split from
      OR-380, 24 Nov
    Status: open (24 Nov)
    When: M22-beta, Instruments

  @OR-389 @P3 @requirement
  Scenario: The runner begins in a world past the title (bin/kyrie run --world …), so its agents never…
    Wanted: The runner begins in a world past the title (bin/kyrie run --world …), so its agents never meet the
      title's rows; the terminal asks them (TerminalPlay), the runner does not. Wanted: the runner's agents asking the
      engine's pages before play as rows ({"page":"title"}, its rows taken by their ids), as the page and the terminal
      draw them | split from OR-382, 24 Nov
    Status: open (24 Nov)
    When: M22-beta, Instruments

  @OR-761 @P3 @requirement
  Scenario: The world gate's distances count ways the company cannot yet take
    Wanted: The world gate's distances count ways the company cannot yet take: NoviceCountry.distances
      (scripts/novice-country.ts) walks every `connects`, hidden, unopened and needing alike, so the first dungeon's
      "near the way in" (its found light, provisions and gear, its companion within 30 minutes) counts the barrow's
      light-box rungs and now every delver's way down (OR-760) as if open from the start: rooms of the second level
      read as near the entry. Wanted: distances over the ways a fresh company can take (not hidden until a fact
      unknown, not unopened), the measure's reading made sound and its bands left as they are | OR-760's work, 25 Nov
    Status: open (25 Nov)
    When: M22-beta, World

  @WD-15 @P2 @requirement
  Scenario: The lab's aim-followers (autoplay `gold`, `follow`) realize none of Iscoed's invitations: they…
    Wanted: The lab's aim-followers (autoplay `gold`, `follow`) realize none of Iscoed's invitations: they take
      talk_to and never the topic behind it, go down the undertown and oscillate between two of its rooms, or follow
      another aim; Realized in the funnel rests on directed play
    Status: open (17 Nov): mission-22/world/slice.md; the invitations' decisive acts made deeds, the first look made
      to carry each count
    Note: moved from the buglist (29 Nov, map-1129): 29 Nov, map-1129: an instrument's capability wanted
      (aim-followers that realise the invitations), not a product contract broken
    When: M22, testing

  Scenario: An adventure's own specs are read in Kyr and held to the doctrine
    Spec: packages/kyr-lang/test/adventure-specs.test.ts
    In: an adventure's spec, read
    Test: reads each statement into its own kind, a measure as a measure

  @OR-5760 @P2 @requirement
  Scenario: An adventure spec begins from an opening its folder names
    Spec: test/small/spec-play-claims.test.ts
    In: the spec dialect's later claims, played both ways
    Test: a life begun from an opening plays its plays, then the spec's
    Status: closed (1 Dec, specs2-1201): `Opening <id> [with <company>] { Play … Roll … }` declared once in an
      adventure's specs (module.openings, beside module.specs; any file of its folder), named first in a Spec's `from`
      as a walk is; the spec's own `with` stands over the opening's company. Held by AdventureSpecLint (one opening,
      first; its walks among the fixtures; no id twice). scripts/spec-port.ts reads a helper of several statements
      (a top-level or a describe's, curried or not) as an opening: Quittance's annuitant, pip, surveyor and wake
      tests begun through begin, start, talked and trusted moved
    When: M22-beta, Instruments

  @OR-5761 @P2 @requirement
  Scenario: An adventure spec claims a count of choices, someone nowhere and the time
    Spec: test/small/spec-play-claims.test.ts
    In: the spec dialect's later claims, played both ways
    Test: counts the choices that match
    Status: closed (1 Dec, specs2-1201): `Expect 2 choices "Hold".`, someone nowhere as Kyr already says it
      (`Expect count(at(bg_girl, ?place)) == 0.`, proved both ways on the Scuttled Barge), `Mark minutes.` and a bound
      on a change (`Expect measure minutes >= 180 more.`), the warning a grave act asked (`Expect asked "lent and not
      given".`), and `Mark page.` with `Expect told since "…"`; each held and failed by SpecPlay in
      test/small/spec-play-claims
    When: M22-beta, Instruments

  @OR-5870 @P3 @requirement
  Scenario: A fixture campaign with a module of its own has a place in its adventure's specs
    Wanted: The Lull's party, strong and revised campaigns and the Quiet in the Sky's revised name a module of their
      own fixtures (test/fixtures/the-lull/revised/module.json: the adventure's sources and a company.kyr). Moved into
      data/adventures/<id>/specs, that module would be read by every census of data/**/*.kyr; so their 8 tests stay in
      test/ (the-lull, the-lull-revised, quiet-in-the-sky-revised). Wanted: a place for a spec's own module (a fixture
      folder the censuses pass over, or the company written as the spec's `with`), so that they move
    Status: open (1 Dec, specs2-1201)
    When: M22-beta, Instruments

  @OR-5871 @P3 @requirement
  Scenario: An adventure's walks have one home, its specs' walks.json
    Wanted: The port copied the phases of the fixtures its specs play (test/fixtures/the-lull/law.json and the like)
      into each adventure's specs/walks.json as <name>_<phase>, and left the files, which the supports (Lull.fixture,
      Pellam's and Gaunt's steps), the placed and wander specs and the playtest transcripts (doc/adventures/*/playtest,
      bin/kyrie play --steps) still read. Wanted: as Fair Weather did, each reads its walks from specs/walks.json and
      the copies in test/fixtures go, for the Lull, the Liberty of the Ice, the Grand Tour, A Winter in Carth and the
      Quiet in the Sky
    Status: open (1 Dec, specs2-1201)
    When: M22-beta, Instruments

  @OR-5872 @P2 @requirement
  Scenario: A Liberty walk ends the same by the page's way as by the support's router
    Wanted: Pellam.play walks go:<room> by a router of its own (any way open, visible and unbarred), which the port
      writes as the page's own >pellam__<room> (Journey.way: dry ways first, nothing watched against the company).
      Thirty Liberty specs hold either way; two do not reach their ending by >: the Ring for a plain warrior and the
      second night on foot (both end at the flight under Pellam's router, and at Swan Lane or the Hay Stairs by the
      page's). Kept in test/ by hand. Wanted: the walks re-recorded by the page's way, or the difference named (a
      watched way the old router took), and Pellam's router retired for Journey's
    Status: open (1 Dec, specs2-1201)
    When: M22-beta, Instruments

  @OR-5873 @P3 @requirement
  Scenario: An adventure spec says what the seven adventures' supports still say for it
    Wanted: The spec dialect's next statements, from porting the Parliament of Books, the Liberty of the Ice, the
      Grand Tour, Low Water, A Winter in Carth, the Lull and the Quiet in the Sky (scripts/spec-port.ts): a support's
      own waits (Gaunt.until to an ending, Bowl.untilNight and untilComplete, until(g.watch + 150)), a support's verbs
      given the journey as an argument (Bowl.x(j, …), Calamy.play(j, … go:room)), claims of either of two truths
      (`||`, .every, .some, a for over a list of facts), words told since a step counted back (said(j, j.taken.length -
      1)), a pattern of words rather than words, a stall's wares (screen().trade), and a checkpoint resumed. Each a smallest Kyr-shaped form, proved both ways, so that the tests left in those files move
    Status: open (1 Dec, specs2-1201)
    When: M22-beta, Instruments

  @OR-5762 @P3 @direction
  Scenario: The specs that set the company down by fiat are rewritten as play or kept as fences
    Wanted: 38 of Quittance's remaining tests and Fair Weather's one set the company down or write the world by fiat
      (Ds.at, Ds.put, j.put, j.assert): the doctrine's first point refuses them a statement. Each is played to (a walk
      of its folder) or kept in test/ as a fence named for why, and the seed searches and loops (12) become a seed
      drawn by a Deem table or a fence
    Status: open (1 Dec)
    When: M22-beta, Instruments

  @OR-5763 @P3 @requirement
  Scenario: An adventure's placement in a drawn world said by its specs
    Wanted: leaven-placed and skeel-placed, the browser specs and the reach specs play a drawn world, not the
      adventure's campaign: a spec form begun in a drawn world (seed, origin), a set-out pressed on the map, and claims
      of a province's place (its way in, its distance from the first town), so that they move too
    Status: open (1 Dec)
    When: M22-beta, Instruments

  @OR-6120 @P1 @requirement
  Scenario: The health page: one dated line a reading, instant, never an unread zero
    Spec: test/small/health-page.test.ts
    In: the health page
    Test: says a stale reading "not measured since", and a missing one "not measured", never a number
    Status: closed (1 Dec, meter-1201): the owner, 1 December ("the meter is baffling … sharper, shorter and
      human-facing, and return immediately: a query of documents generated by other processes … make it honest if we
      use it"). The nightly's health job writes doc/architecture/health.json and health.md (scripts/health/page-write.ts:
      the experience gate's, the world gate's and the Atlas census's readings tonight, and what the tree holds: the
      owner's verdict, the latest cold round, the slice's P0/P1, the features represented, parity, the ratchets, the
      exit conditions) and commits them to main; `scripts/support health` prints the page from the json in about 15 ms
      (scripts/health/page.ts, read without the setting's preload). A line a reading, dated and whence; a reading older
      than its freshness said "not measured since …"; no headline and no tree scores. The old meter stays behind
      --full and --sources
    When: M22-beta, Instruments

  @OR-6121 @P2 @requirement
  Scenario: The world gate reads combats a game day off the core loop
    Spec: test/small/quantity-days.test.ts
    In: a life's days, read by the world gate
    Test: reads combats a game day pooled over the census walks, the five-expedition lives said beside them
    Status: closed (1 Dec, meter-1201): the owner, 1 December ("even off the Gladiator start and not led along the
      core loop, aim for 1–2 combats per day"). scripts/quantity/days.ts: the census walks' fights over their game
      time, pooled (a fight is too rare to read a rate from one walk's hours), held in the band 1 to 2; each walk's,
      and the five-expedition lives' (their trips now keep fights and game minutes), said beside it. First reading,
      local: 2.18 a day, out (12 fights in 5.5 days: golden walk 1.27, iscoed 4.47, a1 10.96, thorn 1.34); on the
      core loop, s0 4.39, s4 4.37, s7 2.77. The band out is OR-6124
    When: M22-beta, Instruments

  @OR-6122 @P2 @requirement
  Scenario: The world gate reports the Atlas colours a life is offered and takes
    Spec: test/small/quantity-days.test.ts
    In: a life's days, read by the world gate
    Test: reads the Atlas's colours each walk was both offered and took, and each colour's offers and takes
    Status: closed (1 Dec, meter-1201): the owner, 1 December ("exposure to the different Atlas colours"). Each press
      of the census walks: the rows shown by colour, and the colour of the row taken (the act done matched to the
      row that does it: its name, its arguments among the act's, a journey by its legs). A report: the median walk's
      colours both offered and taken, of five, and each colour's offers and takes. First reading, local: 4 (golden
      walk 4, iscoed 5, a1 4, thorn 2); blue 545 / 26, gold 183 / 114, green 54 / 8, red 46 / 5, violet 6 / 2. The
      floor wanted is OR-6125
    When: M22-beta, Instruments

  @OR-6123 @P2 @requirement
  Scenario: The world gate reports the words a player has never seen, hour by hour
    Spec: test/small/quantity-days.test.ts
    In: a life's days, read by the world gate
    Test: reads new words hour by hour, the measure the walks' second hours, a part hour under fifteen presses dropped
    Status: closed (1 Dec, meter-1201): the owner, 1 December ("interest of choices … how many new words a player
      sees as time goes on"). Each press of the census walks: the words of its rows, its scene's lines and what its
      acts told (each event's response, perceptions and voiced lines) never shown before; the curve an hour of sixty
      presses at a time, the measure the median walk's second hour. A report. First reading, local: 504 (iscoed h1
      1293 h2 507, a1 h1 1055 h2 504, thorn h1 1037 h2 250; the golden walk is under an hour of presses)
    When: M22-beta, Instruments

  @OR-7214 @P2 @requirement
  Scenario: An adventure's specs claim what matters, over every seed, never one seed's draws
    Wanted: An adventure's specs claim what matters, over every seed, never one seed's draws: "the seed journey draws the
      crust 1, 3, 2" pins the dice, not the adventure, and breaks on any change to how rolls are keyed; what matters is
      a property (every leg one thin place, on one of three sides; worlds draw differently; the pilot hears true but on
      her deaf side) | the owner, 2 December: "this isn't a spec; it's too magical and coupled to a bunch of specific
      details … our testing layer can't express what's important"
    Status: open (2 Dec)
    How: Kyr's specs gain claims over collections and over a set of seeds (every, some, differ), with OR-7213's
      sequences; the adventures' pinned draws (29 spec files assert measures) rewritten as properties; the test
      doctrine for adventures (the owner, 1 Dec) states it
    When: the language lane, filed 2 Dec

  @OR-7364 @P2 @requirement
  Scenario: Long-horizon runners: each calling's vanilla life played until it dies
    Spec: test/soak-life.test.ts
    In: The long-horizon soak
    Test: plays one life to its cap or its death and records it
    Status: closed (3 Dec, soak-1203): the owner, 3 December ("leave a few 'long horizon' runners going continuously
      … see which one can stay alive the longest"). scripts/soak/soak.ts plays each calling creation offers
      (making.json: warrior, mage, thief, monk, ranger, mystic) vanilla, alone, by the world gate's careful expedition
      policy (QuantityExpeditions, given a Watch), expedition after expedition until it dies, is stuck, or reaches its
      cap (sixty game days or sixty expeditions; twenty minutes' budget), its seed drawn from s0, s4, s7 by the run's
      number. Every command is read against the autoplay laboratory's invariants (SoakWatch: creatures, offered,
      party, faces, told, time; a round trip once an expedition), and a throw is kept with its turn before the policy
      swallows it. Each life records days, expeditions, deepest level, cause of death, coin and a per-expedition
      curve of coin, level, hit points and gear. .github/workflows/soak.yml runs one job a calling every six hours,
      its history in the actions cache; the nightly's health page reports the longest lives, not scored. Its first
      local lives (s4, twelve expeditions) flushed OR-7365 and OR-7366
    When: M22-beta, Instruments

  @OR-7492 @P3 @direction
  Scenario: An arena of lives: several headless runners watched at once, and joined
    Wanted: Several simple strategies walking the world as headless runners, realised as views one can watch (first
      in the terminal) and at the limit intervene in; their lives unfolding at once, and when the company gathers,
      the view collapses to one. Or begin as now, companions coming one at a time and staying near where they were
      left | the owner, 4 December ("I just love the idea of watching multiple lives unfolding at once"; deferred)
    Status: open (4 Dec), deferred
    When: later, Instruments

  @OR-7493 @P1 @requirement
  Scenario: Beta readiness made objective, and the reasons for a bad hour encoded as its components
    Wanted: The readiness meter measures as objectively as it can: the owner's fun verdict weighs little or nothing;
      World is the share of its measures held, not 100 less 15 a breach ("37 of 46 world measures hold" read 0);
      breadth is the feature map covered against the defects open on it; and the reasons for a subpar play become
      components that a machine reads: no gamebreaker (no P0 or P1) in the first fifteen minutes of play, ratcheted
      down by class of violation as the kernel and Kyr make them enforceable | the owner, 4 December ("this whole
      metric should be as objective as possible")
    Status: open (4 Dec)
    How: acceptance: scripts/health/page.ts's columns rescored so; the first fifteen minutes' gamebreakers counted
      by the golden walk and the cold-play rubric, held only to fall
    When: M22-beta, Instruments

  @OR-7710 @P2 @requirement
  Scenario: Desktop contact sheets of the core pages
    Wanted: The contact sheets take desktop shots of the core pages: the title, creation, the resting scene, a fight, a
      conversation, the world map and the character sheet | the owner, 6 December
    Status: open (7 Dec, register-1207)
    How: scripts/contact-sheet gains the seven pages at a desktop size
    When: M22-beta, Instruments

  @OR-7730 @P2 @requirement
  Scenario: Colour-craving and colour-averse walkers, and a census of their games
    Wanted: Bots between walkers and frontier models: walkers that crave or avoid an Atlas colour, with a census of the
      distance between their games (places, fights, endings), so that variety is measured by play | the owner, 6
      December
    Status: open (7 Dec, register-1207)
    How: five craving walkers and five averse on the reference seeds; the census in the world gate
    When: M22-beta, Instruments

  @OR-7731 @P2 @direction
  Scenario: A system-one player: a small model on the headless runner
    Wanted: A cheap player driven by a small model, reading the engine's question on the headless runner and choosing by
      it | the owner, 6 December
    Status: open (7 Dec, register-1207)
    How: on the play log (OR-7733)
    When: M23, Instruments

  @OR-7732 @P2 @direction
  Scenario: A cheap bot rescues the princess and slays a dragon in 200 steps
    Wanted: The target: a cheap bot rescues the princess and slays a dragon within 200 steps, with many outcomes at that
      scale | the owner, 6 December
    Status: open (7 Dec, register-1207)
    How: a fixture world first; then the reference game
    When: M23, Instruments

  @OR-7733 @P2 @requirement
  Scenario: A durable play log, one line per decision
    Wanted: Play kept as training data: one JSON line per decision, keyed by engine ids (the run, the character's brief,
      the scene's rows with their ids, labels, Atlas tone and promotion, the choice, the world's change) | the owner, 6
      December
    Status: open (7 Dec, register-1207)
    How: written by the runner and the walkers; a schema spec
    When: M22-beta, Instruments

  @OR-7734 @P3 @direction
  Scenario: A play day, once the game is varied
    Wanted: A day of many plays logged (OR-7733) once the game is varied enough to be worth learning from | the owner, 6
      December
    Status: open (7 Dec, register-1207)
    How: after OR-7733 and the variety ratchet
    When: M23, Instruments

  Scenario: A walker that meets a fight fights it through, never hanging
    Spec: test/small/walker-fights.test.ts
    In: a walker that meets a fight
    Test: fights it through by the company's tactics and returns, never hanging

  @OR-8330 @P2 @requirement
  Scenario: test/ ordered by the feature map, not spread on the table
    Wanted: The 1,344 specs at test's root moved to test/<aspect>/<capability>/ by the capability whose met scenario
      names them, by a move script that carries every key naming a spec by path (timings.json, lanes.json,
      quarantine.json, canary.json, the feature files) in the same commit; test/small, support and fixtures stay; specs
      no scenario names listed, then each given its capability or retired with its reason. Acceptance: test's root holds
      folders alone; every lane's count unchanged by the move | the owner, 12 December
      (asks/2026-12-12-kyrie-namespace.md (archived: docs-decisions-2026-12-28); doc/design/kyrie-front-door-2026-12-12.md (archived: docs-prune-2026-12-28))
    Status: open (12 Dec)
    When: M22-beta, Instruments

  @OR-8414 @P2 @requirement
  Scenario: A world canary pays only for what it asks of the world
    Spec: test/adventure-library.test.ts
    In: a world of every adventure
    Test: holds every adventure as a province of the first country, each told of in its towns
    Sources: the coordinator's round 20 (10 December): the file at 21.4 s on CI (48553141062), its third test 16.7 s
    Status: closed (10 Dec, library-1210): what the first country holds and tells is read from the world as assembled
      (the region's declared values: test/support/region-acts), no session begun; going into a province by its road is
      test/thrume's, as each placed adventure's is its own. The file cold on a fresh parse store 17.2 s to 7.3 s
    When: M22-beta, Instruments

  @OR-8415 @P2 @defect
  Scenario: A conversation's leave kept in view at a desktop's and a phone's size, as the turn asks its question
    Spec: test/set-out-origin.test.ts
    In: a life set out from Play
    Test: asks your brother what he means to do as the talk opens, and has the road to your father for its way on
    Sources: OR-8425 (frame-browser's 1440 by 900 and 390 by 844 red on main, at d8b1b99ff as well; CI's push runs only
      820 by 1180, the night's browser lane all three, red there unread)
    Status: closed (10 Dec, library-1210): not a topic lost: since OR-2324 (cec62b641) turning to your brother from the
      place asks the word its four led him for at that press (FourAsks.after), and the spec had looked for it among the
      rows after. The spec follows: the question is on the page as the talk opens, his answer goes on, the leave in
      view; all three sizes pass in a browser (one run, this machine). Held headless by test/set-out-origin (the page's
      own engine host). The night already runs every size (scripts/test-lane.ts browser); its red was unread
    When: M22-beta, Instruments

  @OR-8441 @P2 @requirement
  Scenario: The key pages sheeted at a large desk's size each night
    Spec: test/small/push-lane.test.ts
    In: the nightly contact sheets
    Test: draws the key pages at a large desk's size too
    Wanted: The contact sheets' nightly job adds 1920x1440 for the key pages: the title, creation, the first hour, a fight and the rail, in a folder of their own beside the nightly's sizes (some walks only, no ratchet). Acceptance: the nightly's artifact holds the 1920x1440 pages; the walk reaches every page at that size | the owner, 13 December, afternoon (asks/2026-12-13-contact-sheets-review-journey.md (archived: docs-decisions-2026-12-28))
    Status: closed (13 Dec): .github/workflows/contact-sheets.yml's scheduled run sheets title, make, hour, fight and rail
      at 1920x1440 into contact-sheets/desk; run here at that size: 37 pages, none missed, no breach of the frame, one
      line below AA (a fight's blow, 4.38:1, OR-8444)
    When: M22-beta, Instruments

  @OR-12570 @P2 @requirement
  Scenario: The contact sheets show the Spectrum's foes
    Spec: test/fight-fit-browser.test.ts
    In: a fight that fits its window
    Test: the Spectrum's foes stand in the light, 2 against 3
    Wanted: Every sheet of a fight in the Spectrum shows no foes at all, so a page looked at every night was never seen as a
      player sees it. The sheets open their pages from files, where the browser refuses the painter its pictures' pixels.
      Acceptance: a page opened as the sheets open it draws each foe | the lead, looking at the nightly sheets of 23, 25 and
      27 December
    Status: closed (27 Dec, fight-1227): the sheets, the lookbook's and the arcana's open their browser with the page let read
      the pictures beside it (MonoBrowser.pictures), and the spec opens its pages the same way and finds each foe drawn
    When: M22-beta, Instruments

  @OR-8479 @P2 @requirement
  Scenario: A ratchet-zero party: every open ratchet driven toward zero
    Wanted: Every ratchet in ratchets.json and the quality and quantity baselines listed with its value, its gap to zero and what zero would take; the cheap ones driven to zero first, each its own commit, the party held over the next days. Acceptance: the census written, and the count of ratchets at zero risen | the owner, 13 December, evening (asks/2026-12-13-ratchet-zero.md (archived: docs-decisions-2026-12-28))
    Spec: test/small/ratchet-census.test.ts
    In: the ratchet census
    Test: finds every ratchet a spec holds as a constant, none with its pattern gone
    Status: closed (24 Dec, triage-1224): the census is written and read again whenever asked
      (scripts/ratchet-census.ts: every family of ratchets.json with its ratchets not at zero and their sum, and the
      ratchets a spec holds as a constant), its account of the cost of zero for each at
      doc/architecture/mission-22/beta/ratchet-census-2026-12-10.md (archived: docs-prune-2026-12-28). The count at
      zero rose: the canon's rule constants 1 to 0 (71f66cdcc), the layers' edge from the headings to the vantage 1
      to 0 (e10501c1f), and the page's reads of words and of id spellings at none since 21 December
      (test/small/text-inference-ratchet). The census had lost those last two, their pattern gone with the number;
      it reads them as zero again, and the spec holds that no pattern is lost. The census lists the ratchets still
      open, each with its gap · before: open (13 Dec)
    When: M22-beta, Instruments

  @OR-8480 @P2 @requirement
  Scenario: The file limit tightened by five, to see where the logic centres
    Wanted: max-lines 380 to 375: the files that break it listed as where the core logic centres, each split along a seam the code already has, never merely to meet the number. Acceptance: the lint passing at 375, the list of the files split and their seams written down | the owner, 13 December, evening (asks/2026-12-13-ratchet-zero.md (archived: docs-decisions-2026-12-28))
    Status: open (13 Dec)
    When: M22-beta, Instruments

  @OR-8481 @P3 @direction
  Scenario: The patterns repeated across the largest files, and what they suggest
    Wanted: The obligations the largest files repeat (not their shapes), and the helpers, support classes, frameworks or language forms that would lighten the footprint, written up before anything is extracted | the owner, 13 December, evening (asks/2026-12-13-ratchet-zero.md (archived: docs-decisions-2026-12-28))
    Status: open (13 Dec)
    When: M22-beta, Instruments

  @OR-8482 @P2 @requirement
  Scenario: Each boundary's source lines held by a ratchet
    Wanted: A ratchet on the source lines of each architectural boundary (kyr-lang, the runtime, the player, the setting modules, web), read by the layers the import lint knows; each may only fall. Acceptance: the ratchets in ratchets.json, measured by a census script, held by a spec | the owner, 13 December, evening (asks/2026-12-13-ratchet-zero.md (archived: docs-decisions-2026-12-28))
    Status: open (13 Dec)
    When: M22-beta, Instruments

  @OR-8645 @P2 @requirement
  Scenario: Every instrument applies to a world of its own
    Wanted: The contact sheets draw Tethys's pages (its door, its first place, a talk, its company and character pages)
      at the sheets' sizes; the census and quality walks and cold play walk it as they do Westernesse; each instrument
      that reads only Westernesse says so by name or is made to read any world | the owner, 15 December
      (asks/2026-12-15-instruments-cosmopolite-hs.md (archived: docs-decisions-2026-12-28))
    Status: open (15 Dec)
    When: M22-beta, Instruments

  @OR-8661 @P2 @requirement
  Scenario: A stuck-finder for authors, over any campaign
    Wanted: "I keep getting stuck in a loop with Tethys and broken gold. Maybe there's some verification we can do
      mechanically to help authors identify places where things get stuck": one command an author runs on a campaign
      (Tethys first) that reports where the gold loops or stops and where no act leads on, by gold continuity and the
      bounded model checker over fragments (OR-8154), each finding at its line | the owner's play, 15 December, night (asks/2026-12-15-playtest-night.md (archived: docs-decisions-2026-12-28))
    Status: open (15 Dec)
    When: M22-beta, Instruments

  @OR-8665 @P2 @requirement
  Scenario: The push lane made cheaper by horizon
    Wanted: The lead's recommendation of 15 December, agreed by the owner: the 21 slowest test/small files (5–10 s,
      143 s of kept time) moved to the nightly unless one must fail a push; then the 2–5 s band (135 files, 382 s) moved
      off whole worlds to a Kyr fragment or the Tiny yard where a fragment proves it ("pay only for the semantics
      under test"), the world-starters census falling with each | the lead, 15 December
    Status: open (15 Dec)
    When: M22-beta, Instruments

  @OR-8673 @P2 @requirement
  Scenario: The combat engine's sides named for what they are
    Wanted: the two sides of a fight are typed `Team = 'fighters' | 'goblins'` (src/model.ts), the opposing side named
      for the first arena's foes; 33 uses in 19 files read `outcome === 'goblins'` as "the other side won", whatever was
      fought (the owner, 16 December: "it feels like this shouldn't work at all, it's so completely specific"). Renamed
      to the company and its opponents, with the kept traces and any saved game's sides re-pinned in the same change |
      the owner, 16 December
    Status: open (16 Dec)
    When: M22-beta, Instruments

  @OR-8738 @P1 @requirement
  Scenario: The cold-play bots refreshed, and their scores the acceptance
    Wanted: "don't gate on human play, just try to close the register and maximize scores with cold play bots (it seems
      like these might need refreshing)". The cold-play rounds run again on the current page (the reference loop's
      rubric), the agents' kinds refreshed, their scores held by the exit's condition 7 and reported each night they run | the owner, 19 December (asks/2026-12-19-opening-variation-economy.md (archived: docs-decisions-2026-12-28))
    Status: open (19 Dec)
    How: refreshed so far (open-1219): the runner's prompt to version 2 (the player scores nothing), the kit's file
      rules (a log had never been written: "Edit(/var/…)" is read from the project's root; "//" is absolute), and a
      judge of its own (scripts/cold-play/judge.sh). Three rounds on the runner judged 45, 39 and 36 (OR-8777). Left:
      the page's rounds, the round records (doc/cold-play/rounds) and the nightly report
    When: M22-beta, Instruments

  @OR-9254 @P3 @requirement
  Scenario: A party of the tenth level met in the middle of its history
    Wanted: A tester asks for a party of the tenth level and gets one with a past: the fights it won and the scar one
      of them carries, the gear it found and bought, the house it lodges with, the places it knows and the enemies it
      made, all coherent with the world it stands in. From there it plays on, and whether the tenth level is a good
      game is tested without anyone grinding to it. The same at the fifth, fifteenth and twentieth | the owner's
      archaeology, 21 December (asks/2026-12-16-archaeology.md, D11)
    How: a fixture generator that plays a life forward headless (OR-8473's advance) or composes a plausible history
      under the world's invariants, levels 5, 10, 15 and 20; a census of what high-level play offers
    Status: open (21 Dec): recorded, not activated; in no slice or queue

  @OR-9697 @P3 @direction
  Scenario: Telemetry, a play server and a play API, for smoke-testing production directly
    Wanted: "I was thinking we could add telemetry but maybe overkill while it's just me? It's maybe a good argument for
      a tiny neon db and a fledgling play server on fly as the production environment (incidentally a play API would
      make smoke-testing prod more direct possibly?)" Read by the lead the same day: not on Beta's critical path. The
      flight recorder (OR-9661) keeps its record on the device; a one-endpoint report sink becomes worth it when copying
      by hand is the bottleneck; the play server, a tiny Neon database and a play API belong with Gamma's platform work.
      Acceptance: a production smoke walk played through the play API against the deployed build | the owner, 23
      December (asks/2026-12-17-design-threads.md), the first message
    Status: open (23 Dec)
    How: M25 at the earliest; the runner's protocol the play API's first shape
    When: M25, Instruments

  @OR-9663 @P1 @requirement
  Scenario: Arrays spread as one call's arguments are counted, and their count only falls
    Spec: test/small/spread-arguments.test.ts
    In: arrays spread as the arguments of one call
    Test: are no more than they were (23 December, OR-9662), by form
    Status: closed (23 Dec, hang-1223): the cheapest rung for the class of the iPad hang (OR-9660) and of OR-9640 and
      OR-5351: push, unshift, splice, Math.max, Math.min, String.fromCharCode and apply with a spread argument,
      counted in src/, web/ and packages/, the ceiling lowered as each is folded (Math.min 46 to 39 on 23 December)
    When: M22-beta, Instruments

  @OR-9664 @P1 @requirement
  Scenario: The first hour played in WebKit
    Spec: test/small/start-shield.test.ts
    In: the nightly acceptance funnel
    Test: gates the WebKit first hour alongside the other browsers (OR-9664)
    Status: closed (r5). Hosted job 156639246862 passed eight cases including first actions at 1280 and 390,
      warm and cold, the gold walk and the phone creation walk. After that green run the nightly counts
      WebKit failures. This exercises JavaScriptCore on Linux. OR-9660 still needs the iPad recording.
    When: M22-beta, Instruments

  @OR-9866 @P1 @requirement
  Scenario: A cold run that fails the basic elements is a failed run, patched and run again
    Wanted: A cold run that fails the basic elements (a softlock, a hang, a lost or false state, an act that lies, a
      control that does nothing, a consequence untold, the gold round or silent, an unforeseeable death, a P0) is a
      failed run: no score, each failure filed P0 or P1 and patched at once by the cheapest rung, the same run (world,
      kind, size) run again on the patched main; a run that passes is scored with no caps (doc/cold-play/rubric.md,
      the reference loop's version 3). The health page reads failed runs and scored runs apart | the owner, 24
      December (asks/2026-12-17-cold-play.md)
    Status: open (24 Dec)
    When: M22-beta, Instruments

  @OR-9867 @P1 @requirement
  Scenario: Cold runs on version 3 until three pass in a row
    Wanted: Cold runs on the reference loop's version 3, one kind at a time on today's main (careful-reader,
      impatient-presser, gold-ignorer, a phone's size among them), each failed run mended and run again, until three
      runs in a row pass: the clean data the owner asked for. The owner: "We need clean data here, I can't be the only
      one playtesting" | the owner, 24 December (asks/2026-12-17-cold-play.md)
    Status: open (24 Dec)
    How: temper and screen varied apart (a careful reader on a phone, an impatient one at a desk), more than one world,
      and the way in the page gives; a run failed breaks the row, read in the order played (DR-411)
    When: M22-beta, Instruments

  @OR-9970 @P2 @requirement
  Scenario: The register merged by row id, by hs, only where it is no slower
    Wanted: hs's register merge driver (hs register merge BASE OURS THEIRS: the register merged by row id, a conflict
      only where both sides changed one row) tried as the merge driver of doc/architecture/bugs.md and the feature
      files on a branch for a few days, against scripts/landing/resolve-register.py: the hand resolutions of register
      files counted before and after (24 December: about six by hand, and twice the resolver said it had resolved and
      left markers). Adopted only if it is never slower and never needs more hands; else left, and hs register similar
      tried the same way for duplicate rows. The owner: "As long as it doesn't slow us down … I don't want it to be
      something we stumble on adopting" | the owner, 24 December
    Status: open (24 Dec)
    When: M22-beta, Instruments

  @OR-9999 @P1 @direction
  Scenario: Completeness in the exit, and the content pipeline's bottlenecks seen
    Wanted: Some small share of the exit's criteria is completeness (paintings and backgrounds used), and the content
      pipeline's bottlenecks are seen: where content waits between defined, usable, aligned, placed, useful and
      integrated (scripts/census/item-pipeline.ts and its kin for spells, creatures, paintings, backgrounds), so that
      a hold on content is a choice read off the pipeline, never an accident | the owner, 24 December
      (asks/2026-12-17-encyclopedia-design.md)
    Status: open (24 Dec)
    When: M22-beta, Instruments

  @OR-10484 @P2 @requirement
  Scenario: The language, expressivity and maturity tracks are read each night like the rest
    Spec: test/small/health-tracks.test.ts
    In: the three tracks
    Test: are read from the gates, the registers and the censuses, each figure with its source
    Wanted: One generated reading of the three tracks beside the health page's: the language gates met, the expressivity
      probes by ripeness, the maturity properties and the extraction gate's counts (word reads, the player's imports of
      the runtime), and each track's open rows; read by hand until then, on the sprint's page | the owner, 28 December:
      "please make sure we're tracking the language/expressivity/maturity tracks"
      (asks/2026-12-22-land-the-rules-and-pace.md; DR-356)
    Status: closed (28 Dec, tracks-1228): scripts/health/tracks.ts, written into the health page by the nightly, with what
      moved since its last reading. gates.json declares the six properties, the extraction gate's six conditions and the
      20 probes, each by the rows it waits on or the spec that proves it; a probe is ripe when its rows are done and it
      lacks nothing that no row names. What nothing measures is said not measured. A report, never a gate
    When: M22-beta r5, Instruments

  @OR-11195 @P2 @requirement
  Scenario: What more of the game costs is read as the world grows
    Wanted: A small set of readings, each with one thing held and one grown: the conditions tried an act against the
      situations installed; the schemas grounded where the company stands against the people far off; the approaches
      weighed at one obstacle against the spells known; what is made before the first press against the country's far
      towns; and the lines of the engine changed to bring in a new spell, brick or obstacle. Counts of work beside
      times, the small forms run in test/small and the world's own in CI. Acceptance: each reads the same twice, each
      has a kept slope that only falls, and a planted regression of each kind is caught | the review of 24 December
      (asks/2026-12-24-arch-critique-marginal-cost.md): "the marginal cost of expanding the game"
    Status: open (24 Dec)
    How: the first form with OR-11194, whose acceptance it is; OR-8108 and OR-11187 already part the press at once from
      what is made after it
    When: M22-beta, Instruments

  @OR-10795 @P3 @direction
  Scenario: A wall of lives being played
    Wanted: Lives played without a person go on in many worlds and stations: any can be taken up as it stands,
      and a page shows them side by side as they are at that moment. The long lives are played already, and kept
      by no page | the owner, 29 November: "a row of squares with their screens projected at that moment"; found
      in the transcripts and never filed (asks/2026-12-23-found-in-transcripts.md)
    Status: open (28 Dec)
    When: M23, Game

  @OR-11282 @P1 @requirement
  Scenario: A life that takes up an intention and keeps it comes to its end, or is told why not
    Wanted: The led lives follow whatever the page leads with at each moment, so a thread lost is never seen. A walk that
      takes an aim, a favour or a job offered to it and holds to it until it is met, lost or beyond the company: at every
      press a step, a bar said, or a wait said; no round of places walked with nothing changed; the end acknowledged and
      something offered after. The first press where the page leads away from what was taken up is kept | a review the
      owner passed on, 24 December (asks/2026-12-24-around-what-matters.md; DR-411)
    Spec: test/small/held-night.test.ts
    In: what is undertaken, read every night
    Test: fails a night on which more is lost or less comes to its end, by more than a tenth, and names each thread lost
    Sources: OR-11282; DR-411
    Status: closed (26 Dec, batch-1226k): sixteen lives take up each aim, job and favour the page offers and hold to it
      for sixty presses at most (scripts/census/held.ts; test/held-walk), at each press a step, a bar or a wait
      said, or the thread kept as lost there; no round walked with nothing changed; what is offered after an end is
      read too. The first reading had 108 taken, 85 brought to an end and 7 lost where the page leads away; this one
      100, 78 and 2, with eighteen still held to when the walk let them go and four cut off by a death, nothing untrue
      said and no life stopped. A share of a hundred as small as those lost may rise by three before a night is red

  Scenario: An aim that the record has met is over, though the page goes on to its next part (OR-12931)
    Spec: test/held-walk.test.ts
    In: an undertaking held to from the page
    Test: is over as its own aim is met and the page goes on to its next part, and not where the page follows another
    Sources: OR-11282
    Status: closed (28 Dec, gate-1228). The way through the barrow's first level was met after twelve presses, and written as
      let go of unfinished after sixty, for the page had gone on at once to the level below. Sixteen lives read 79 in a
      hundred come to their end (52 of 66), where the same world had read 65 (35 of 54). Of the 14 others, 12 were still
      held to at the sixtieth press, all but one in the barrow or the old workings under the first town, whose first
      level alone took s4's warrior some 75 presses and three nights' beds; and 2 are mages who fell in a fight

  Scenario: What the specs' own play breaches of the telling is summed, one fault once
    Spec: test/small/watched.test.ts
    In: every press the specs make, watched
    Test: counts one fault once, whatever the world calls who it is of

  Scenario: Whoever or whatever was on the last page and is gone is accounted for in words
    Spec: test/small/gone-contract.test.ts
    In: whoever or whatever was on the last page
    Test: is gone without a word where nothing told says so
    Sources: OR-11382

  @OR-11283 @P2 @requirement
  Scenario: Coming back is told from wandering back
    Spec: test/met-night.test.ts
    In: what led lives meet, read every night
    Test: tells coming back from wandering back, and holds the wandering alone
    Sources: a review the owner passed on, 24 December (asks/2026-12-24-around-what-matters.md; DR-411)
    Status: closed (26 Dec, batch-1226a): each move onto ground already stood on is read by what the company has got, taken
      up or been told since it was last there, by whether the place has changed, by the rest it is led to and by the way
      it came (test/support/crossings); the night holds the first kind alone, ground lost (5 in a hundred moves of a
      middling life), and says every move back beside it till 26 January. Walking is counted by the press too, a journey
      one however many its legs: 53 in a hundred, where the legs had read 76

  @OR-11285 @P3 @direction
  Scenario: A rule's conditions are tried in the order that costs least, however they are written
    Wanted: Two orders of the same conditions differ by a hundredfold in facts read (temper_yields: 133,329 facts to
      1,182 when it was turned round by hand, OR-10286). The order is the engine's to choose, from what is bound, the
      index there is and how many facts a relation has; the answers and their order unchanged | a review the owner passed
      on, 24 December (asks/2026-12-24-around-what-matters.md; DR-411)
    Status: open (24 Dec)
    How: plain conjunctions first, the written order the oracle
    When: M22-gamma, Instruments

  @OR-11289 @P1 @requirement
  Scenario: A check on this machine has a budget, however many specs there are
    Spec: test/small/small-lane.test.ts
    In: the small suite within a budget
    Test: runs the cheapest until the budget is spent, and says which are left
    Sources: a review the owner passed on, 25 December (asks/2026-12-25-test-loop.md; DR-412)
    Status: closed (25 Dec, loop-1225): scripts/small-lane.ts spends 50 s of a CI runner's time over three processes, always on
      what was changed; CI runs every one in two parts and keeps their times
    When: M22-beta, Instruments

  @OR-11290 @P2 @requirement
  Scenario: Every small spec runs in two minutes on a quiet machine
    Wanted: 1,295 files are 580 s of a CI runner's time, and 1,612 s here on 25 December, some nine minutes over three
      processes, against 2 min 21 s on 18 December.
      The whole is brought under two minutes by its dearest made cheaper (a hundred files are half of it: the yard of the
      forecasts, the mill, the bar, the duels, the deep country), and never by a spec's claim dropped | a review the owner
      passed on, 25 December (asks/2026-12-25-test-loop.md; DR-412)
    Status: open (25 Dec): held from growing by a ratchet (small.whole)
    How: OR-11291 and OR-11292 first, then the dearest families by the ledger (test/small-warm.json)
    When: M22-beta, Instruments

  @OR-11291 @P1 @requirement
  Scenario: A small world makes no page that its spec does not read, and none twice
    Wanted: Read over an eighth of the suite, 25 December: 594 pages built, 287 of them replaced unread, 17.6 s of 167; a
      quarter of the starts are of a fragment already started in that process, at 60 ms where a copy takes 1; and over a
      quarter of the suite 21 s of 68 of play were a walk already walked there. A page is built when it is read, an
      equal start is a copy, and a family's common walk is walked once, each copy as independent as a fresh one | a review
      the owner passed on, 25 December (asks/2026-12-25-test-loop.md; DR-412; asks/2026-12-25-world-determined.md, DR-414)
    Status: open (25 Dec): the page made lazy after a step was tried on 18 December and five specs leaned on its being
      drawn (doc/architecture/perf/inner-loop-2026-12-18.md); those five say so for themselves
    When: M22-beta, Instruments

  @OR-11292 @P2 @requirement
  Scenario: A decision of the page is proved from its rows, without the walk to them
    Wanted: A spec of which row leads, what is folded or how a line is said plays a whole opening to come to the rows it
      asks about. Such a decision takes its rows as given; one walk of each kind keeps the wiring proved | a review the
      owner passed on, 25 December (asks/2026-12-25-test-loop.md; DR-412)
    Status: open (25 Dec)
    When: M22-beta, Instruments

  @OR-11293 @P3 @requirement
  Scenario: A landing does not run again what CI has run of the same tree
    Wanted: A branch is run whole by CI, then gated here, then run again as main's. Where the tree gated is the one CI ran
      green, byte for byte, the gate reads that run and runs nothing | a review the owner passed on, 25 December (asks/2026-12-25-test-loop.md; DR-412)
    Status: open (25 Dec): the gate's own rebase and its measured ratchets make the tree another one most times, so the
      gain waits on their being made before CI's run
    When: M22-beta, Instruments

  @OR-11327 @P2 @requirement
  Scenario: A landing shows which of the register's rows and pins it takes away
    Wanted: A row closed, a pin retired and the pin that takes its place are three things, and the census of them is one
      list, so a loss by accident reads like a retirement. At landing the rows and the pins each show their own
      difference from main: "OR-7281 closed and kept, its old pin retired, OR-11254 its replacement" | a review the owner
      passed on, 25 December (asks/2026-12-25-haystack-98.md; DR-421)
    Status: open (25 Dec)
    How: ratchets/haystack-census.json read at the two shas by scripts/haystack.ts, printed by scripts/landing/gate.sh
    When: M22-beta, Instruments

  @OR-11328 @P3 @requirement
  Scenario: The haystack CI runs is the one a builder has, and says how old a reading is
    Wanted: CI's shadow run is pinned to 0.3.20 where a builder's own is 0.5.4. The newer one is pinned in a change of its
      own, its boundary coverage read, and the health measure shown with the hour it was taken | a review the owner passed
      on, 25 December (asks/2026-12-25-haystack-98.md; DR-421)
    Status: open (25 Dec)
    When: M22-beta, Instruments

  @OR-11668 @P2 @requirement
  Scenario: Every offer sampled is taken, each on a copy of the same moment
    Wanted: Two clients may draw the same act that does nothing. Each row a sampled page offers is taken on a copy of
      the company's own state, and what comes of it is held to the row: whom it names, what it costs, what it changes,
      and the receipt; one that asks first, or is broken off, comes to the step it promised | a review the owner passed on, 25 December
      (asks/2026-12-25-twenty-problems.md; DR-433, 6)
    How: scripts/offer-parity.ts, which compares the clients' offers, given the taking; OR-8843, OR-11053, OR-6195 and
      OR-8173 its first cases. What the observer of every press finds again and again (scripts/watched.ts) is made a
      small fixture here. Never in a run that is timed
    Status: open (25 Dec)
    When: M22-beta, Instruments

  @OR-7974 @P2 @requirement
  Scenario: A world begun in a spec costs its memory once a seed
    Wanted: (split from OR-7963, 7 December) A spec that begins reference worlds still peaks about 2 GB with no game kept and smol on (gold-to-help 2.06 GB, the contested opening 1.48–1.66 GB): a world is built afresh in each life, about 350 MB held once two worlds are built; two such specs side by side on a CI runner come near its memory. Wanted: a world begun cheaply in memory (a country shared between lives of a seed, or released as a life ends), or the heavy pins kept apart by the lanes | the lead, 7 December (r3-1213)
    Status: open (7 Dec)
    When: M22-beta, Instruments

  @MT-20 @P2 @requirement
  Scenario: The kept cold plays meet the undertown's three arrivals and fight them
    Wanted: (split from MT-15) the kept cold plays (cold 4 to 6, terminal-again, by test/support/before-rooms) still set the undertown's three arrivals aside (the cellar's rats, the crypt's bats, the adit's beetles): an assault nobody met then stalls a replay line for line. Read them as meant: the fight met, fought by the runner, and the play's next line asked after it
    Status: open (20 Nov)
    When: M22, lead

  @OR-9571 @P3 @requirement
  Scenario: A journey spec that reads no page keeps none
    Wanted: 28 journey specs still keep pages they never read (scripts/pages-unread.ts --list): their starts take a source, a company or one argument, or they are the night's, and were not switched mechanically | the maturity helper (rows-1222), OR-9568's remainder
    Status: open (22 Dec): acceptance: each begun with pages: 'read' where it reads no page, or read by the census as reading one, the ratchet at 0
    When: M22-beta, Instruments

  @OR-9562 @P3 @requirement
  Scenario: A fresh worktree's first ultrafast run is within eight seconds
    Wanted: A fresh worktree's first ultrafast run still takes 6.6 to 10 s against 3.4 to 3.7 s warm, though its seeded parse store answers every key (OR-9560: 0 to 6 keys written of some 843): the cost not yet read is outside the store (bun's own caches, the files' first reads, or a few keys made of something a worktree holds alone) | the maturity helper (monolith-1221, 22 Dec), measuring OR-9560
    Status: open (22 Dec): acceptance: the remainder read by layer (Costs, a profile of the first run), and a fresh seeded worktree's ultrafast within 8 s in three of three
    When: M22-beta, Instruments

  @OR-8134 @P2 @requirement
  Scenario: A cold round's judge is calibrated on the owner's play
    Wanted: The cold-play rubric read too kindly. The owner, 9 December: "How are our cold play scores so decent while the experience is so poor? I think our rubric needs work." The last scored round read 84 (5 December) while the owner's play of 9 December found seven P1s: the player scored itself on impressions, failures met capped nothing, nothing was counted. Version 2 of the reference loop is written (doc/cold-play/rubric.md: a judge scores, failures cap, anchored levels, the owner's plays as calibration; the reader accepts it, test/small/cold-play-health). A round's presses are counted from its log (OR-14173). Acceptance: the judge's calibration on the owner's play of 9 December under 50 before a version-2 round counts | the owner, 9 December (asks/2026-12-09-rubric.md)
    Status: open (9 Dec)
    When: M22-beta, Instruments

  @OR-14173
  Scenario: A cold round's presses are counted from its log
    Spec: test/small/cold-play-counts.test.ts
    In: the counts of a cold round
    Test: finds the outcomes, each the first time alone, and the presses that came to nothing

  @OR-8147 @P2 @requirement
  Scenario: A landing of documents alone runs the registers' specs alone, once a day
    Wanted: Landings cost fifteen minutes each, serially, docs included. The owner, 9 December: "definitely consider batching and not maxing out GH wall minutes just because we can here! Certainly obvious docs changes can be aggregated and batched once daily". A landing is rebase and check:fast (~4.5 min behind the heavy-run lock), test:small (~4 min), land.sh's wait for an idle main, and main's push CI (~5 min); on 9 December about ten docs-only commits each paid all of it. Acceptance: gate.sh runs the register specs alone for a landing whose changes are all under doc/ (registers, asks, designs, records); the queue takes a daily docs batch; the next code gate overlaps main's CI and never pushes onto red; the minutes a day's landings cost reported in the sprint's close-out | the owner, 9 December (asks/2026-12-09-batching.md)
    Status: open (9 Dec)
    When: M22-beta, Instruments

  @OR-12666
  Scenario: A blind player marks apart whether they followed what happened, and whether they could find what to do
    Spec: test/small/cold-play-health.test.ts
    In: cold-play evidence
    Test: reads the two marks a player gives in the place of clarity, and an older run's one as it was (OR-12666)
    Wanted: one mark of clarity asked both, and stood at 5 or 6 in thirteen runs of thirteen, whatever was mended. Two
      marks, each with what a 5, a 7 and a 9 mean, in the brief every player is given; a run before them read as it was
      | the lead, 27 December (DR-500)
    Status: closed (27 Dec, find-1228): briefs/common.md and scripts/cold-play/prompt.md ask the two; cold/window.json
      takes them as followed and found, and scripts/health/played.ts shows them beside the older runs' one
    When: M22-beta, Instruments

  @OR-12667
  Scenario: Whoever a page says is here has a row on a page of it, and those its turn does not name are counted
    Spec: test/told-of-census.test.ts
    In: whoever a page says is here
    Test: has a row on a page of it, and those the turn does not name are no more than the count kept
    Wanted: a census kept as a script, with a cheap spec that holds: nobody told of as here who has no row, and a ratchet
      for those neither among the four nor named on the turn | the lead, 27 December (DR-500)
    Status: closed (27 Dec, find-1228): scripts/census/told-of.ts plays the kept games of blind play again on the code
      as it stands; the spec holds the first steps of one of them (told-of.behind in ratchets.json)

  @OR-12963 @P3 @defect
  Scenario: A blind session plays the world it is asked for, and says the one it played
    Wanted: about.txt said tovenalu and the life was pufopude's: the world asked for was put on the front page's
      address, whose doors carry nothing on | careful-reader-v3-14, 27 December
    Spec: test/small/blind-address.test.ts
    In: a blind session
    Test: opens the game's own page where a world is asked for, and the front page where none is
    Spec: test/small/blind-address.test.ts
    In: a blind session
    Test: says the world the life was played in, once, whatever was asked for
    Status: closed (27 Dec, cold14-1228): with a world asked for the kit opens the game's own page, which reads it,
      and about.txt ends with the world played, by the life's own word. returner-v3-2 was misreported alike (talirawe
      asked for, nuvabefu played)
    When: M22-beta, Instruments

  @OR-12678 @P2 @defect
  Scenario: The count of led lives holds to nothing that only waits, by what the aim is and not by its words
    Wanted: Main's nightly read ten aims of a hundred lost and twenty-two presses of a hundred empty, eight of the ten
      the dead carter's penny, which waits for the tenth level: the count knew a waiting aim by its sentence, and the
      sentence had been bettered the night before (OR-12954) | main's nightly 52253267251, 28 December
    Spec: test/mint-rooms.test.ts
    In: Senn and the dead carter
    Test: wait, for a company the signpost turns back, and lead it into nothing
    Status: closed (28 Dec, join-1229): whether an aim only waits is asked of the aim (AimWaits.idle), by the page and by
      the count, never of its words; s4's warrior, who had held to the penny for sixty presses with nothing gold, lets go
      of it at once, and none of the lives' other nine aims comes to a press with nothing toward it

  @OR-13044 @P3 @defect
  Scenario: A blind session says a line the page draws twice running as drawn twice
    Wanted: "a second Strike at the crocodile showed no result": the page had told both misses, in the same words, and the
      kit dropped the second | impatient-presser-v3-9, P45 and P146, 28 December
    Spec: test/small/blind-address.test.ts
    In: a blind session
    Test: says a line the page draws twice running as drawn twice
    Status: closed (28 Dec, forecast-1229): "(drawn 2 times)" after it (BlindPage.said)
    When: M22-beta, Instruments

  @OR-13404 @P2 @defect
  Scenario: A blind session goes on past an ornament that has no words
    Wanted: The new creation page draws something hidden from whoever has the page read to them, and the blind player's
      kit took it for a control it had not listed: every press on the page failed | the village looked at, 28 December
    Spec: test/small/blind-address.test.ts
    In: a blind session
    Test: passes over what is drawn with no words to it, as a page read aloud would
    Status: closed (28 December, village-7): what is drawn with no words to it is passed over (BlindPage.said)
    When: M22-beta, Instruments

  @OR-13305 @P1 @requirement
  Scenario: A push is checked in about a minute, and the nightly is last night's run and no other
    Wanted: "Migrate anything to nightly that's keeping push checks running any longer than 1m or so"; "Nightly should
      just be last night's runs"; "we end up DDOSing ourselves because every branch fires off tens of github jobs".
      Acceptance: a push to main takes three jobs and under two minutes from end to end, a landing waits for nothing
      else, and no lane but the schedule's runs under the nightly's name | the owner, 28 December (asks/2026-12-28-the-push-in-a-minute.md, DR-521)
    Spec: test/small/push-lane.test.ts
    In: what runs when
    Test: checks a push in three jobs, runs every lane at night and by no dispatch, and any lane when it is asked for
    Status: closed (28 Dec, lanes-1228): a push to main takes three jobs, 52, 58 and 97 seconds long on the branch's
      second run, 1:49 from end to end where main's had taken fifteen jobs and eight minutes. A landing waits for its
      gate and nothing else; the slower checks have migrated to the nightly's lanes, no lane but the schedule's runs
      under the nightly's name, and what a person asks for is On demand's
    When: M22-beta, Instruments

  @OR-13332 @P2 @requirement
  Scenario: A red night says, for each lane, its first failure and the cheapest spec that shows it
    Wanted: The health page names each red lane of last night's run with the first test that failed in it, what it said,
      whether it failed the night before, and the cheapest spec that fails for the same reason, or that there is none |
      the review of 28 December (asks/2026-12-28-first-expedition-and-the-second.md)
    How: scripts/health/last-night.ts reads the run; the junit reports are kept as artifacts of each lane
    Spec: test/small/last-night.test.ts
    In: what a red night says of itself (OR-13332)
    Test: is each red job's first failure, what it said, whether it is new, and the cheapest spec that shows it
    Status: closed (29 Dec, night-says-1229): the night's run says it on its own page once it has ended red (the job "what
      was red" of lanes.yml), and `bun scripts/health/reds.ts <run>` says it here of any run: each red lane, the first
      test that failed in it and what it said, whether that failed the night before, and the cheapest spec that fails for
      the same reason, or that there is none. Tried on the run of 29 December (52529070973): four red jobs, each named
      with its own cause. The health page itself does not repeat it
    When: M22-beta, Instruments

  @OR-13306 @P2 @requirement
  Scenario: The specs too dear to keep as they are, made cheaper, put lower or retired
    Wanted: "Cheapening or retiring tests that are too painful to keep in their current form." Read from the kept times:
      the dearest twenty files first, each made to pay only for what it tests, or put lower, or let go with the reason.
      Acceptance: the whole suite's kept time is a third less, and no spec but a world walk takes over a minute | the owner, 28 December (asks/2026-12-28-the-push-in-a-minute.md, DR-521)
    Status: open (28 Dec, interface-1231). Read from two whole runs of CI's (52390422329 and 52406678511): 202 files take
      over a minute, 482 of the suite's 857 minutes, and most of them have grown since their time was kept. Where to
      begin: (1) the hard scans no-throw-s0, -s4 and -s7 (603, 798 and 458 s) and observations-court (283 s, 15 when it
      was kept) ask at every place, some 4,100 since every province is installed, where they were written for 300: ask a
      province's places on one seed of the three. (2) the-town-leads-on walks 23 of the provinces gold-path-census walks
      again whole. (3) screen-oracle (241 s, 27 when kept): four fifths of it is one reading asked afresh for every name.
      (4) first-hour.pin (892 s) is many lives; adventures-entered (1,006 s) was, and is three files, each life with a limit of its own (29 Dec). (5) standing-modules-found draws
      seven countries, first-deep-held ten, generated-ir eight, each twice. Tried and let go: drawing a tiny world's page
      only when it is read saves three in a hundred of the small specs. Mended: a check's member is looked up by id,
      where every entity of the world had been gone through for each row worded (6 in a hundred of screen-oracle).
      The kept times are taken again from the later run, but for the small specs and the canary: a runner's first file
      pays for the engine's own start, some eight seconds, so that a small spec reads three times itself there. Three
      walks of the canary have grown by half and more: thread-census (51 s to 110), honest-start (79 to 108) and
      story-names (64 to 94), which puts it over its 720 seconds (773).
      The small ones (29 Dec, small-ledger-1231): the fifty-nine with no kept time have theirs, each new one comes with
      its own (bun scripts/small-lane.ts --time) and none may be without. Made cheaper, in the ledger's seconds: six that
      begin a creation 13.4 to 2.7 (its catalog computed once a process), speech-prose 3.2 to 2.0, threads 1.5 to 0.1
      (its grid is menu-tree's). Twenty-two that walk a story, draw a country or read an instrument are in test/. Of the
      canary, story-names 61 to 29 and honest-start 81 to 60 on the lead's machine: each country and life begun once.
      Tried and let go: a tiny world's start shared between specs (1 in a hundred)

  @OR-13209 @P3 @defect
  Scenario: A led player who opens a look takes the row it was opened for
    Wanted: sent to sink the Seventh Dark's lamps, the honest player opened the look at them and took its first row,
      which sends them off on their wagon: the page had the other in gold | aims-1229, 28 December
    Spec: test/adventures-led.test.ts
    In: a company led by the page alone
    Test: is carried through ${c.adventure} from ${c.from} to ${c.to}
    Status: closed (28 Dec, aims-1229): HonestPlayer.step plays Promoted.for where the lead is a look
    When: M22-beta, Instruments

  @OR-13444 @P2 @requirement
  Scenario: A led life draws a fight's page, as the browser does
    Wanted: Every game in the browser kept a fight's page in place of the page its act was chosen from, and the gold
      stopped wherever a fight had been (OR-13441); no measure of ours could show it, for no led life drew a page while a
      fight waited: a blind player found it | impatient-presser-v3-11, P79, 28 December
    Spec: test/small/page-read-only.test.ts
    In: a reading of the page
    Test: has a fight's page among those that a led life draws, as the browser draws it
    Status: closed (29 Dec, loop-join-1): whoever plays by the glance (Glanced, and so the honest player, the presser and
      the loop's lives) draws each fight not foregone once, as it first waits for the company; the later turns, over the
      same moment of the record, it does not. With OR-13441's fault put back this spec and the one beside it are red. The
      loop's own counts are not: of five lives read so (kite's cleric draws 4 such pages, bakoru's thief 5, nuvabefu's 1,
      two of the villages none) each came to every milestone at the same press with the fault as without
    When: M22-beta, Instruments

  @OR-13447 @P2 @requirement
  Scenario: The loop's census counts as owed what is due for a thing done, and names what it leaves out
    Wanted: The loop read red (unmet 9, kept 4) for two led lives that went down again with something "owed": a
      hiring-man's four coin in advance, offered to whoever will dig for him from the second day. And two lives that
      look about were counted as owed what they had asked for and been given in the same room | loop run 52474710015,
      29 December
    Spec: test/town-needs.test.ts
    In: what a company come home is owed
    Test: is not a digger's four coin in advance, a job on offer, which is named beside
    Status: closed (29 Dec, loop-join-3): TownNeeds counts what is due by the page's rule (Owed.due), reads the room after
      every act of looking about, and names in the table whatever pays and is left out, so that a debt taken for an
      offer is seen there. Its cases are written by hand: the hounds and the wager are owed, the digger's advance is not
    When: M22-beta, Instruments

  @OR-13785 @P2 @direction
  Scenario: One world seen by the page, through MCP and by its talk alone
    Wanted: Several experiences aimed at and worked back
      from, each played three ways over several builds and seeds; what the engine made told apart from what a mediating
      agent made up; and what a player meant to do and could not, kept as what is missing | the owner, 30 December (asks/2026-12-30-beta-to-gamma.md, DR-627)
    How: acceptance: the circuit of OR-13780 played all three ways, its reading saying for each line whose it was, and its
      unmet intentions counted by kind beside OR-13301's
    Status: open (30 Dec)
    When: M22-gamma, Instruments

  @OR-13786 @P2 @requirement
  Scenario: The hosted play server is begun and brought up to date by one command
    Wanted: "could you make a `kyrie` command to start/restart the play server?" Eight steps were typed by hand, and
      the server stood 167 commits behind main | the owner, 30 December
    Status: closed (30 Dec): `bin/kyrie play-server status | start | restart | stop`; a restart keeps its rooms, takes
      the newest main, and goes back to the version before where that does not come up
    Spec: test/play-server.test.ts
    In: a small server in a tree of its own
    Test: is begun, brought to the newest main with its rooms copied, and ended
    When: M22-beta, Instruments

  @OR-13912 @P2 @requirement
  Scenario: What the hosted play server logs is read by one command
    Wanted: "There should be a `kyrie play-server logs` and maybe even `--tail`" | the owner, 30 December
    Status: closed (30 Dec): `bin/kyrie play-server logs`, a request to a line; `--tail` goes on as more comes, `--tunnel`
      is the tunnel's own, `-n` how many. Asked for again that night, that it be useful: each line says who, what in its
      row's words, the room, the world, the life, the place and hour, and why it was refused (PlayTrace); `--all` the rest
    Spec: test/play-server.test.ts
    In: a small server in a tree of its own
    Test: its log is told a request to a line, and followed as more comes
    When: M22-beta, Instruments

  @OR-13820 @P1 @requirement
  Scenario: The typecheck of the inner loop checks what changed, and keeps what it found
    Wanted: The whole program was checked afresh whatever had been touched, 3.4 GB and 11 to 19 s for the root, and
      check:fast came to 4.94 GB of its slot's 5 | the owner, 30 December (asks/2026-12-30-inner-loop.md, DR-640)
    Spec: test/typecheck.test.ts
    In: the typecheck by parts
    Test: checks nothing again where nothing changed, and a change of a body where it was made alone
    Status: closed (30 Dec, inner-loop-1230): tsgo's record and declarations kept in node_modules/.cache/tsc, part by
      part since OR-13822 (scripts/typecheck.ts). Nothing changed is under a second; a body edited, Campaign's or a
      spec's, one to two seconds and 0.8 GB
    When: M22-beta, Instruments

  @OR-13821 @P2 @requirement
  Scenario: The lint of what changed loads the changed files' program and not the tree's
    Wanted: One typed rule had the whole tree's program loaded to lint a file, 2.1 GB and 12 s | the owner, 30 December
      (asks/2026-12-30-inner-loop.md, DR-640)
    Spec: test/small/lint-changed.test.ts
    In: the inner loop lints what changed (OR-9508)
    Test: its types are read of the changed files and what they import, with what the tree declares of texts
    Status: closed (30 Dec, inner-loop-1230): every rule and limit as it was (scripts/lint-changed.config.mts); one file
      0.9 GB and 5 s, nine 1.2 GB and 8 s. Over 710 files with 17 breached on purpose the two lints said the same 34
    When: M22-beta, Instruments

  @OR-13822 @P2 @requirement
  Scenario: Specs and scripts read the sources as declarations
    Wanted: A declaration many files read is dear to change still (3.4 GB), and a fresh tree dearer (4.0). Tried by
      references over the tree as it stands: the sources and the page 2.1 GB, test/small on their declarations 1.4 for
      2.5, the scripts 0.8 for 2.2, the whole of test/ 2.3 for 3.3; the language alone made no difference. Not clean yet:
      those runs left errors where a text's shape was not listed. Acceptance: no part over 2.5 GB with nothing kept, the
      errors of a whole check and of the parts the same with breaches written in | the owner, 30 December (DR-640)
    Spec: test/typecheck.test.ts
    In: the typecheck by parts
    Test: says every error a change makes in the parts above, and again until it is mended
    Status: closed (30 Dec, inner-loop-1230): six parts, each package's sources one by itself (scripts/typecheck.ts), the
      page with the sources and no longer checked apart. With nothing kept 22 to 27 s and 2.3 to 2.8 GB from run to run,
      so over the 2.5 asked in some, where the root and the page were 21 s and 3.5 GB by tsgo, 199 s and 3.6 GB by
      tsc. With nine breaches written in, both said the same 2,768 errors in 906 files. Not mended: a public member
      added to Campaign is the whole again, 26 s and 2.6 GB
    When: M22-beta, Instruments

  @OR-13823 @P1 @requirement
  Scenario: No heavy command of ours runs outside a slot, or begins where the memory is gone
    Wanted: `bun run typecheck` and `bun run lint` typed by hand take no slot, and tsc over the root, 3.1 GB, went beside
      three censuses in theirs. Inside a slot tsc fell over at node's own heap. Proposed, for the lead to rule on: both
      go through heavy.sh, and heavy.sh waits, saying so, while less is available than its ceiling. Acceptance: the
      day's four runs begun together, and none refused memory | the lead, 30 December (asks/2026-12-30-inner-loop.md)
    Spec: test/heavy-memory.test.ts
    In: a heavy run where the memory is gone
    Test: waits, says what for and what holds it, and begins when there is enough
    Status: closed (30 Dec, inner-loop-1230): both take a slot by themselves, and heavy.sh waits for its ceiling's worth,
      a landing's gate first. Node is told four fifths of the ceiling for its heap, or tsc and the whole lint fall over
      in a slot. Two that look in one moment may both begin: the acceptance's four at once was not tried
    When: M22-beta, Instruments

  @OR-13824 @P1 @requirement
  Scenario: Half the hours of tests, and the same catch
    Wanted: The night of 30 December was 17.4 hours of files, 16.0 by the kept times; 215 files of over a minute hold
      10.2. By family first: a life many walk is walked once. Acceptance: those 215 at 2.2 hours or the reason each is
      dearer, every one let go with its mutation, and a ceiling on the whole that only falls | the owner, 30 December
      (asks/2026-12-30-inner-loop.md, DR-640; OR-13306)
    Status: open (30 Dec). The first ten read: the-town-leads-on and gold-path-census made one, each province walked
      once; standing-modules-gates let go to all-in-one-world; observations-court asks what is near once at a place, not
      four times; Kept.play keeps a game where it is worth a resume; hex-ways and the two mills kept as they are.
      Then, 31 December: standing-modules-found is read in seven countries and played in two; the screen's oracle
      walks for the revision's too; what the night's led lives walk already is asked of them (test/led-lives), so that
      gold-rounds and adventures-entered walk only the lives that those are not; the census's three walks are played
      once and read by all who had played them (test/census-walks), the subtitles on the threads' walks, and the
      weir's mage once for seven files (test/weir-life). A life that a file's cases each begin is drawn once and
      resumed for each (forty files; test/kept-life holds that it is the life drawn afresh), two lives that part
      after some expeditions share those, and a campaign is linted by the night's own lint, no more by its specs too.
      The two hard scans stay two: an act that threw on one world
      alone would be found by no other. The two mills are not one walk: 387 of the 5,753 states that whoever knows
      nothing comes to are never come to by whoever knows all.
      A province's acts are not what makes the hard scan dear, as OR-13306 had it: they are not in it (OR-13830)
      Found done twice and left: test/rule-wakes-watches plays the census's three walks seven times over
      (some two minutes of its four are census-walks' own); every-origin-finds-the-deep is the world gate's `origins`
      on s0; tailrace, low-water, the-third-night, wetdrusilla, circus and hessel play the same beginnings case after case, which
      Kept.journey would keep; a town's first and second trips are walked again by the-town-leads-on
    When: M22-beta, Instruments

  @OR-13825 @P2 @requirement
  Scenario: Every dear spec answers to a scenario or to a defect
    Wanted: Fifty-seven files of over a minute are named by no feature file, defect, ruling or friction. Acceptance: each
      is some scenario's Spec, or a defect's, or gone on evidence | the owner, 30 December (asks/2026-12-30-inner-loop.md)
    Status: open (30 Dec): hex-ways and mill-dead-ends-b have their scenarios, standing-modules-gates is gone
    When: M22-beta, Instruments

  @OR-13826 @P3 @requirement
  Scenario: A spec whose whole input stands still is not run again by day
    Wanted: The closure, the data and fixtures read, the lockfile, the runner's version and the environment read, hashed;
      a pass kept and a failure never; the night runs everything. Over the last sixty commits the language's 53 specs
      would have been kept 97 times in 100, and are 7.5 s. Acceptance: worth more than a minute a push, after OR-13827 | the
      owner, 30 December (asks/2026-12-30-inner-loop.md, DR-640)
    Status: open (30 Dec)
    When: M22-gamma, Instruments

  @OR-13827 @P2 @requirement
  Scenario: The few hubs that draw the whole runtime into a spec are cut
    Wanted: A spec reaches 1,026 source files in the middle. What would fall away with one import, summed over 3,133
      specs: narrator to glance 3.4 in a hundred (1,708 specs), play-session to campaign 2.1; and of hubs, the language's
      entry 18.6, test/support/tiny 14.6, play-session 7.7. Acceptance: the middle spec reaches a third fewer | the owner,
      30 December (asks/2026-12-30-inner-loop.md, DR-640)
    Status: open (30 Dec)
    When: M22-beta, Instruments

  @OR-13828 @P2 @requirement
  Scenario: The suite's kept hours are a ceiling that only falls
    Wanted: Nothing holds the whole suite's time, and it grew. Proposed: the sum of test/timings.json as a ratchet, and by
      it a budget to each aspect, said and not held. Acceptance: a spec of a minute added is red until one is paid
      for | the owner, 30 December (asks/2026-12-30-inner-loop.md)
    Spec: test/small/kept-time.test.ts
    In: the suite's kept time
    Test: is no more than it was: a dear spec added is paid for by another made cheaper
    Status: closed (30 Dec, inner-loop-1230): ratchets.json's suite.minutes, 918 held as 930, by the
      half hour (the lead: held to the minute, every new spec would be red), and `bun scripts/kept-time.ts` says it by
      aspect: 578 of them are of specs no scenario names
    When: M22-beta, Instruments

  @OR-13843 @P2 @requirement
  Scenario: A script that asks nothing of the game starts without booting it
    Wanted: bunfig.toml's preload booted the whole game before every `bun scripts/…`, 0.4 to 0.7 s and as much of a
      processor, where bun alone starts in 0.01. It is why hs seemed quick beside them: hs starts in 0.06 | the owner, 30
      December, measured on hs-loop-1230
    Spec: test/small/scripts-booted.test.ts
    In: a script that asks anything of the game
    Test: imports the boot before all else
    Status: closed (31 Dec, hs-loop-1230): the preload is under [test] alone. Of 381 programs 262 ask something of the game
      and import src/boot/preload first; 119 start at once. Asking is reaching, as it loads, the installed ports, the head
      drafts, Kyrie itself, or the kept parses, without which a reader of the whole corpus is right and seven times
      slower. The three programs under test/support that ask it boot too. What the install runs before the generated
      files exist must not boot. (It was first filed that 233 of 314
      imported nothing of src/; it is 83: OR-13845)
    When: M22-beta, Instruments

  @OR-13844 @P2 @requirement
  Scenario: The specs run for a change are those that read what changed
    Wanted: test:for goes by imports, and nearly everything imports nearly everything. Over fifteen commits taken back one
      by one, of 1,526 specs it chose whose reads were recorded, 1,053 had run nothing that changed, and it left out
      others that had (counted before OR-13845; to be counted again). `hs proofs` keeps the functions and files each spec read: of the 897 test:small runs, 36 were due
      for the middle commit. Asked in 2 s and run plainly in 4 to 5, where test:for was 13 to 30 and test:small 51 to 65 |
      the owner, 30 December, measured on hs-loop-1230 (beside OR-13826)
    How: test:for asks hs which specs are due and runs those, and goes by imports where there is no record. The price is
      the recording: 11 minutes for the 897, some 28 reckoned for all 1,586, and all again for a change to code that runs
      as a module loads (two commits of the fifteen). Acceptance: over fifteen landings, no spec it called untouched is
      red in test:small on the same tree; the middle wait is under 10 s; and the recording costs the machine less in a day
      than is saved, or it is let go. test:small, the push and the night stay as they are
    Status: open (30 Dec): measured, not built
    When: M22-beta, Instruments

  @OR-13845 @P1 @requirement
  Scenario: The import graph reads every file or says it cannot
    Wanted: Of 263 files the graph test:for goes by said they import nothing: 241 begin with `#!`, which Bun's reader of
      imports refuses, and 22 are TypeScript it read as JSX. The refusal was swallowed. Most of the programs, and
      every spec that reaches the game through one, were left out of what a change touches | hs-loop-1230, 31 December
    Spec: test/small/test-for.test.ts
    Test: know what a program and a spec with a cast in it import
    Status: closed (31 Dec, hs-loop-1230): each is read as what it is, and a file that cannot be read is an error
    When: M22-beta, Instruments

  @OR-14013 @P1 @requirement
  Scenario: A push runs the specs that read what it changed
    Wanted: main stood red in 33 specs on 31 December, and a branch passed four prose ratchets that main holds, each with
      its three jobs green | the lead, 31 December
    How: three holes. The push's checkout holds one commit, so that what changed since main came back empty and unsaid, and
      not even a changed spec was run for being changed. A spec that reads every file of a kind (every template's
      sentences, every pin) was run only if it was among the cheapest, under 180 ms of the ledger. And what a change of
      code breaks further off is found by no name: OR-13844
    Spec: test/small/test-for.test.ts
    In: the specs that read what was changed
    Test: are found from what they read
    Status: closed (31 Dec, main-reds-1231): the first two. CI tells the lane which commit the push came upon, and a commit
      not to be had is an error. CorpusReaders finds the readers from the globs and folders that a spec and its scripts
      name; test:small runs them out of the same budget, before the cheapest, whose half is kept; test:for too. Over the last
      44 pushes to main the lane would have run 61 s of the ledger at the middle where it ran 51, and 90 at nine in ten
    When: M22-beta, Instruments

  @OR-13727 @P2 @requirement
  Scenario: The night says how far down led lives come
    Wanted: The first dungeon had six or seven floors, and nobody had come below the third: no reading said so | the
      lead, 30 December (DR-619)
    How: acceptance: what led lives meet says the deepest floor of the middle life and of the furthest, and at which move
      each life came to its deepest; it is said, and holds nothing until it has some nights behind it
    Spec: test/met-night.test.ts
    In: what led lives meet, read every night
    Test: counts the kinds a middling life meets, the kinds any did, and what of its acts was walking
    Status: closed (30 Dec, first-deep-1230): the reading is in what led lives meet (scripts/census/met-night.ts), of the middle
      life and of the furthest, and each life's line says its deepest floor and the move it came there at
    When: M22-beta, Instruments

  @OR-13829 @P2 @requirement
  Scenario: The gold's census can say where the gold ends
    Wanted: Read of the walks into Dryfleet and Pentrice, no act taken in gold could be found dead: each came where the
      company is amid its aim's site, or met its aim, and both are excused (GoldPath.after). With the gold taken from
      every turn the census said it went on; that a walk was left short said it instead. Since the ways in came within
      the town's own hex (OR-8125). A gold going round is still said. Acceptance: the gold taken from one turn of a walk
      is red, or the case says what it reads | inner-loop-1230, 30 December (DR-640)
    Spec: test/features/world/the-town-leads-on.pin.test.ts
    In: the gold followed from the first town into every province
    Test: judged the gold on every walk, and on the way home
    Status: closed (30 Dec, inner-loop-1230): GoldPath excuses a company amid its aim's site only where something there is
      left to explore, and an aim gone only where none is followed since, and counts what it judged. The gold taken off
      one turn of the walk to Pentrice is red. Held above nothing besides: the gold rounds' lives, the threads, the
      claimed consequences, the walk by the gold, the repetitions and the acts that cross a hex. activation-census had
      passed with eleven of its twelve abilities unnamed, and asks for none
    When: M22-beta, Instruments

  @OR-13849 @P2 @defect
  Scenario: The kept times of the suite are what its specs take
    Wanted: The suite's kept times sum to 930 minutes, its ratchet, and two nights' runs took 1,054 (30 and 31
      December): 124 more. A new spec is weighed against a sum that is wrong, and the shards are laid by it. So too the
      small ledger, 522 seconds kept and 552 measured. Acceptance: the times taken again from a night's run
      (`bun scripts/timings-from-ci.ts <run> --all`), in one commit with the savings that pay for them, the ratchet no
      higher than 930 | inner-loop-1231, 31 December
    Status: open (31 Dec): until then the kept times are known to be wrong. Left so knowingly: thread-census, kept at
      51 s and 91 on a runner (the true one breaks the canary's budget); the adventures' specs, kept at what they took
      with their lint. A runner's time of one case has come out as much as two and a half times the
      night's, nothing in it changed, so that one run of a few files says little of a sum: a night's whole does
    When: M22-beta, Instruments

  @OR-13830 @P2 @requirement
  Scenario: The hard scan performs the acts of the provinces
    Wanted: "No world contains an action that would throw", and the scan stands in a world whose provinces are only their
      ways in: of 3,965 acts it holds, 25 are a province's, and of 765 it performs on s0, 561 are the land's. The seventy-two
      provinces' own are performed by no scan, but for what a curious player comes to (adventure-census). Acceptance:
      each province's acts presented and performed once, on one seed, and the scan no dearer than now |
      inner-loop-1230, 30 December (DR-640)
    Status: open (30 Dec)
    When: M22-beta, Instruments

  @OR-13921 @P2 @direction
  Scenario: One life and its company are followed through many expeditions, and what fails is told by its kind
    Wanted: "Last time we were here, we couldn't do this." One character in one compact region over at least five
      expeditions, and in the end ten hours: what they learnt, own, promised, made and changed is kept in view, and
      the world is never begun again between. A failure is one of five kinds: play stopped; a thing meant that the
      engine lacks; authorship; the shape of the world and its economy; and a build or a fight that feels like any
      other | the owner, 30 December (asks/2026-12-30-territory-and-drama.md, DR-638)
    How: after OR-13780's three expeditions, by the same reading. Acceptance: two lives of different callings, a page
      for each expedition saying what it could do that the last could not and why they set out again, and each failure
      filed under its kind
    Status: open (30 Dec)
    When: M22-gamma, Instruments

  @OR-13930 @P1 @requirement
  Scenario: The defects there were are counted apart from the defects just found
    Wanted: Between 28 and 30 December, of 89 newly filed 83 were mended, and of 367 that were there before, two. One
      total hides it. Each week says: open at its start; of those, closed; newly found; of those, mended; opened
      again; and left | the owner, 30 December (asks/2026-12-30-defects-by-cause.md, DR-639)
    Spec: test/small/register-count.test.ts
    Test: counts a week's defects by what became of those there were, and of those found in it
    Status: closed (30 Dec, old-defects-1230): `bun scripts/planning-instruments.ts turnover [--week=<its Monday>]`
      (scripts/health/turnover.ts), read from the register in git; it fails, and names the row, where one is closed with
      no spec named. A cause is a row and its defects wait on it (register-kinds.json, blockedBy). First use: some
      thirty of the old rows played again; the rest are OR-13948
    When: M22-beta, Instruments

  @OR-14080 @P1 @defect
  Scenario: A week's count of defects reads those of the feature files with the buglist's
    Wanted: The count read the buglist alone, and a defect found and mended in one landing is mostly filed as a met
      scenario of its feature file. Of the week from 28 December it said 198 newly found, 167 of them mended and 349 left; with the
      feature files' it is 471, 426 and 369. And it failed on seven closings that named no spec | a review the owner
      passed on, 31 December (asks/2026-12-31-a-path-from-what-is-measured.md, DR-676)
    How: a scenario tagged @defect is counted as the buglist's rows are, met or not, from each day's own files. The seven
      each name their spec: two had one and did not say so (OR-11772, OR-12191), and of five some part was held by none
      and now is (OR-12672, OR-13473, OR-13474, OR-13476, OR-13529)
    Spec: test/small/register-count.test.ts
    Test: counts a defect of a feature file with the buglist's, and nothing there that is only wanted
    Status: closed (31 Dec, presses-1231)
    When: M22-beta, Instruments

  @OR-13948 @P1 @requirement
  Scenario: Every old defect whose files were mended since is played again
    Wanted: A row still open that no longer happens misleads whoever plans. Of some thirty tried on 30 December, more than
      a third were gone or were mended in a line | split from OR-13930 (old-defects-1230)
    How: `bun scripts/register-tickets.ts --touching <file>` for a landing's files, and `git log` for the files a row
      names. Acceptance: every defect older than a week, but for those waiting on a cause, closed on a spec or with a
      reproduction not older than its files' last mend
      And since 31 December every open row, not the defects alone (DR-678): the first priority, then the 400 or so that name a
      spec there is or are named in the code, then the rest
    Status: open (30 Dec)
    When: M22-beta, Instruments

  @OR-13961 @P2 @direction
  Scenario: A few achievements are played for from a life's beginning, as Gamma's long tests
    Wanted: Those that need several systems at once show what no single spec does. The first two are the nearest: an
      ancient installation restored, and a red dragon beaten alone. The third is a conspiracy exposed. An academy, the
      southern continent and the sandworm wait for what they stand on (OR-7725, OR-1112 and OR-13922, OR-13914) | the
      owner, 30 December (asks/2026-12-30-achievements.md, DR-660)
    How: played as OR-13921's lives are, by a player who is told the aim and not the way, with no world built for it.
      Acceptance: for each, a life that comes to it by what the world offered, the fact kept that shows it, and who
      treats the character otherwise afterwards; a life that cannot says which of the three parts was missing. Not in
      the push's lane
    Status: open (30 Dec)
    When: M22-gamma, Instruments

  @OR-14095 @P2 @requirement
  Scenario: Haystack reads the numbers that Kyrie holds, and refuses one that is worse
    Wanted: `hs ratchets --baselines` finds 17 files of held numbers, ratchets.json with 733 of them, and no ratchet of its own
      reads any. The layers alone are judged by both | the owner, 31 December
      (asks/2026-12-31-short-readings-and-packages.md, DR-679)
    How: the cheap numbers first, read by one command as a set and not by 733; each said by both keepers for a week, a
      difference looked into; then the older check of that number is taken away. No ceiling moves on the way
    Status: open (31 Dec): the first part. 431 of the ledger's 746, those counted from the files alone, are told to hs by
      one command (scripts/haystack-held.ts, 1.5 s, a provider of its own in .haystack), and `hs verify` refuses one that
      is worse, naming its line; on 31 December all 431 stood at what they are held at. Both keep them until 7 January;
      then, where they have agreed, the older check of each goes. What hs lacks: `hs ratchets` and `hs ratchets
      --baselines` do not list what a provider holds (they call ratchets.json unchecked), and only `hs verify` does
    When: M22-beta, Instruments

  @OR-14099 @P2 @requirement
  Scenario: Each Sunday a page says how the week's numbers stand beside the last
    Wanted: The night's readings are kept for ninety days (the artifacts of lanes.yml), and nothing compares them: whether the game
      grew slower in a month is found by hand | the owner, 31 December (asks/2026-12-31-a-weekly-run.md, DR-680)
    How: a script reads the artifacts of the week's nights and writes the page, so the first can look back over the weeks already
      kept; weekly.yml runs it on Sunday. A number that was not read says so, and is not taken for nothing
    Spec: test/week-page.test.ts
    In: a week beside another
    Test: what climbed in a month and by little in the week is named at the top as drifting
    Status: closed (31 Dec): scripts/stats/week-page.ts, and weekly.yml each Sunday once the night is over: this week beside
      the last and four weeks ago, what drifts named at the top. It gates nothing
    When: M22-beta, Instruments

  @OR-14100 @P2 @requirement
  Scenario: The longest walks are the week's, where the night holds their promise more cheaply
    Wanted: The kept times come to 857 minutes, the ten longest specs being 14 in the hundred of it and the fifty longest 32 | the
      owner, 31 December (asks/2026-12-31-a-weekly-run.md, DR-680)
    How: a `week` list in test/lanes.json, each entry with why and the night's spec that holds the same; the fifty longest are read
      first. One that has nothing cheaper beside it is made shorter, or gets that spec, before it moves. On demand can run the list
    Spec: test/small/push-lane.test.ts
    In: the week's lane
    Test: says of each spec why, and names specs of the night that hold its claim
    Status: closed (31 Dec): some 26 minutes of a night. Of the fifty longest, three are the week's whole (worth-saving-for,
      quiet-watches, projection-joined) and three are split: test/more-countries plays on Sunday the countries and lives that
      generated-ir, gold-to-the-deep and one-menu-census no longer play each night. The rest have nothing cheaper beside
      them, and no-throw stays whole each night, a throw being the worst a player meets (the lead). The week's page says what
      was played, what failed and what was not reached, and every spec is held to one lane
    When: M22-beta, Instruments

  @OR-14102 @P1 @requirement
  Scenario: One screen says whether anything is broken, how near beta is, and what waits on the owner
    Wanted: `scripts/support health` prints some sixty lines, by track and by gate, and never says whether main or the last night
      is red | the owner, 31 December (asks/2026-12-31-clear-signalling.md, DR-681)
    Spec: test/small/health-screen.test.ts
    In: the state of things on one screen
    Test: says each part in its order, a state once for the lines that share it, and names no gate by its number
    Status: closed (31 Dec): NOW, BETA, WEEK, WORK and YOURS in some twenty-five lines; the night's lanes by the last run
      of the whole of each, and what fails still by the row that has it, or as mended since; the old page under --all
    When: M22-beta, Instruments

  @OR-14103 @P2 @defect
  Scenario: Haystack is told of every scenario that is proved
    Wanted: The provider hands over a proved scenario only if it has an id of its own, 999 of 3,489, so `hs readiness` says of 119
      capabilities that nothing of them is built, where 65 have something proved | the owner, 31 December
      (asks/2026-12-31-clear-signalling.md, DR-681)
    How: one without an id goes by its capability and its title; the census takes them in; and what `hs readiness` then says is
      read again beside our own feature map
    Spec: test/small/haystack.test.ts
    In: haystack
    Test: hands haystack every met scenario, with a number or by its title, as proved and as delivered
    Status: closed (31 Dec, signals-1231): one with no number is known by its capability and title, and a claim proved
      in several files is one. `hs readiness` said 7 of 208 capabilities ready, 120 unstarted and 76 partial; it says 58
      of 255, 56 and 140. It cannot count one release's rows apart from a later one's, which is for haystack to add
    When: M22-beta, Instruments

  @OR-14040 @P2 @defect
  Scenario: The warrior's golden walk goes on past its thirtieth line
    Wanted: From main of 31 December the walk asks "travel:region__s1_shop" from the inn's taproom, where the way is now by
      the market street, and is refused; of the thirty-three lines after it six are taken, none of them out of the town, and
      whatever reads that walk (the census, the marks, the timings) reads one page over and over | the menu census run
      by name for OR-13999, 31 December, on batch 44a as on the branch
    How: the lines from the thirtieth written again as they stand now; a refused line of a kept walk said by the spec
      that plays it, so that a walk that stops is red and not quiet
    Status: open (31 Dec)
    When: M22-beta, Instruments

  @OR-14107 @P1 @defect
  Scenario: A blind player is told of every way that the page has, and of none that it has not
    Wanted: A talk is left by the mark in its corner, and the runner never says so: a player pressed four rows to get out, and took a
      road they had not meant to. And the runner listed a wand to look at that the page did not draw | a blind play of the painted page at 610724d3, 31 December (cold/r6-1231-impatient, turns 17 to 22, and careful, turn 58)
    How: the mark is said among the rows, as what it does; a row that is not drawn is not listed; and page-runner has a spec of its own
    Spec: test/small/cold-page-lines.test.ts
    In: the page runner
    Test: says the mark in the corner is the way out of a talk
    Status: closed (31 Dec, faults-1231): the rows it leads with are read off the page whatever each does, a choice that
      no page holds is not listed, a fight's threshold offers its own rows alone, and the mark is said and pressed
      (test/page-walk-browser holds it beside a page). Why the wand was on no page is OR-14061
    When: M22-beta, Instruments

  @OR-14108 @P2 @defect
  Scenario: A judge fails a run by the third version's list alone, and gives a failed run no score
    Wanted: Two runs were given "TOTAL: 0 / 100", and failed in part for a "More…" row, which was the second version's | a blind play of the painted page at 610724d3, 31 December (cold/r6-1231-careful and impatient, judge.md)
    How: the brief says which list, that a failed run has no total, and that a fault is looked for in the turns before it is named
    Status: open (31 Dec): the judge's brief and judge.sh say so now; closed when three runs are judged by them, and a spec
      holds that a failed run is counted apart from a score
    When: M22-beta, Instruments
