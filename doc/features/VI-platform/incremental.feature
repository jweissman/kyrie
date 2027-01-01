# VI. Platform › The engine.
# A capability of the feature map (doc/architecture/feature-map.json): its words, then its proof. A met
# scenario names the spec that proves it (Spec, In, Test); a wanted one says what we add and how
# (doc/architecture/registers.md). Run: bun scripts/features.ts run <this file's name>.
Feature: Incremental computation

  Scenario: keeps each record and the revision
    Spec: test/small/store-unchanged.test.ts
    In: a commit that changes nothing
    Test: keeps each record and the revision

  Scenario: replaces only the record that changed, and moves the revision
    Spec: test/small/store-unchanged.test.ts
    In: a commit that changes nothing
    Test: replaces only the record that changed, and moves the revision

  Scenario: holds nothing idle by itself
    Spec: test/small/idle-held.test.ts
    In: a part comparing a variable
    Test: holds nothing idle by itself

  Scenario: is not solved again while the clock moves, and fires once the part that failed holds
    Spec: test/small/idle-held.test.ts
    In: a rule held idle by its failing part
    Test: is not solved again while the clock moves, and fires once the part that failed holds

  Scenario: held by the clock where the clock is what fails, is asked as the hour moves
    Spec: test/small/idle-held.test.ts
    In: a rule held idle by its failing part
    Test: held by the clock where the clock is what fails, is asked as the hour moves

  Scenario: proposes every answer of reaches, through what the actor stands at and carries
    Spec: test/small/query-proposals.test.ts
    In: what reaches proposes, compiled, and attack grounded only where an opponent is reached
    Test: proposes every answer of reaches, through what the actor stands at and carries

  Scenario: offers, kept from world to world, just what grounding every binding afresh offers, for each actor
    Spec: test/small/query-proposals.test.ts
    In: what reaches proposes, compiled, and attack grounded only where an opponent is reached
    Test: offers, kept from world to world, just what grounding every binding afresh offers, for each actor

  @AX-03 @P1 @requirement
  Scenario: The shared rules are recomposed and revalidated by each of 39 installs, 15–20 ms each
    Wanted: The shared rules are recomposed and revalidated by each of 39 installs, 15–20 ms each: compile once per
      edition, compose by reference · **Measured (15 Nov night, a1 started as a ranger, Costs and `bun
      --cpu-prof-md`):** the 39 installs are 2.25 s of a 5.5 s start (41 %), about 58 ms each; within them
      ModuleCompiler.validate 0.68 s and its check 0.46 s, ModuleInstallations.check 0.31 s, the bundle's loading 1.0
      s (its ohm semantics the largest share of the whole start). Each install validates the whole composed module
      again, the shared rules' every action, rule and query. A cache of declarations already validated is sound only
      if validity is monotone in the module it is checked against (a shared declaration first checked beside one
      module's relations must hold without them): prove that first, then validate by reference
    Status: open · progress · 18 Nov (compile-1, compile-once-plan.md steps 2–3)
    How: once per edition is unsound, test/shared-validity: a shared declaration's validity depends on the module
      beside it both ways (a place named `site` refuses Lay to rest; alone the shared rules name a pole only
      composition declares). What holds is done: each install checks its module once, not twice (its outcomes,
      pressures and goals in instantiate's pass), about −0.2 s warm. The schema copies at naming are gone (−0.5 s).
      Open: the shared rules' copy per install stays until `instantiate` lowers by copy-on-write 20 Nov: the review's
      Finding G: compile the shared rules once and link overlays (Stage 4).
    When: M21, lead

  @AX-05 @P1 @requirement
  Scenario: The screen costs more than the turn at full scale (63 % of 0.5 s), and `EngineHost.travel`…
    Wanted: The screen costs more than the turn at full scale (63 % of 0.5 s), and `EngineHost.travel` builds a full
      screen per leg of a journey · **Partly (the lead, 15 Nov night):** a journey kept the whole game after every leg
      (four legs, five saves, each a whole game written out on the worker): EngineHost.travel now keeps it once, as
      the journey ends or fails; test/journey-kept-once, mutation-checked. Still: each leg builds its screen and
      narrated leaf (about 630 ms a leg on kite), which the page shows leg by leg
    Status: open (24 Nov
    How: its status had read "partly", which the register does not use; what is left is this row) · 25 Nov, arch-1125:
      **a leg decides whether to stop without a page** (platform-separation.md's immediate queue, step 2): Travel had
      built the screen and the narrator's leaf on every leg where something was said, to ask the glance whether
      anything there asked the player (Travel.weighty); it now gives each leg the engine's one account of attention
      (Travel.attention: requiresDecision, its reasons and its words), what here asks read from the frame's rows and
      the projection (ArrivalAttention.asks, src/presentation/arrival-attention.ts), and carried by the glance
      (Glance.asks), which keeps no verdict of its own (its old reading of its offers is the spec's oracle only); the
      aim's step read from the page moves out of Travel (Undertakings.open), so Travel builds no page.
      test/small/arrival-attention holds the two to one verdict over thirteen arrivals (a word in passing, a fellow's
      aside, a warned threat with a word to be had of it, a tolerated creature, someone who would join, spoils, a
      marvel, a sign of the place with idle talk, the aim followed's act, an answer owed on coming back); a thing not
      yet looked at has no case yet (no door or mechanism entity can be declared in a single-file fixture) and counts
      zero screens and leaves on a journey whose legs ask nothing. The golden walk's 17 legs: screens 3 → 0; deciding
      whether to stop 38–58 → 27–30 ms a leg (now the next leg's frame, worked out once and read by its step) · 25
      Nov, leg-1125: **a leg without the frame** (the trust thread's step 2): EngineHost.travel tells a leg passed
      from its receipt (LegTold: where it came, when, how the way went, what came of it, the leaf's own exchange via
      Narrator.passed) and builds the frame only where the journey ends, or whole for a leg whose telling would read
      the screen (a warning's wait, anyone here who could be fought); test/journey-receipt plays fifteen wren journeys
      both ways (EngineHost.wholeLegs, the oracle) through arrivals, a bar, word on the road, danger, night,
      weariness, a fair, set upon and the journey held, every frame and digest equal, mutation-checked. Screens on 24
      legs: kite 35 → 11, wren 25 → 9; the screen and leaf 4.1 s → 2.0 s (about 89 ms a leg). Left: the screen itself
      (this row's first half) and the leg's act (AX-10) · 19 Nov, perf-p0: the screen within a leg is cheaper with the
      rest (the ways kept from world to world): a journey of three legs on cold 6 669 → 521 ms headless on the page's
      host; each leg still builds its screen and leaf for what the page tells of it
    When: M21, lead

  @OR-183 @P1 @requirement
  Scenario: The decision is checked whole after every act
    Wanted: The decision is checked whole after every act: of the 1,211 action schemas grounded for the company each
      turn of the warrior's golden walk, 1,189 are found stale by the names they read and each is asked again whether
      its kept grounding holds, though only about 77 are re-grounded (median per turn; KeptGroundings.stale finds
      staleness by name, and nearly every schema reads `at`, which nearly every act writes). The legal actions are 24
      ms of a 128 ms turn. Wanted: staleness found by what of a name changed (the picks KeptReading already compares),
      so a turn asks again only the schemas whose picks the act touched; the decision (act plus legal actions) under
      15 ms at the median, held by a turn-cost ratchet over the golden walks | act-cost-profile.md; probe of 23 Nov
      (KeptGroundings.stale and KeptReading.holds counted per turn)
    Status: open (23 Nov; first repair 23 Nov)
    How: the probe's premise corrected: the checks were ~5 ms, the re-grounding ~18; on a move ~1,150 schemas were
      re-ground, not 77 (a word with someone elsewhere read where the company is), and on every act nine ways with
      things each asked afresh what the company reaches (~1 ms each). Both repaired: what a query proposes found once
      a world (Operators.proposed), and who is with the actor found once a world, a shut schema asked nothing
      (PresenceGate.with); the legal actions 22 → 11 ms at the median, held by test/groundings-incremental
      (incremental equals full on every turn of the census's three walks). The decision, read by `bun run quality`
      (act and legal, one-act turns), is about 30 ms at the median: unmet. Left: the act itself (~15 ms: the world's
      tick rules), the location-bound schemas re-ground on a move (~200, ~10 ms); staleness by picks is worth 1–3 ms
      now and is deferred
    When: beta, responsiveness, sprint 1

  @OR-1582 @P2 @requirement
  Scenario: The tiny-world specs still on the whole of the shared rules and the canon (split from OR-407)
    Wanted: The tiny-world specs still on the whole of the shared rules and the canon (split from OR-407): 234 spec
      files start a tiny world on everything (scripts/spec-horizons.ts). Of the 230 in test/small, each run on 27
      November on the kernel and then on the packages its failures named: 76 pass on the kernel alone, 88 on a named
      horizon (inhabitants 28, probing 20, belongings with services 11, the rest fewer), and 66 fail for want of more
      than a package's read (the canon, or the whole set). Wanted: each moved to its horizon where its proof is not a
      negative one a smaller horizon makes vacuous (a row not offered is not offered on a kernel that has no such
      row), and the census's kept counts written back as they move | OR-407's remainder; the packages builder's probe,
      27 Nov
    Status: open (27 Nov)
    When: M22-beta, maturity

  @OR-2000 @P2 @requirement
  Scenario: The experience gate's heap a turn keeps (about 1 MB, 921 KB the local baseline) reads the…
    Wanted: The experience gate's heap a turn keeps (about 1 MB, 921 KB the local baseline) reads the process's
      bounded caches filling over the golden walk's 58 turns and the JIT's code, not what a turn keeps: between the
      walk's second turn and its last, of 64 MB gained, 15 MB was compiled code (FunctionCodeBlock) and the largest
      caches filled toward their bounds (KeptParts.by 0.9 -> 13.7 MB, RelationViews.indexes 5.3 -> 12.5,
      KeptPredicates 1.1 -> 6.2, by a peel of every class's static maps after each); no World or Campaign is among
      what grew. A ratchet on a filling cache rewards a smaller cache, not a leaner turn: wanted, the heap read once
      the caches are full (a longer walk, or the walk's last third), so that the number says what a turn keeps | the
      perf3-1128 builder, 28 November (bun:jsc objectTypeCounts and a heap snapshot's classes after the second turn
      and the last; the peel of every static cache)
    Status: open (28 Nov)
    When: M22-beta, Instruments

  @OR-521 @P2 @requirement
  Scenario: An ordinary turn's time a quarter unattributed (36 ms, above the whole 30 ms target), and a…
    Wanted: An ordinary turn's time a quarter unattributed (36 ms, above the whole 30 ms target), and a journey leg
      builds a full frame (some 14 times its 5 ms target): name the unattributed stages, a leg without a full frame
      (the passage's grounding and what can interrupt it), itineraries only when asked, one set of rows and one frame
      per revision, then measure again before the shared change set | the third review, adopted 25 Nov;
      doc/architecture/performance-map.md
    Status: duplicate of OR-12075 (31 Dec, register-1231) for the turn's time; its other parts are held by rows of
      their own: the glance and what its timing is called by OR-8474, the itineraries by OR-10291, the leg by
      OR-10802. A leg without a full frame was done (AX-05)
    How: a leg without a full frame done (see AX-05: test/journey-receipt); left: the unattributed stages, itineraries
      only when asked, then measure again
    When: M22-beta, performance

  Scenario: A module joined projects again only those whose projection reads what it declares or writes
    Spec: test/small/projection-joined.test.ts
    In: a module joined, projected for what it declares
    Test: projects the newcomers and the company, not those who were there, as everyone projected again
    Sources: OR-5060, OR-4970 (dirty-1201, 1 Dec): Projection.dirty had taken a module changed as everything changed,
      so every install of a crossing projected every actor of the world again (kite's southern march: 4,796 actors,
      1.6 s). Redeclared reads the two modules' declarations; the oracle (Projection.oracle) holds each install to
      everyone projected again, fact for fact and in order, over every start and two crossings
      (test/projection-joined), and the golden walk's digests and checkpoint (test/census-walks)

  Scenario: The country beyond a march-stone a journey is bound for is drawn before the journey comes to it
    Spec: test/prepared-toward.test.ts
    In: the country beyond where a journey is bound
    Test: is drawn as the map is asked the way, and the journey draws nothing, coming to the same world
    Sources: OR-5060 (dirty-1201, 1 Dec): Frontier.prepare had drawn only the countries a step from the company, so a
      journey set out for a march-stone three hexes off drew its country as it came there; the map's way asked and a
      journey bound are prepared toward now (kite's southern march: 4.2 to 2.8 s headless, its drawing ahead 2.3 s)

  Scenario: A crossing's modules are joined as one batch, projected and settled once, as one by one
    Spec: test/small/install-batched.test.ts
    In: modules joined as one batch
    Test: project and settle once, coming to the world installed one by one comes to
    Sources: OR-5060 (beyond-1201, 1 Dec): each of a crossing's eight modules had projected and settled the world as it
      came; now the road in, last, does it once (kite's southern crossing: settled 0.39 to 0.04 s, projected 0.33 to
      0.10 s), held by test/small/install-batched (the fragment of kite's two crossings, one by one and as a batch, the same facts in order)

  Scenario: A province's adventure is parsed as the map is asked the way to its gate
    Spec: test/prepared-toward.test.ts
    In: the country beyond where a journey is bound
    Test: is parsed, a province's adventure, as the map is asked the way to its gate, and the journey parses none of it
    Sources: OR-5060 (beyond-1201, 1 Dec): Frontier.prepare prepared no province, so the gate of Calamy parsed its
      adventure as the company came (0.6 s); its loading 0.96 to 0.21 s

  Scenario: A crossing's joined whole is checked for what joined it, and a whole check after finds what it found
    Spec: test/small/joined-check.test.ts
    In: the joined whole checked for what joined it
    Test: checks a crossing's modules for what they add, and a whole check after finds nothing more
    Sources: OR-5320 (join-1201, 1 Dec): ModuleInstallations.check had checked the whole world again with every
      crossing's road in (0.19 s of the country beyond, growing with the world); JoinedCheck checks what joined since the
      world was last checked against the whole (the country beyond: 20,591 of 55,907 declarations read), and a module
      joined unsound is refused as the whole check refuses it (› refuses what joined unsound as the whole check refuses
      it)

  Scenario: A list's index is kept with the lists joined from it
    Spec: test/small/keyed-list.test.ts
    In: a list's index, kept with the lists joined from it
    Test: joins what the right adds, each once, the left's first kept
    Sources: OR-5320 (join-1201, 1 Dec): each install's admit, unions and roles had indexed the world's entities,
      relations, rules and acts afresh (KeyedList: admit 74 to 9 ms, the unions 51 to 16, the roles 43 to 0, the country
      beyond's eight installs)

  Scenario: What composing a module looks up is looked up once
    Spec: test/small/compose-scans.test.ts
    In: what composing a module looks up, looked up once
    Test: says each kind's traits once, and nothing said already
    Sources: OR-5320 (join-1201, 1 Dec): a kind's traits, an item kind, the world's elements, a safe ability, a person
      and a controller's acts had each been looked for among them all, for each (the country beyond's composing, a later
      life, 0.25 to 0.12 s)

  Scenario: An act goes through the world's lists a few times over, however many rows its page has
    Spec: test/small/act-lists.test.ts
    In: what an act goes through of the world
    Test: is no more for a page of many rows than for one of few
    Sources: OR-7614 (settle-1228, 28 Dec): each row looked for its schema, each check for what could undo it, each
      person for their body and each place of a town for its ways, among all the world holds (a first town's green:
      386,000 elements of the world's lists visited in an act, to 160,000; its taproom, 365,000 to 104,000)

  Scenario: A way the ways about here come to first is found without the open country
    Spec: test/small/near-ways.test.ts
    In: a way across the open country, found without it where the ways about here come first
    Test: reads none of the country for the way back out of a taproom
    Sources: OR-7614 (settle-1228, 28 Dec): the way out of a life's first taproom had read 1,413 ways of the country
      (NearWays: 6 in all), and every way laid is the whole search's (› lays every way as the whole search does, from each
      place, near or across the country)

  @OR-9100
  Scenario: What a query proposes of the actor is tried only against the parts asking of it, the facts first
    Spec: test/small/fewer-questions.test.ts
    In: fewer questions, the same answers
    Test: tries what a query proposes against only the parts asking of it, the facts first (OR-9100)
    Sources: OR-8596 (perf-1220): the decision's askers by time (a profile of the golden walk's 42 decisions, each
      sample put down to the first frame of src/ above the language's): SchemaAsks.met 10.4% of a decision,
      RuleHolds.failed 3.5, Perceptions.after 3.3, CampaignTick.held 3.2, CampaignTick.found 2.8. Of met, the proposals
      of reaches had been tried against every part asking of the actor too (not benighted, equipped for), each asked
      again of every thing the company reaches, though the closed part had asked them once: the probing schemas'
      proposals 0.08-0.12 -> 0.03-0.05 ms a decision each. Held by an oracle beside play (each SchemaAsks.met asked
      both ways, 33,132 calls and 7,185 proposals over asks-oracle's walks, none differing) and asks-oracle's 589 lines
      byte for byte

  Scenario: Of a need unmet, only the part that is unmet is read
    Spec: test/small/fewer-questions.test.ts
    In: fewer questions, the same answers
    Test: reads of what is unmet only the part that is, each part that shares nothing asked by itself
    Sources: OR-11135 (favours-1224, 25 December): a room of the company's own had been asked after the place it stands
      at, joined to it by nothing, and every move asked again of a company that keeps none. The golden walk's groundings
      asked again 2,395 -> 2,362, held to the cold computation by test/reads-oracle and test/groundings-incremental

  @OR-9101
  Scenario: The lines perceived are found by the places the company stands at, not by asking each line
    Spec: test/small/fewer-questions.test.ts
    In: the lines perceived where the company stands (OR-9101)
    Test: are those every line asked would give, in the module's order, at, within, beside and near
    Sources: OR-8596 (perf-1220): KyrObservations.read had asked every line of the module whether the company stands
      where it is perceived, an act and a frame (Perceptions.after, 3.3% of a decision, two thirds of it that scan);
      ObservationPlaces files them by anchor and place. Held by an oracle beside play (each reading read both ways,
      1,222 readings and 9,884 lines, none differing) and asks-oracle's lines byte for byte

  @OR-9102
  Scenario: A candidate is asked only what its joins have not proved of it
    Spec: test/small/fewer-questions.test.ts
    In: fewer questions, the same answers
    Test: asks of a candidate only what its joins have not proved (OR-9102)
    Sources: OR-8596 (perf-1220): Operators.bound had tested every candidate binding against its whole precondition,
      the facts its joins had just found among it (a twelfth of a grounding's time); PreconditionRest leaves out each
      fact joined or tested of the candidate that asks of no ?variable. Held to grounding every binding afresh over a
      seeded walk (› grounds each schema as grounding every binding afresh does), by an oracle beside play (5,302
      groundings and 13,061 acts asked both ways, none differing) and asks-oracle's lines byte for byte

  Scenario: An aim's shut place is looked for along the ways only where something barring one can be told of
    Spec: test/small/shut-told.test.ts
    In: an aim's shut place, opened
    Test: is not looked for along the ways where nothing barring one wants what can be told
    Sources: OR-4881 (join-1201, 1 Dec): AimMeans.opening had searched the known ways twice from where each leg came
      where something was said (the aim's acts 5.9 to 1.2 ms a leg on the walk)

  @OR-5110 @P2 @requirement
  Scenario: A kind a company's part declares relieves every member of every actor, so its Play projects everyone
    Wanted: A kind a company's part declares relieves every member of every actor, so its Play projects everyone:
      on start2-1201's prepared country (a scratch copy with Redeclared, dirty-1201, 1 Dec), the company's part
      declares the fireproof salve, a ward everyone lacks, so relieves(member, salve) is written anew for each of the
      country's 310 (Iscoed) to 399 (kite) actors' members at Play, 100 to 160 ms, genuinely (Redeclared finds it so,
      the oracle agrees). Wanted, either: the kinds a part may bring that relieve declared with the country, so the
      part adds none; or relieves said for the company alone, as proficient is (belongings.kyr's four readers are
      the company's acts; a change of facts, so a digest re-pinned with its reason). Found beside it: the country
      kept (CountryCache.keep) before its actors are projected, so every life taken up projects them all at its
      first refresh; projected before it is kept, the copy carries its projection (Projection.forked) | dirty-1201
    Status: open (1 Dec)
    When: M22-beta, Instruments

  @OR-720 @P2 @requirement
  Scenario: Projection.refresh, a candidate for the act's cost (AX-10)
    Wanted: Projection.refresh, a candidate for the act's cost (AX-10): each actor's facts projected again where its
      part of the creatures, actors and world has changed, called after most steps of an act (settle, resolutions, the
      watch's field use, membership). In an unwrapped CPU profile of the golden walk at 0b49f1c (25 November) it was
      6.1 ms a turn inclusive, legs included, of Campaign.complete's 50; by the wrapped act attribution 4.1 ms an
      ordinary act and 12.6 a leg. Wanted: refresh called once where several follow one another with nothing written
      between, or its dirty check (Projection.dirty) made cheaper; measured base against branch, with a fresh
      projection as the oracle | scripts/act-attribution.ts; doc/architecture/open-register.md (archived: docs-compact-2026-12-28)
    Status: open (25 Nov)
    When: M22-beta, Instruments

  @MT-08 @P3 @direction @deferred
  Scenario: Step 8 (D): qualitative placement constraints realized deterministically, coordinates kept…
    Wanted: Step 8 (D): qualitative placement constraints realized deterministically, coordinates kept where they are
      the mechanism (R23; the sea-gate slice)
    Status: deferred (20 Nov, the owner)
    How: an M23 candidate, not an M23 commitment; its one first-hour row, OR-66, the owner's decision apart
    When: M22, lead

  @OR-2284 @P3 @direction
  Scenario: A world's acts repeat their structure
    Wanted: A world's acts repeat their structure: of an s0 start's 108,520 objects in its actions, 25,537 are
      distinct (76% duplicates: `able(actor)` 2,137 times, the parameters `actor: group, site: place` 1,977, `not
      awake(?m)` 1,717, each innkeeper's and seller's whole requirement 120 to 157 times). Hash-consed at install
      (identical objects, arrays and strings made one) the actions would hold 5.9 MB less, and with the rules,
      observations, initial facts and entities 9.5 MB, but a generic pass costs 0.5 to 1.1 s a start. Wanted: shared
      where the acts are made (the templates that expand per keeper and per place), frozen and read uncopied as the
      shared rules are (OR-1744) | the memory builder, 28 Nov (memory-1128: the lead's s0 measure, 20 → 225 MB, 2.8
      million objects; probes clearing each cache and part in turn)
    Status: open (28 Nov)
    When: M22-beta, Instruments

  @OR-408 @P3 @direction
  Scenario: World assembly in medallion layers (the owner, 24 November)
    Wanted: World assembly in medallion layers (the owner, 24 November): bronze, the raw sources (Kyr text, Deem
      tables and templates, catalog JSON, the generators' output); silver, the compiled, namespaced, linted module
      with declared relations and typed reads; gold, the world's facts and the views derived from them (indexes, kept
      readings, the projection, the screen model, the quantity and feature-map analytics). Each boundary a contract:
      generators emit silver, not text parsed again (AX-04); the runtime reads only silver and gold, never the raw
      catalog (the setting port, Canon's 65 edges); the player reads only gold (TB-09, AR-05, AP-03). The vocabulary
      of doc/architecture/mission-22/beta/platform-separation.md's assembly | the owner's conversation, 24 Nov
    Status: open (24 Nov)
    When: M22-beta, maturity

  @OR-2180 @P2 @requirement
  Scenario: What was told and how the page dresses it are each client's, so that the narrator's leaf and…
    Wanted: What was told and how the page dresses it are each client's, so that the narrator's leaf and the page's
      tree are worked out per client and per frame, not once a revision (OR-2060's remainder): the command told from
      (Told) is made by each client from its own view before it (EngineHost.told, Runner.told, the terminal's
      turn.told, each ActionFeedbackView.read over its own PlayerView), so that the leaf is kept by each client's told
      and two clients telling one command read two leaves; and the page's glance is dressed for each frame
      (Glance.held: the journey held, a game taken up again; Likenesses.with) with the host's headings (the opening, a
      country come into, the recap), so that its menu tree is worked out again for every frame the host sends, the
      fight's frame sent again included. Wanted: what was told the session's (one Told a command, as PlaySession keeps
      what was asked), the leaf a reading of the revision alone, and the held glance a reading of it with the journey
      held as the session's | OR-2060; platform-separation.md, the sixth review, step 3
    Status: open (28 Nov)
    When: M22-beta, architecture

  @OR-2790 @P1 @requirement
  Scenario: A still turn's presentation worked out again whole though little of it changed, its parts turning on…
    Wanted: A still turn's presentation worked out again whole though little of it changed, its parts turning on
      more than the world (perf2, 29 Nov: scripts/performance/stale-parts.ts over the golden walk's 53 still turns,
      55 parts of the screen, the perception, the leaf, the menu and the act's feedback, each held to what it read and
      gave at the turn before): reads held 22% of the parts' time, output the same 16%, both 5%. A frame kept by its
      world reads alone would spare a twentieth; the rest turns on the clock (every act takes minutes), the log, the
      creatures' records and the frame's rows (FightHelp.reckoning 72% held, 1% the same; MenuTree.framed 98% and 0%;
      ScreenModel.target 88% and 16%), or reads everything (Glance.of: its reads are the whole world, its offer,
      grounds and lenses new every turn), or is keyed too wide (the chart, the journeys, the services and the talk's
      weight, the same half to seven tenths of the time, held one time in twenty: the services by where the town's
      merchants and everyone in its rooms stand, the chart by 400 picks of what the company knows). Wanted: the parts
      that turn on the clock, the log or the creatures split so that what does not is kept apart, first the glance
      (keyed readings of its own in place of the whole world) and the act's feedback; and keys narrowed where the
      output holds, measured by stale-parts | perf2-1129, 29 Nov
    Status: open (29 Nov)
    When: M22-beta, Instruments

  @OR-11167 @P2 @requirement
  Scenario: A story come in on the way has no act of the world's asked again that it has not touched
    Spec: test/small/awaited-stagings.test.ts
    In: a story staged until something happens
    Test: has asked again no act that nothing it wrote has touched, and offers what is offered afresh
    Wanted: A module joined on the way (a story staged until something happens, a placement taken up) has only its own
      acts grounded, and those that read what it wrote | the lead, 25 December, of the reads census's rise with the
      favours (OR-11135)
    Status: closed (25 Dec, favours-1224): what a schema grounded to is carried to a module joined from its own
      (KeptGroundings; ModuleLine), held there by what it read, as a rule held idle is; one that tried every entity of a
      type is asked again, since the join may have brought another. The golden walk's groundings asked again 2,741 ->
      2,443, held to the cold computation by the oracles of test/groundings-incremental and test/projection-equals-full
    When: M22-beta, Instruments

  @OR-2791 @P2 @requirement
  Scenario: A schema's groundings asked again for a supposed world kept for two worlds only
    Wanted: A schema's groundings asked again for a supposed world kept for two worlds only (KeptGroundings.slots):
      with each slot held by what it read (perf2, 29 Nov), the golden walk's groundings asked again fell 3,495 ->
      3,356; four slots ask 3,197 but keep some 45 KB a turn more of the worlds read (the gate's heap 888 -> 938 KB).
      Wanted: a supposed world's groundings kept apart from the world played in's by what was supposed (a skill had, a
      purse made fuller), so that they hold without holding the worlds; and of the 3,036 asked again of a schema kept,
      1,578 are the company moved (the schemas bind the site from at(actor, site): nothing narrower to key) and the
      walk comes back to a place it left within four moves 4 times of 21, so a grounding kept by the place would
      spare little | perf2-1129, 29 Nov
    Status: open (29 Nov)
    When: M22-beta, Instruments

  Scenario: Bounded re-evaluation: a schema whose reads a move did not change is left as it was
    Spec: test/small/grounding-by-place.test.ts
    In: a move re-grounds only the schemas whose reads it changed
    Test: leaves a schema whose reads a move did not change as it was: not grounded again, the same operators
    Sources: the owner, 29 Nov (doc/design/direction-2026-11-29-negative-space.md (archived: docs-prune-2026-12-28)),
      Platform › Incremental
      Computation, Causality, and World Time: "Bounded re-evaluation under local change"
    Note: crosses VI bounded-cost

  Scenario: A rule asked first of a guard asks nothing the rule does not
    Spec: test/small/rule-guards.test.ts
    In: a rule asked first of a guard
    Test: asks nothing the rule does not: the guard holds wherever the rule does
    Sources: AX-10 (a watch asks fewer rules); perf4, 30 Nov: the temperaments' rules began from every creature with
      a temper each watch, about half the rules' solving on the golden walk; each now asks first from the company's
      place (faced, waylaid), its step digests and rules fired identical before and after

  @OR-4540 @P1 @requirement
  Scenario: A still turn's p95 is the danger reckoned for a foe first met: fifteen fights played out, 60 to 120 ms
    Wanted: A still turn's p95 is the danger reckoned for a foe first met: fifteen fights played out, 60 to 120 ms
      (perf4, 30 Nov: the golden walk's 51 trial fights, every one of a new key, 296 ms, all on four turns: a room with
      a badger, the gate-well's conger before and after a candle is lit, a new hex; FightHelp.reckoning 64 to 118 ms of
      those turns' screens, ScreenModel.target the rest). A still turn by part, the median of 53 (local, load 2 to 3):
      the screen 27 ms (the chart 5.2, the journeys 3.4, withheld 3.0, the grouping 2.6), the act's feedback 22 (most of
      it what the company perceives, worked out first here for the revision: the legal actions 9, perception 7, the
      chronicle), the leaf 13.5 (the glance 10: an aim's keeper reckoned beyond the company, the arrival's attention,
      the scene), the act 10, the question asked 5. Wanted: the reckoning played where the player cannot wait on it (the
      host's idle, as DangerSense.advance already allows, or the frame drawn first and the mark sent after, as a fight's
      blow is: DangerSense.later), so that a turn meeting a foe settles at once; then the median's parts, by OR-2790
      | perf4-1130, 30 Nov (scratchpad probes over the golden walk: per-turn part timings, DangerSense.trial counted)
    Status: open (30 Nov)
    How: 30 Nov, perf5: **a band a step on, reckoned while the player reads** (DangerSense.step and .near through
      ReckonedAhead: the page's host between frames, Runner.idle between a runner's turns, the gate's walk calling it
      untimed): the turn into its room plays no fight, its mark the one it would be (test/small/danger-ahead, lit and
      dark, mutation-checked; the golden walk's digests and every person's mark on 59 screens identical). The walk's
      fights on a turn 51 -> 21. Left, and why the p95 holds (143 to 153 ms, three runs): a candle lit in the dark (the
      lit fight is another, 15 fights on the turn), a new hex's band, and turns slow for other reasons (OR-4542: a
      country's paintings drawn again; the green's place screen). The act's feedback hypothesis measured and refuted: a
      still turn grounds the legal actions once (the revision's, 40 of 53 turns one miss of CampaignGrounding's memo,
      the rest a greeting's Owed in the telling), and perception once (observe, kept by the revision), which the screen
      and the leaf read; the feedback's 22 ms is that one computation, made first there
    Note: 25 Dec, trials-1225: a trial fight at half its time. Over the reference walk's 1,704, the least of nine
      alternated runs of each tree on a loaded machine: 1.40 ms a trial before, 0.69 after (two of the bailiff's men
      2.15 to 1.12, the conger 1.32 to 0.68, the man with the adze 1.83 to 0.88, two Cellar-men 0.98 to 0.42, a lark
      0.38 to 0.15). The fighters are made ready once for a reckoning's fights (Muster) and the first round's intents
      with them; dice alone are thrown without Deem, from the same stream; whom each kind of target comes to is worked
      out once a choice (Reach); what a creature knows is listed once a fight. As many fights are played as before, and
      each is the same: 3,948 trials compared whole and 1,422 fights in earnest step by step. Large parties gain less
      (every kind of foe and calling together, 4.05 to 2.49). Left: each act's own rules, no function above 3.4%
    When: M22-beta, Instruments

  @OR-4542 @P2 @requirement
  Scenario: Every person's painting chosen again when a module is joined to the world: 68 to 82 ms
    Wanted: Every person's painting chosen again when a module is joined to the world: 68 to 82 ms (perf5, 30 Nov:
      Sittings.sitting kept by the module, so a placement taken up on coming into the adit's gallery, and a hex drawn
      on a journey, paint the whole world's people afresh; the gallery's turn 159 ms, its screen 104). Wanted: the people
      the world held before kept in what they were given, and only those joined painted, after them, as the order
      Sittings keeps already says ("whoever the world holds later is painted after everyone it held before"); proved by
      the incremental choice equal to the whole one on the walks that join modules (a country's own likenesses, taken
      first, are what could make them differ: shown or ruled out first)
      | perf5-1130, 30 Nov (Sittings.sitting and .fit timed by turn over the golden walk)
    Status: open (30 Nov)
    When: M22-beta, Instruments

  Scenario: A band a step on, reckoned while the player reads, is marked as it would be
    Spec: test/small/danger-ahead.test.ts
    In: a band a step on, reckoned while the player reads
    Test: is marked as it would be, the turn into its room playing no fight (in the dark)
    Sources: OR-4540; perf5, 30 Nov

  Scenario: A fight's forecast, made while the player read, is joined at once
    Spec: test/small/forecast-time.test.ts
    In: a fight reckoned before it is joined
    Test: is joined at once where it was made while the player read
    Sources: OR-7320; forecast-1203, 3 Dec

  Scenario: A fight's forecast made afresh plays as few fights as settle it
    Spec: test/small/forecast-time.test.ts
    In: a fight reckoned before it is joined
    Test: is made afresh in as few fights as settle what it says
    Sources: OR-7320; forecast-1203, 3 Dec

  Scenario: A reckoning's fights, made ready once for all of them, come out as each made for itself
    Spec: test/small/mustered-fights.test.ts
    In: a reckoning's fights
    Test: come out, made ready once for all of them, as each does made ready and checked act by act
    Sources: OR-4540; OR-8587; trials-1225, 25 Dec

  Scenario: A fight's forecast kept reads as it reads made afresh
    Spec: test/small/forecast-keyed.test.ts
    In: a forecast kept by what it depends on
    Test: reads kept as it reads made afresh, in either order
    Sources: OR-7320; forecast-1203, 3 Dec

  Scenario: A fight's forecast is made again when what it depends on changes
    Spec: test/small/forecast-keyed.test.ts
    In: a forecast kept by what it depends on
    Test: is made again when what it depends on changes
    Sources: OR-7320; forecast-1203, 3 Dec

  Scenario: A fight's forecasts are let go when another game is reckoned
    Spec: test/small/forecast-keyed.test.ts
    In: a forecast kept by what it depends on
    Test: is no other game's, and stands while another is reckoned
    Sources: OR-7320; forecast-1203, 3 Dec

  Scenario: A fight's forecast names each dependency in its key
    Spec: test/small/forecast-keyed.test.ts
    In: a forecast kept by what it depends on
    Test: names each dependency in its key
    Sources: OR-7320; forecast-1203, 3 Dec

  Scenario: give what grounding afresh gives, a subset or the whole, over seeded walks
    Spec: test/small/grounding-subset.test.ts
    In: some of the schemas asked through the line the whole is
    Test: give what grounding afresh gives, a subset or the whole, over seeded walks

  Scenario: shares what a subset grounds with the whole asked after it, and asks the rest a write woke
    Spec: test/small/grounding-subset.test.ts
    In: some of the schemas asked through the line the whole is
    Test: shares what a subset grounds with the whole asked after it, and asks the rest a write woke

  Scenario: is held on what the solve read, by what its variables were bound to
    Spec: test/small/rule-solve-held.test.ts
    In: a rule found idle by its solve
    Test: is held on what the solve read, by what its variables were bound to

  Scenario: sleeps while others walk elsewhere, and wakes when the company or someone where it stands moves
    Spec: test/small/rule-solve-held.test.ts
    In: a rule found idle by its solve
    Test: sleeps while others walk elsewhere, and wakes when the company or someone where it stands moves

  Scenario: joins the world the full check joins, its declarations in their order and its digest, checking little
    Spec: test/small/check-evidence.test.ts
    In: what a module's check found, carried to its join
    Test: joins the world the full check joins, its declarations in their order and its digest, checking little
    Sources: OR-5410

  Scenario: checks whole a copy whose lookup answers otherwise in the world, refusing as the full check refuses
    Spec: test/small/check-evidence.test.ts
    In: what a module's check found, carried to its join
    Test: checks whole a copy whose lookup answers otherwise in the world, refusing as the full check refuses
    Sources: OR-5410

  Scenario: passes a copy on its original's lookups, renamed, and checks whole one whose answers changed
    Spec: test/small/check-evidence.test.ts
    In: what a module's check found, carried to its join
    Test: passes a copy on its original's lookups, renamed, and checks whole one whose answers changed
    Sources: OR-5410

  Scenario: say where a page's request went, its frame and the game kept charged to it, and add up to no more
    Spec: test/small/receipt-timings.test.ts
    In: a receipt's timings
    Test: say where a page's request went, its frame and the game kept charged to it, and add up to no more
    Sources: the architecture review of 1 December (timings on the receipt)

  @OR-7964 @P1 @requirement
  Scenario: One offer for each revision of a campaign, every row and mark derived from it
    Spec: test/small/one-offer-a-revision.test.ts
    In: one offer for each revision of a campaign (OR-7964)
    Test: is asked of the campaign once as the page draws a frame, the people's marks read from it
    Wanted: campaign.offered() worked out once for a revision and that collection carried through PlayerFrame,
      CampaignReading, ScreenModel (its marks call offered() again for each person shown), prices, forecasts and the
      narration; presentation never calls offered() itself (a lint or a spec counting the calls); the decision's time
      and the count of groundings measured before and after; the frame built so and built whole equal | the owner,
      7 December (asks/2026-12-07-maturity-path.md, Slice 3)
    Status: closed (8 Dec, offered-1214; test/small/one-offer-a-revision): what is on offer is worked out once for a
      revision (CampaignReading, read through PlayerRevision and PlayerFrame), no new memo; ScreenModel's marks read
      who has something to be asked from the frame's one offer, and the skills', coins', refusals', prospects',
      outmatched, owed and command readings read the revision's: one frame after a wait asked campaign.offered() 7
      times and asks it once, the spec counting it; presentation asks the campaign for itself nowhere (the spec reads
      src/presentation and src/ui, CampaignReading the one asker); the frame drawn of the revision kept equals the
      frame drawn whole (PlayerRevision.keeping off). Measured as the night before foresaw, the cut is integrity, not
      time: quality --only=decision,decision95,turn, main then the branch, twice each on this machine: decision 27/33
      and 31/30 ms, decision95 67/87 and 71/77 ms, turn 117/139 and 115/124 ms (the noise of a loaded machine either
      way: the further calls were already the grounding memo's hits). The session's own reads (focus, session-focus,
      play-session) are the session's, outside presentation
    When: M22-beta, Instruments

  @OR-7966 @P1 @requirement
  Scenario: No danger forecast reckoned in the frame unless it is kept
    Wanted: The frame reads a forecast only where DangerAhead has it kept, and otherwise draws without the warning and
      says it when it is ready, as a fight does between blows (DangerSense.later); walks and specs that assert a
      forecast ask for it. The perf map of 7 December: forecasts 4.85 s, 28% of the reference walk, 4.78 s of it in
      the frame (glance, aim-aside, outmatched); the slow acts about 1 s, expected about 150 ms | the lead's perf map
      (perf-map-2026-12-07.md), the r3 brief, the owner, 7 December (asks/2026-12-07-maturity-path.md, Slice 4)
    Status: open (7 Dec). The design call, 7 December: a frame that reads only kept forecasts depends on how far the
      reckoning ahead has got, so the same act could draw two frames (against replay by semantic id and kept traces);
      deterministic is a frame without forecasts and always a second frame with them (as DangerSense.later does in a
      fight), every client and the specs that read a warning taking the second. A cheaper trial is no way round: a
      rehearsed fight's profile is flat (its steps 34%, tactics 19%, the setup 10.5%, nothing over 3.4%; 7 ms a fight
      of three against three), and fewer trials would move verdicts (OR-6803)
    When: M22-beta, Instruments

  @OR-8450 @P1 @requirement
  Scenario: A kept part held by the names it asked without asking each again
    Spec: test/small/parts-asked-names.test.ts
    In: a part of the page, kept by the names it asks
    Test: is held without asking each name again, the names presented the very ones it asked of (OR-8450)
    Sources: the coordinator's profile of ten oubliette acts (10 December): the kept parts (KeptParts, WorldMemo)
      validated every act by asking again what they depended on, about 6 ms an act under AskedEntities, where nothing
      a part read had changed; validate by what changed since, not by reading again
    Status: closed (10 Dec, kept-1210): measured first (scripts/performance/kept-acts.ts, the oubliette's 17 acts by
      gold, each method's own time): a kept reading's stamps (KeptReading.holds, 667 an act) were held already by
      what was written since, 4-5 ms an act; what cost was the names a part asked, asked again one by one
      (ObservationText.held, AskedEntities.same: 2,038 an act, 13.6 ms), some 330,000 names an act and never one of
      them changed. A part's names are now kept with the token of the names it asked of, and held at once where the
      world presents the very same names (it presents the same map while no name has changed), an outer part noting
      them asked: 13.6 ms to 2.0 an act, ids asked again 327,000 to none where no name changed. The screen built kept
      and afresh is the same at every turn of the golden walk and every hour of Ombra (test/screen-oracle). Of an
      act's kept parts what is left is what is worked out (ObservationText.lent, KeptReading.read: 25 ms an act,
      most of it the ways read again for the matches struck, which they read)
    When: M22-beta, Instruments

  @OR-7967 @P2 @direction
  Scenario: One section of the screen kept while nothing it read has changed
    Wanted: One costly section of the screen (people and danger, or the map and its routes) kept across acts while
      none of the relations it read changed (the world's stamps, carried up through CampaignReading, which today is
      dropped whole on any change of time, log or creatures); the screen built so and built whole equal, the sections
      rebuilt counted, and an ordinary local act rebuilding only those its changes touch. No general projection graph
      before this one proves it | the owner, 7 December (asks/2026-12-07-maturity-path.md, Cut C)
    Status: open (7 Dec)
    When: M22-beta, Instruments

  @OR-8432 @P1 @requirement
  Scenario: A journey leg under 5 ms, its watches' rules asked only for what changed
    Wanted: A leg of the golden walk's journeys whole (Travel.step) under 5 ms median, from 17 on CI (the night's
      quality, 48501573705: 3.4 times the target, the furthest of the three over) and 17.5-22.2 here (walk-timings,
      three runs). By its receipts a leg's mean is the act's execute 28, the frame told 28, its narration 25 and what
      it expands 12 ms; by profile (one walk, 23 legs) most of a leg is its watches (WatchLoop.pass, 30% of it), and
      of them the world's rules (CampaignTick.rules, 20%: the rules' instances 12, those fired 14), then reading what
      interrupts it (ArrivalAttention, 8%) and the world's kept reads (WorldReads.of, 9%), each already incremental
      (RuleWakes, RuleHolds, ReadDependents) and spread over many small pieces; no one cut halves it. The next is the
      frame told after each leg (28 ms) kept while nothing it read changed (OR-7967's section kept), then a watch's
      rule pass asked only of the rules a change since the last pass wakes, measured by walk-timings over alternating
      runs | the coordinator's round 27 (10 December)
    Status: open (10 Dec, turn-1210): measured; the decision 17 ms on CI against 15 (1.1 times; 26-31 here), a turn
      setting out on no journey 63 against 30 (2.1 times; 95-108 here), a leg 17 against 5 (3.4 times; 17.5-22.2 here)
    Note: the frame kept across a leg is no cut of the leg as measured (10 Dec, legframe-1210): over the golden walk's
      23 legs, no frame is built within a leg (ScreenModel.build asked 0 times inside Travel.step, no part of the page
      asked: KeptParts told of none), so the leg's 17 ms on CI is the act and its watches, what interrupts it, and the
      way taken; the 28 ms its receipts call the frame told are spent after the step, outside the measure. The page's
      parts are kept already while nothing they read is written (KeptParts, the screen's oracle). The leg's next cut is
      its watches' rule pass (CampaignTick.rules, a fifth of it) and ArrivalAttention (8%)
    Note: the watches' rule pass already asks only the rules woken (10 Dec, rulepass-1210; the golden walk's 23 legs,
      instrumented within Travel.step): 780 passes passed over 217,412 rules asleep unasked (RuleWakes, OR-4881) and
      fired 5,812 woken; of the 8,491 asks of a rule's instances among them, 359 found any, 3,774 were held still (the
      part a rule is held on failing yet: RuleHolds) and 3,206 found nothing it is held on written. The pass took
      202-218 ms of the legs, about 9 ms a leg (fired 141-144, their instances 119-121). So no woken-only pass is to
      be had: the rest of its cost is the woken rules themselves, four in five of whose asks come to nothing, each
      some 14 microseconds. The next lever is the wakes' own precision (a rule woken only by a write to what its
      held part reads), or the leg's other parts (ArrivalAttention, WorldReads)
    Note: redefined by OR-8443's parts (10 Dec, bench-1210): the leg it measures is a composite, the player's turn
      measure (leg, leg95), its 5 ms the player's budget; the simulation's economy is held apart by the quality step's
      five parts, its headless leg and its elementary readings (journey-parts-2026-12-10.md), each with its target.
      Of a leg's middle half, the world's own work (its rules and processes) is about 11 ms and the player-facing
      (derived reads, the glue) about 12; the next cuts are OR-8437 (a move flat in the world) and OR-8438 (the rules)
    When: M22-beta, Instruments

  @OR-8443 @P1 @requirement
  Scenario: The journey's cost measured apart, its elementary transactions on a microsecond scale
    Spec: test/small/journey-ledger.test.ts
    In: a journey leg taken apart by the ledger
    Test: charges each method its own time, the leg its glue, and nothing outside a leg
    Sources: OR-8432's leg (17 ms on CI) is a composite. Benchmarks apart, each with its own target, so that the architectural problem can be reasoned about: (1) the elementary movement calculation and its state transaction against a warm world; (2) the evaluation of the rules it wakes; (3) journey scheduling and interruption detection; (4) advancement of other world processes; (5) derived reads, projection and player-facing consequences. An autonomous party advanced headless, without the interaction machinery; the cost of movement against the world's size (does it scale with the world?); many independent journey commitments advanced at once without running unrelated machinery. The owner: elementary transactions on a microsecond scale, evaluation pure and local, an inexpensive authoritative commit; a misleading metric retired or redefined rather than the ambition lowered. Acceptance: the five measured apart in a benchmark script and the nightly's quality step, each with a stated target; OR-8432 redefined by what they show (the owner, 13 December, afternoon: asks/2026-12-13-contact-sheets-review-journey.md)
    Status: closed (10 Dec, bench-1210): measured apart by scripts/performance/journey-parts.ts, held each night by the
      quality step (scripts/quality/journey-timings.ts: legMove, legRules, legSchedule, legWorld, legDerived, headless,
      move, commitment), each with its target
      (doc/architecture/mission-22/beta/journey-parts-2026-12-10.md (archived: docs-prune-2026-12-28)). A leg of
      the golden walk, the middle half: the move 1.5 ms (target 0.1), the rules 7.5-8.5 (1), scheduling 0.8 (0.1),
      the world's processes 3.2 (0.5), derived reads and the player-facing 8.3-9.9 (3), the glue 2.4-2.8. The company
      departed and arrived pure of the warm world 37-39 µs (5); the act's journey reckoned 375 µs to 1.2 (Journey.of
      by the entity index). The move scales with the relation it writes, not the world (`at` grown by 30,000: 633 µs;
      another relation: 67), a relation copied whole at a fork's first write of it (OR-8437). A party advanced by the
      campaign alone 15-24 ms a leg, as the player's: its cost is the act's watches and rules (OR-8438), not the
      interaction machinery. A thousand commitments in one transaction 2.8-7 µs each, flat in N (1); unread parties
      wake no rule. OR-8432 redefined: its leg the player's turn measure, the simulation's economy these
    When: M22-beta, Instruments

  @OR-8437 @P1 @requirement
  Scenario: A move flat in the world's size, a fork writing only what it changes
    Wanted: A world forked and written copies the whole map of each relation it first writes (World.named), so that
      the company's place written costs 32 µs against 1,614 places of `at`, 633 µs with 30,000 more and 3.9 ms with
      300,000, where another relation grown leaves it flat; one party moved at a time among a thousand pays 112 µs.
      Acceptance: the company departed and arrived (the quality step's move) under 5 µs against the warm world, and
      within 1.5 times of it with `at` grown by 300,000 (scripts/performance/journey-parts.ts); every world's reading
      as before (the facts of a relation in its order, its stamps) | OR-8443's measurement (10 December)
    Spec: packages/kyr-lang/test/shared-facts.test.ts
    In: shared facts
    Test: write a move into a fork of a large relation without copying it
    Status: closed (13 Dec): a relation's facts and its arguments' stamps shared with the world forked from and
      written apart (SharedFacts: what it sets, what it deleted of the base, made whole only once its own writes are a
      share of the base), where each had been copied whole on a fork's first write; read and iterated as the copy
      would be (the oracle against a map copied at every fork). The move against the world's size (journey-parts):
      79, 63, 517, 4941 µs at 0, 3000, 30000, 300000 facts of at, now 17.5, 4.1, 4.2, 4.5; N parties each in turn at
      10000, 1064 µs a commitment to 218. Saves byte-identical (country-kept, country-lives), the projection oracle
      (country-snapshot) green
    When: M22-beta, Instruments

  @OR-8438 @P1 @requirement
  Scenario: A headless leg under a millisecond, its watches' rules the first cut
    Wanted: The company advanced by the campaign alone (Campaign.execute, no session) takes 15-24 ms a leg, as the
      player's leg does: the rules its watches wake 6-10 ms (6.8 passes a leg, about 1.2 ms a watch), the world's
      processes 3-4.5 (the people's plans), derived reads 4-6 (the projection's 26 refreshes, perceptions settled).
      Acceptance: the quality step's headless under 1 ms a leg, by cuts each measured there: the wakes' precision (a
      rule woken only by a write to what its held part reads), one pass for a leg's watches where nothing between
      them is read, the projection refreshed once a watch | OR-8443's measurement (10 December)
    Status: open (10 Dec)
    When: M22-beta, Instruments

  @OR-8447 @P1 @direction
  Scenario: The runtime isolated behind the worker: authoritative state, rule execution, scheduling and headless simulation its own
    Wanted: The worker as the runtime's boundary, coarse-grained commands and condensed observations, never the world's internal representation; an alternative implementation conceivable. The lead's reading of main with measurements: doc/architecture/runtime-boundary-2026-12-13.md (archived: docs-archive-2026-12-28) (a boundary exists, its commands coarse; its observations 301 KB a frame; engine pages built on the page's side; the other clients bypass it). Its stages are OR-8470 to OR-8473, OR-8448 and OR-8449 | the owner, 13 December, evening (asks/2026-12-13-runtime-isolation.md)
    Status: open (13 Dec)
    When: M22-beta, Instruments

  @OR-8448 @P1 @requirement
  Scenario: The TypeScript runtime optimized first, by the isolated benchmarks
    Wanted: Unnecessary instantiation, smart durations (a condition's end computed, not polled), rule applicability (a rule asked only where it can apply), execution flow; each cut measured by OR-8443's benchmarks of the journey's parts, kept traces and the oracles unchanged | the owner, 13 December, evening (asks/2026-12-13-runtime-isolation.md)
    Status: open (13 Dec)
    Note: 13 Dec, the old performance rows read against a CPU profile of ten oubliette acts after OR-8478 (681 ms,
      about 68 ms an act headless: the act 25, the screen 16, the frame 23), cheapest first:
      (1) the map's chart built on every screen (ChartModel.kept in ScreenModel.built: about 6 ms an act) where no
      map is offered: OR-8470's map, built only where asked;
      (2) ObservationText.lent under the world's reads, re-lent through KeptParts and WorldMemo (about 6 ms an act):
      OR-2790 and OR-7967's sections kept, at the reads that lend;
      (3) deep copies on settling an act (structuredClone in FieldResolver.items, in Checks.known, at the checkpoint:
      about 4 ms an act): the copies a read never writes to, dropped (instantiation, as the owner named it);
      (4) Glance.ways (about 13 ms an act before OR-8478; re-measure): OR-8474's next;
      (5) danger reckoned in the frame (OR-4540, OR-7966): no longer an act's cost (OR-8476's measure), to be closed on
      a spec that a still turn plays no fight;
      (6) the company's remedies projecting everyone (OR-5110): narrowed by OR-8418's relieved-only path, to be
      re-measured and closed or split
    When: M22-beta, Instruments

  @OR-8449 @P2 @requirement
  Scenario: The ply expressed structurally in Mercy, and execution plans prepared from authored rules
    Wanted: A ply (a turn of a fight, a step of a journey) declared as structure in Mercy rather than worked out in code, and each authored rule's applicability compiled once at load to the indexes and wakes it needs: research first, a prototype behind a spec | the owner, 13 December, evening (asks/2026-12-13-runtime-isolation.md)
    Status: open (13 Dec)
    When: M22-beta, Instruments

  @OR-8470 @P1 @requirement
  Scenario: The frame condensed: a first frame under 60 KB, an act's under 30 KB
    Wanted: A first frame is 301 KB (question 143 KB: the menu's marks 72 as four lists of largely the same rows, the resting scene 35 repeating the screen; the screen 120 KB, its region 62: the hex map's land, edges and areas every frame though no map is drawn). The region only where a client asks; the marks one list with memberships; the resting scene not repeating the screen. Measured: bytes and clone time per act (doc/architecture/runtime-boundary-2026-12-13.md (archived: docs-archive-2026-12-28)) | the owner, 13 December, evening (asks/2026-12-13-runtime-isolation.md)
    Status: open (13 Dec)
    Note: 13 Dec, measured in Chromium (the page's own timings, the crossing split by the worker's reply times,
      EngineClient): three acts of the oubliette, 142 to 163 ms press to paint; in the worker 101 to 119 (the act 21
      to 33, the screen 12 to 17, the telling 60 to 73); the request's way in 13 to 16 (the worker busy, not the clone:
      the request is a few bytes); the 300 KB frame's way back 1 ms; the render 17 to 22 (two animation frames). The
      envelope is no killer: condensing it is the boundary's hygiene (the world's map not the page's to hold), not its
      speed. The act's weight is the glance's reasoning about the aim, timed as the telling (OR-8474) and the worker's queue (OR-8475)
    When: M22-beta, Instruments

  @OR-8471 @P1 @requirement
  Scenario: One runtime contract, two transports: every client speaks commands and reads observations
    Wanted: A Runtime contract (the protocol's commands and observations) implemented in process and across the worker; the terminal, the runner and the soak speak it; specs that need only observations read observations, world-level oracles by a named inspection command. Today 13 src/cli files hold a PlaySession and 276 spec files read session.campaign.world (doc/architecture/runtime-boundary-2026-12-13.md (archived: docs-archive-2026-12-28)) | the owner, 13 December, evening (asks/2026-12-13-runtime-isolation.md)
    Status: open (13 Dec)
    When: M22-beta, Instruments

  @OR-8472 @P2 @requirement
  Scenario: The book's, the title's and creation's pages answered by the engine as pages
    Wanted: OpeningPages, BookPages and parts of the creation flow are called 57 times from web/reader: engine pages built on the page's side from the catalog and the settings. The engine answers each as a page (the question and its rows), as play's are, so no client computes them (doc/architecture/runtime-boundary-2026-12-13.md (archived: docs-archive-2026-12-28)) | the owner, 13 December, evening (asks/2026-12-13-runtime-isolation.md)
    Status: open (13 Dec)
    When: M22-beta, Instruments

  @OR-8473 @P1 @requirement
  Scenario: Commands that advance the world without the player
    Wanted: An advance command (a span of the world's time with no act) and a party's undertaking advanced headless (OR-8443's benchmark its first use); then speculative execution: a branch of the authoritative state advanced, compared, discarded or committed (doc/architecture/runtime-boundary-2026-12-13.md (archived: docs-archive-2026-12-28)) | the owner, 13 December, evening (asks/2026-12-13-runtime-isolation.md)
      Archaeology (21 Dec, P20): measured at the scale of the strategic fantasy: many actors and institutions advanced
      over substantial world time, the unit of computation chosen so that the world aspired to is economically
      feasible | the owner's archaeology, 21 December (asks/2026-12-16-archaeology.md, P20).
      Archaeology (21 Dec, P04): speculation cannot leak: a hypothetical act, conversation, route or fight explored on
      a branch never mutates the actual world, advances its real clock, consumes its randomness or reveals privileged
      knowledge to the wrong observer | the owner's archaeology, 21 December (asks/2026-12-16-archaeology.md, P04).
    Status: open (13 Dec)
    When: M22-beta, Instruments

  @OR-8474 @P1 @requirement
  Scenario: The glance's reasoning about the aim under 20 ms an act, and the timing named for what it measures
    Wanted: What the frame's timing calls "narrative" (60 to 73 ms of an act in Chromium, 43 to 73 headless) is the whole frame after the screen, and 93% of it is the glance working out the aim (a CPU profile of ten oubliette acts, 13 December: Glance.of 655 of 704 ms): whether the aim's fight would end a lone fighter (Outmatched and DangerSense, fights played out six at a time, 190 ms, 27%: its kept reckonings missing as the company's hit points and spells change), the aim's route (AimRoute.routed, 166 ms, 24%), the ways (116 ms, 16%), the player's frame (51 ms, 7%); the telling itself about 18 ms. Each cut incrementally: the danger reckoned once per who fights and how they stand, kept across acts that change neither (or the reckoning played off the act's path, ahead); the route kept while the ways it read are unchanged. And the timing split, glance apart from the telling. Acceptance: the glance under 20 ms median over the oubliette's first acts, headless and in the browser; the glance's choices unchanged (kept traces, the aim's pins) | the lead, 13 December (the owner: "How can narration possibly be so expensive??")
    Status: open (13 Dec)
    Note: 13 Dec, corrected by measurement: the danger reckoning is not an act's cost. Its 190 ms in the profile was
      mostly the start's and what the host reckons ahead while the player reads; a CR estimate put in its place (the
      owner's suggestion, OR-8476) moved neither ten acts' telling (553 and 542 ms played, 530 and 548 estimated,
      alternated) nor the start (4.3 to 4.8 s either way), so it was not landed. An act's glance is the aim's route:
      AimRoute.routed plans a journey to every road and destination for the map (Itineraries.drawnJourneys, roads,
      plan: about 13 ms an act) where no map is drawn, and the ways (about 13 ms). The first cut is the map's journeys
      planned only where a map is asked for (with OR-8470's region)

    Note: the timing split (10 Dec, ways-1210): a receipt's narrate is the telling alone, its glance a part of its
      own (Costs' glance within the narrator's leaf: PlaySession.spend), so that a decision's receipt over the golden
      walk says glance 17.3 ms, narrate 8.4 (test/small/receipt-timings)
    Note: the ways measured (10 Dec, ways-1210; scripts/performance/glance-parts.ts --oubliette, each method's own time
      and its whole, 29 glances): Glance.ways whole 7.9-9.0 ms a glance, 7 of it AimRoute.door's way out (outward,
      holding: the journeys to every road planned again, Itineraries.plan 70 times a glance); with journeys-1213's
      holding (OR-8478) applied, Glance.ways 2.8-3.2 ms whole, AimRoute.door 0.2, Itineraries.plan once: what is left
      is small pieces (the way sought by the known ways 1.0, join 0.5, toward 0.5, LeadsOn 0.3), no cut of size. In
      this harness (no reckoning made ahead between acts) four fifths of a glance is the danger played out
      (DangerSense.there 104 ms a glance, advance 74 over 25 calls, under ArrivalAttention.asks): what the page has
      made ahead (OR-8476), so a headless measure of the glance reads it unless the ahead-work is let run
    When: M22-beta, Instruments

  @OR-8475 @P2 @requirement
  Scenario: An act waits on nothing the worker is still doing for the last one
    Wanted: An act's request takes 13 to 16 ms to reach the worker's handler though it is a few bytes (13 December, OR-8470's note): the worker is still busy, most likely keeping the game after the last act or reckoning ahead. What runs after a frame yields to the next request (the keeping deferred behind it, or done in slices). Acceptance: the crossing's way in under 2 ms median over the oubliette's first acts, kyrieMono's timings | the lead, 13 December
    Status: open (13 Dec)
    When: M22-beta, Instruments

  @OR-8476 @P3 @direction
  Scenario: Danger estimated from challenge against the company's levels, while the combat simulation is slow
    Wanted: The owner's interim, 13 December: a simple CR estimate from the company's total levels in place of fights played out to reckon a danger. Built and measured the same day: no measurable gain (the played reckonings are kept and made ahead, so an act pays little for them), and it would change what a danger says; not landed. Kept as the fallback should a reckoning ever be paid on an act's path again (OR-8477's measures say) | the owner, 13 December
    Status: open (13 Dec)
    When: M22-beta, Instruments

  @OR-8477 @P1 @requirement
  Scenario: The combat simulation fast: a fight played out in well under a millisecond
    Wanted: A dedicated effort at the combat simulation's speed (the owner, 13 December: "there should be a dedicated effort at that"): a fight of a typical size played out headless, measured alone (OR-8443's way: apart from the page and the world), its cost by part (legal actions, choosing, resolving a blow, events, the projection back), and cut until a reckoning of a dozen fights costs less than a frame. The danger sense, the war machine's sparring and speculative execution all stand on it. Acceptance: a benchmark of fights of one to four against one to six, each fight's median and p95; a dozen fights under 16 ms; the fights' outcomes unchanged (kept traces, the combat pins) | the owner, 13 December
    Status: open (13 Dec)
    When: M22-beta, Instruments


  @OR-8596 @P2 @direction
  Scenario: The frame a graph of keyed queries, a still turn costing what changed
    Wanted: "more formal CQS -- or at least a cached presenter layer for the world … something fundamental we need to
      do architecturally to lift performance out of the doldrums". The world keeps half of it (acts as commands,
      stamped names, kept readings); the presenter is the other half: the frame a graph of memoized queries, each keyed
      by what varies (the place, the member, the act), held by the stamps of what it read, with early cutoff, demanded
      by the step's views (TB-09); the legal actions kept by their guards' read sets alike. Spike first: the largest
      nodes of ScreenModel.build (the offered rows and their grouping, the chart, the people present) as keyed nodes,
      the still turn and readings a turn measured against main | the owner, 14 December
      (asks/2026-12-14-cqs-switches.md)
      The first family tried (19 Dec, nodes-1219: the bench scripts/performance/unrelated-change.ts; the prototype
      not landed): a whole reading kept by what it read held across 0 of 51 still turns of the golden walk (every turn
      writes at, the clock, knowledge), and the still turn did not move. The design for the families that will pay:
      perceiving as parts (present 1.73 ms a still turn, Presence.sensed 0.80, labels 0.68, Undertakings.held 0.47,
      Frozen.deep 0.43, CompanyKnowledge 0.28; the elapsed time and minutes read apart, never through readout, which
      reads everything), each part a node; the legal actions woken by a change's delta and binding (the clock-like facts
      untilDark and watch wake every schema that reads them; a join listing knows(party, ·) wakes for any new
      knowledge), and why they are asked 1.8 times a still turn
      Perceiving's first parts (19 Dec, perceive-1219): the clock and the company's ids read apart (Campaign.elapsed,
      minutes, partyIds), what is sensed kept by where the company stands, its members and what they carry by their
      records (PerceivedParts), held to the whole by an oracle at 1,780 perceptions of the golden walk and the
      continuity census's walks, none differing (scripts/performance/perceive-oracle.ts). Perceiving's own share a
      still turn 2.63 -> 2.20 ms (interleaved, three each; the frame built inside it and who is present apart), and
      after an unrelated change 4.9 -> 3.1 ms; the still turn did not move. Not kept, as read: what the company holds
      and is (its facts and measures change nearly every turn), the names (presented again for each world by whoever
      asks first), and who is present at a place (Presence.here, held 4 of 36 asks: every move of anyone near writes at)
      Delta and binding counted before building (19 Dec, delta-1219: scripts/performance/present-wakes.ts,
      grounding-wakes.ts), and not built: reads already keep their bound pattern (WorldReads' picks: a fact's first
      argument, its second, or its key) and a change wakes only those whose pattern its delta touches (KeptReading.holds),
      so a read finer than the relation is what the world has. Who is present, 53 asks on the golden walk: 17 held, 20
      the first for their place, 16 worked out again, each by a write that matched its pattern (something arriving at or
      leaving here, the able, dead or known of someone here): none a finer pattern would hold. The legal actions, 5,797
      groundings taken: 2,598 held, 1,044 the first, 2,155 grounded again, 1,819 of them to the same operators; of the
      2,155, 1,530 after the company moved (its own at(party, ·) written: the binding changed, about 70% of the
      regrounding's time), 625 with it still, of which the clock and knows woke 27 (about 1%): the clock-like facts are
      read by key and held by their picks already. What would pay is not finer invalidation: the groundings after a
      move (a schema's grounding keyed by the company's place held only 350 of the 1,530, the place visited before),
      and the 541 still regroundings to the same operators (at(·, here) and ownedItem(·, member) touched, 23%), which
      only a join-level delta (the written tuple pushed through the schema's other conditions) would hold. Still turn
      untouched: 81.2 ms p50 (one walk), Presence.here 1.41 ms and the legal actions 8.68 ms a still turn (1.8 asks)
      Read for what repeats (19 Dec, doc/architecture/perf/stable-parts-2026-12-19.md): the screen, the leaf and the glance differ every
      turn; of the act's path, a perfect key on every repeating part could skip about 14 ms a turn of the screen's and
      the leaf's 55, spread over ten parts none above 4 ms; worth building only the cheap ones (ChoiceGrouping.place 91%
      the same, AimAdvances.of, SkillReading.read, Succession.next: about 8 ms), and the still turn's fall is the work
      that changes made cheaper (a self-time profile of the screen and the leaf) and the legal actions' join delta
      Fewer questions at the top askers (19 Dec, asks-1219: scripts/performance/world-askers.ts counts them,
      asks-oracle.ts holds the record and the glance's continuance and gold byte for byte main's, 589 lines): Outcome
      carried by the company's answers to what it was asked it could foresee, not its whole sight; Masked.unnamed and
      KnownCountry's parts carried across worlds by what they read; who stands at a place read once by Guarded and
      Presence (Nearby.opened). The questions a still turn 8,929 -> 5,795; the still turn's quickest of five walks
      62.4-63.3 -> 59.7-60.1 ms, p95 139.5-144.7 -> 129.7-137.5, interleaved with main four times, every run below it.
      Taken back: ActionTime.passage kept (796 -> 225 questions, no time saved); the join delta (GroundingDelta, a
      written fact pushed through the precondition's other conditions: 1,063 of 2,315 groundings not held pushed
      through, none differing under ReadsOracle, at 0.125 ms each against a regrounding's 0.158, so the legal actions
      7.4 -> 8.1-8.7 ms a still turn: slower). doc/architecture/perf/stable-parts-2026-12-19.md, the last two sections
    Status: open (14 Dec)
    When: M22-beta, Instruments

  @OR-8671 @P2 @direction
  Scenario: One committed-event contract and one tracked CampaignReading between Campaign, Session and Presenter
    Wanted: Campaign answers what is true and what may happen, the Presenter what deserves attention now, as a pure
      function of a versioned reading; Session owns lifecycle, focus and orchestration. A committed event (action
      identity, receipt, typed changes and consequences, the reads it invalidates) is the contract; the Presenter
      recomputes only the nodes those reads feed. In slices: inventory and classify Presentation's direct reads (109 of
      245 files import Campaign, 61 query the world, 6 read through CampaignReading, 16 Dec); a counted ratchet on direct
      traversal, only falling; truth and legality behind CampaignReading; OR-5201/5203/8131's typed consequences; keyed
      readings and published invalidations; the costliest family first (seating, or aim and ways), engine pages and
      traces proved unchanged; the contract the kyrie-runtime/kyrie-player boundary. No facade, no directory moves |
      the owner, 16 December (asks/2026-12-16-two-kernels.md)
    Status: open (16 Dec)
    When: M22-beta, Instruments

  @OR-8695 @P1 @requirement
  Scenario: One player projection per command, acquired once and passed down
    Wanted: OR-8671's first slice (the fourth architecture review, 17 December): a PlayerProjection (the revision, the
      frame, the snapshot, the screen and the command's result) acquired once in PlaySession after the commit and passed
      to the feedback, the screen, the narration, the attention's transition and the clients, in place of PlayerRevision,
      PlayerFrame and CampaignReading asked as globals (39 times a still turn, 17 December). Accepted when
      CampaignReading.of is asked once or a small constant number of times a command, the rows, screen, leaf and trace
      are the same (the oracle kept), no new mutable ownership, and the still turn falls measurably
      (scripts/performance/still-turns.ts) | asks/2026-12-17-architecture-review-4.md
      Amended by the lead, 18 December (doc/architecture/perf/spikes-2026-12-15.md, "The still turn's asks counted"): the forty asks
      are kept readings found again, about 2 ms of a still turn, and the screen, leaf and perceiving are each worked out
      once already; so the still turn is held not slower, and its fall is OR-8596's (dependency nodes), not this row's
    Status: open (17 Dec)
    When: M22-beta, Instruments

  @OR-8696 @P2 @requirement
  Scenario: The command's transaction a coordinator, returning its result and projection
    Spec: test/small/command-as-act.test.ts
    In: a command given as its act (OR-8696)
    Test: is resolved against the legal actions with no frame built, and done as its row would be
    Wanted: PlaySession.performing's transaction extracted as a CommandCoordinator in the player layer, returning
      { result, projection, receipt }; no semantics moved merely to shorten the method; direct Campaign.execute* callers
      ratcheted to it; every client reading the projection it returns. With OR-8671's typed result, so that Session
      coordinates and Campaign alone assembles what a command meant | asks/2026-12-17-architecture-review-4.md
    Status: closed (19 Dec, halve-1219; test/small/commanded, test/small/one-transaction, test/small/one-coordinator,
      test/small/command-as-act): the transaction is CommandCoordinator.transact, with the session's state as its
      explicit collaborators (Hands: attention, the player's choice in a fight, what comes after, the transcript's
      length). It returns one Commanded, final before anyone sees it: its result, receipt, step, and the frame after it
      worked out once (CommandProjection). The session keeps the step and receipt; rollback is unchanged
      (test/command-faults, test/command-atomicity); the record after every command is byte for byte the same over the
      golden walk and the lazy placements' walks (194 records). The act is taken against the legal actions, sent by
      the runner (coord-1219) and the page's host (tell-1219), neither finding it again through a frame. Every client
      reading the Commanded it is given is OR-8750's
    When: M22-beta, Instruments

  @OR-8750 @P2 @requirement
  Scenario: A command's act carried by every client, the old transcripts' resolution an adapter of their own
    Wanted: the page, the terminal and the runner send every command with its grounded act ({ key, act }); finding a
      row's id again through the frame (PlayerView.resolve and ChoiceIds' positional fallback) kept only as an explicit
      compatibility adapter for the kept transcripts, which no new command reaches, held by a census of the clients
      that send a key without its act; and every client reading the Commanded it is given (PlaySession.command: its
      result, receipt and projection) in place of a frame of its own asked after (OR-8696's remainder). An act sent
      with its row is that row's own and still on offer when it is done, or is refused and the page drawn again: today
      any act on offer is taken whatever row it came with, and one no longer on offer falls through to the row's id,
      which may be another act (CommandCoordinator.act; DR-408) |
      asks/2026-12-19-architecture-reframe.md ("Sending the grounded act is correct");
      asks/2026-12-24-arch-review-leverage.md
    Status: open (19 Dec; census the same day, in-process, every command's resolution counted: the golden walk's
      runner sends every act, 0 of 84 found through the frame; a player who follows the page's lead (HonestPlayer, a1,
      80 steps) sends the row's id, 174 of 180 and 120 of 122 found through the frame, twice a command. Resolved once
      in PlaySession.leg, the same walks find 87 and 60, the record byte for byte the same. The screen's choices now
      carry their row's act and a journey sends it (test/small/acts-carried). Left: the glance's acts carrying it, for
      the headless players that follow the page's lead (HonestPlayer); the page sending it from its rows rather than its
      host finding it in the frame (CommandCoordinator.given); the old transcripts' resolution named as their adapter;
      and every client reading the Commanded it is given)
    When: M22-beta, Instruments

  @OR-8751 @P2 @requirement
  Scenario: The aim's Stand the one reading of what stands in its way, AimContinuity a small policy over it
    Wanted: Stand (src/presentation/stand.ts) the authoritative read of the aim followed: its next step, what
      obstructs it, the help at hand, whether a map is needed and its state, read from the world; AimContinuity and
      AimAside reduced to choosing and marking the offered row that witnesses Stand.next, or telling Stand's
      obstruction, with no topology, knowledge, guard or help reasoning of their own; nothing of the aim written by
      it | asks/2026-12-19-architecture-reframe.md ("Gold continuity is moving upstream correctly"), after OR-8712 and
      OR-8741
    Status: open (19 Dec; first step the same day: AimStand (src/presentation/aim-stand.ts) gathers the world's
      readings of the aim where the company stands, a keeper beyond, its place shut, its site spent, a demand, its
      step across the hex, what lies here, help at hand, each read by AimAside when first asked and once a glance;
      AimContinuity reads them from it, never asking AimAside, AimDemand or AimLeading again (the help and the step
      across had each been read twice a glance), and AimDemand.of takes the demand as read. The glance's continuance
      and gold byte for byte the same over five page-lead walks (a1 twice, thorn, d4, kite: 399 glances, 234 frontiers,
      112 steps, 24 gilded). Second step (stand2-1219): whether the company is in the site the aim names (within) and
      the words of a site still to be explored (deeper) read by AimStand from the world, AimContinuity's own readings
      of them deleted; the gold the same over the same walks (399 glances) and the barrow's and the site's specs. Left:
      the light, the way on through rooms been to (onward), what a way seeks (sought), which AimContinuity still reads
      from the screen; AimAside's own topology; and the Stand read by the session and every client alike). The help at
      hand is named with who and where alone (AimStand.help), and each reader works out the way to them again, which is
      how s22 was told of Dharash with no row that goes there: the help is to carry its next act or journey, or what
      bars it (asks/2026-12-24-arch-critique-marginal-cost.md). Third step (25 Dec, DR-429): the policy itself is one
      order of named rules (AimOrder) over one reading of the glance (AimCase), its four methods of branches gone and
      its answers the same. Left as above, now read in one place, AimCase and the rule that asks. Fourth step (27 Dec,
      guidance2-1227, DR-483): whoever is to be asked along for the aim is one record of the runtime's (Recourses,
      src/process/recourses.ts): what stands in the way, a band, a site, the way into one or a keeper met; why; who, and
      where; and the act on offer that has them along or goes toward them. The gold, the need, the aside, the page's
      reasons, the session and a client's frame read that record, and the player answers only what the company knows and
      reckons (Acquaintance); Outmatched's and AimAside's own readings of it are deleted, and Companions is the
      runtime's. Fifth step (27 Dec, guidance3-1227): whoever holds the place the company stands in against the aim's
      way on, and the act on offer that meets them, is a record of the same kind (Recourses.demand, src/process/
      demands.ts); AimDemand is deleted, and the glance, its reasons and the frame carry every record that stands
      (recourses). Sixth step (the same day and branch): the dark with nothing to see by, about the company or on the
      aim's way, is a record too (Recourses.light): the way out of it, or whoever may yet be asked for a light, or the
      least price known where there is not the coin. Whether the company has a light in hand and who sells one is the
      runtime's (src/process/lights.ts, sellers.ts); SellersKnown is deleted, with CompanyLight's own reading of either and
      LightSought's choice of a seller, and what is known to be dark stays the player's (Acquaintance). Seventh step
      (the same): what the aim waits on to be learned in a thing nothing the company has would change is a record
      (Recourses.unread), with what it wants; Unread has its words alone. Left: every other obstruction (a place
      shut, a keeper with nobody to be asked, a site spent, a hurt or a night wanted, the way on through rooms been
      to, what a way seeks), each still read in src/presentation, AimAside's own topology with them
    When: M22-beta, Instruments

  Scenario: Who is to be asked along for an aim, and why, is one record of the runtime's, whoever reads it
    Spec: test/small/one-recourse.test.ts
    In: who is to be asked along for an aim
    Test: is one record, whoever reads it: the gold, the need, the aside, the reasons, the client
    Sources: OR-8751; the owner's review of 27 December (DR-483)

  Scenario: That record stands through a change it does not turn on, and is made again for one that it does
    Spec: test/small/one-recourse.test.ts
    In: who is to be asked along for an aim
    Test: stands as it was after a change it does not turn on, and is made again for one that it does
    Sources: OR-8751; the owner's review of 27 December (DR-483)

  Scenario: Whoever holds a place against the aim, and the act that meets them, is one record, whoever reads it
    Spec: test/small/one-demand.test.ts
    In: whoever holds a place against the aim
    Test: is one record, with the act that meets them: the gold, the reasons, the client
    Sources: OR-8751; OR-5903; the owner's review of 27 December (DR-483)

  Scenario: The record of a demand stands through a change it does not turn on, and says so where nothing meets it
    Spec: test/small/one-demand.test.ts
    In: whoever holds a place against the aim
    Test: stands as it was after a change it does not turn on, and is made again for one that it does
    Sources: OR-8751; OR-5903; the owner's review of 27 December (DR-483)

  Scenario: The dark on an aim's way, and who sells a light, is one record, whoever reads it
    Spec: test/small/one-light.test.ts
    In: the dark on an aim's way, with nothing to see by
    Test: is one record, with who sells a light and the act it is had by: the gold, the reasons, the client
    Sources: OR-8751; OR-12551; the owner's review of 27 December (DR-483)

  Scenario: The record of the dark stands through a change it does not turn on, and is made again as the purse changes
    Spec: test/small/one-light.test.ts
    In: the dark on an aim's way, with nothing to see by
    Test: stands as it was after a change it does not turn on, and is made again for one that it does
    Sources: OR-8751; OR-12551; the owner's review of 27 December (DR-483)

  Scenario: In the dark with nothing to see by, the record is the way out of it
    Spec: test/small/one-light.test.ts
    In: the dark on an aim's way, with nothing to see by
    Test: is the way out of it, where the company stands in it
    Sources: OR-8751; OR-590; the owner's review of 27 December (DR-483)

  Scenario: What the aim waits on in a thing nothing the company has would change is one record, whoever reads it
    Spec: test/small/one-unread.test.ts
    In: what the aim waits on, in a thing nothing the company has would change
    Test: is one record, with what it wants: what is said, the reasons, the client
    Sources: OR-8751; OR-8840; the owner's review of 27 December (DR-483)

  Scenario: The record of a thing unread stands through a change it does not turn on, and goes once the thing is read
    Spec: test/small/one-unread.test.ts
    In: what the aim waits on, in a thing nothing the company has would change
    Test: stands as it was after a change it does not turn on, and is gone with one that it does
    Sources: OR-8751; OR-8840; the owner's review of 27 December (DR-483)

  Scenario: How the aim followed goes on is one order of named rules, the first with an answer giving it (DR-429)
    Spec: test/small/aim-order.test.ts
    In: the aim's rules, in one order
    Test: gives the first answer, and asks none after it

  Scenario: The place at a glance is made by named passes, each said by how often it changes the page
    Spec: test/small/glance-passes.test.ts
    In: the page made in passes
    Test: gives each pass what the one before it left
    Sources: OR-11501; asks/2026-12-25-hotspots.md; DR-429; old and new alike at every glance the specs take

  Scenario: A command is carried out in one account, its fights fought by whoever asked, and settled in stages
    Spec: test/small/fought.test.ts
    In: a command and the fights in it
    Test: is one account, its fights fought at once or waited on
    Sources: OR-11502; asks/2026-12-24-glance-aim-campaign.md; DR-387, DR-429

  Scenario: Who has the resting page's four rows is one list of named claims over the engine's offer
    Spec: test/small/four-seats.test.ts
    In: the resting page's four rows
    Test: are seated by each claim once, the offer cut before any takes a place, the ways on after a danger and a way out, the ways gathered last
    Sources: OR-11507; asks/2026-12-25-hotspots.md; DR-429; old and new alike at every page the specs' play comes to

  @OR-9140
  Scenario: A temperament's rules are asked of whom the company faces, not of every temperament in the country
    Spec: test/small/temper-facing.test.ts
    In: a temperament's rules asked of whom the company faces (OR-9140)
    Test: bind ?g from those standing with a company before asking a temperament, and fire as before
    Sources: OR-8596 (act-1221): the temper_* rules of data/rules/inhabitants.kyr asked faced() (whether anyone of a
      temperament stands where a company does) and then temperament(?g, …) over the whole country, 143 facts for
      temper_warns (its temperament open) whenever faced() held; facing(?g) and waylaying(?g) bind ?g from the company's
      place first, each binding's variables in the same order, so every instance's id stands. The watch's temper_*
      rules over the golden walk's 42 decisions 1.91 -> 1.35 ms a decision (temper_warns 0.63 -> 0.21). Held by an
      oracle beside play (each CampaignTick.found of such a rule solved without facing(?g) too, 977 calls over
      asks-oracle's walks, none differing in instances or order) and asks-oracle's 589 lines byte for byte

  @OR-9141
  Scenario: A schema's needs of stored facts are joined smallest first and parted by what they share
    Spec: packages/kyr-lang/test/fact-join.test.ts
    In: a conjunction of facts asked whether it holds (OR-9141)
    Test: answers as World.test asking the facts in their order, over seeded worlds
    Sources: OR-8596 (act-1221): after a move within the hex, 47 groundings a decision of the golden walk were asked
      again (each had read at(party, ·), so the keyed filing that wakes a grounding only on what it read could not
      spare it), 37 of them to find nothing again; SchemaAsks.met, the needs asked before grounding, was over half of
      a grounding's time. Its parts of stored facts had been asked in the order written: draw_out went through every
      way in the country (connects(?way, ?whence, site), the third argument the one bound) before asking for any of
      the dozen who could be drawn out, buy_item through every pair of things where the company stands. FactJoin asks
      them smallest first (counted of nothing, read as World.solve reads), parted by the ?variables they share. Every
      party schema's needs asked of the walk's 55 decision worlds, quickest of five: 562 -> 520 ms (buy_item 14.8 ->
      1.2, draw_out 12.2 -> 2.4, use_item 7.1 -> 1.2; the most any rose, make_remedy, 1.8 -> 2.6). Held by an oracle beside play (each FactJoin.holds asked as
      World.test asks the facts too: 48,045 calls over asks-oracle's walks, none differing) and asks-oracle's 589
      lines byte for byte

  @OR-9142
  Scenario: A command's checkpoint copies the record of who is in each group, not each list in it
    Spec: test/small/checkpoint-lists.test.ts
    In: a command's checkpoint of who is in each group (OR-9142)
    Test: shares the lists, which a hire replaces and never changes, and takes the company back to them
    Sources: OR-8596 (act-1221): the checkpoint's structuredClone of the campaign's state was 2.4% of a golden-walk
      decision, most of it the inhabitants (some 22 KB at the walk's sixtieth step, 0.26 ms of 0.27 to copy). Their
      lists are replaced whenever who is in a group changes (Membership), never changed where they lie, so the
      checkpoint copies the record and shares the lists. Held by asks-oracle's 589 lines byte for byte with every list
      frozen at each of its walks' 692 checkpoints (none written in place)

  @OR-9743 @P2 @direction
  Scenario: The presenter graph takes the expensive stable queries one at a time
    Wanted: The presenter graph (src/presentation/presenter-graph.ts, used today by ChartModel alone) takes the
      presenter's expensive stable queries one at a time, by the timing profile: cast seating, known ways and journey
      planning, aim leads and continuity, legal-action grouping, then broader frame components; invalidated by
      connecting WorldReads to the structured command delta (OR-9505), never by another invalidation framework; never
      a wholesale conversion | the owner's architecture review, 24 December (asks/2026-12-17-arch-review.md)
    Spec: test/small/graph-moves.test.ts
    In: the presenter's queries on the presenter graph
    Test: holds a search of the known ways where an act writes nothing it read, and checks it once a world
    Status: closed (24 Dec, triage-1224): the two queries the profile chose are on the graph, each a met scenario of
      its own on this spec (OR-9971, a thing barring a way; OR-9972, the searches of the known ways). The remainder
      is filed, each a row of this file and open: OR-9973 (fight forecasts), OR-9974 (the aim's lead), OR-9975
      (legal-action grouping), OR-9976 (searches somewhere new), OR-9977 (validation by the command's delta) ·
      before: open (24 Dec)
    How: profiled on no-lead-round's a1 walk (scripts/performance/lead-steps, LEDGER=1) and the golden walk
      (frame-parts, glance-parts, kept-recomputes). Cast seating (PlayerView.present) was under 1 ms a step: not
      moved. Moved: a thing barring a way (OR-9971, aim leads and continuity), the searches of the known ways
      (OR-9972, journey planning), each node checked once a world; held by scripts/performance/graph-oracle. What
      remains, by the profile: OR-9973 (fight forecasts), OR-9974 (the aim's lead), OR-9975 (legal-action grouping),
      OR-9976 (searches somewhere new), OR-9977 (validation by the command's delta)
    When: M22-beta, Instruments

  @OR-9971
  Scenario: A thing barring a way is worked out once and held from one world to the next
    Spec: test/small/graph-moves.test.ts
    In: the presenter's queries on the presenter graph
    Test: works out a thing barring a way once, and holds it across a step somewhere new
    Sources: OR-9743 (graph-1224): the profile of no-lead-round's honest walk on a1 (scripts/performance/lead-steps,
      LEDGER=1) had Shut.told at some 9 ms a step, every barring thing's wants worked out again at every frame of an
      aim with a search of the module's acts for each teller. The node reads the world alone, keyed by the company and
      the thing; where the company has been is read after it, the tellers found once a module, and what a telling
      waits on only for the one found. Measured on a1's walk, interleaved with main in six rounds at a load of 2 to 4:
      Narrator.leaf's median a step 43 -> 36 ms and 55 -> 45 (the frame's, ScreenModel.build and Narrator.leaf, 101 ->
      90 and 104 -> 88); the golden walk's medians within the machine's noise (a decision 22 to 27 ms either way). The
      honest walks of a1 and thorn are the same, line for line. Held by the eager oracle (scripts/performance/graph-oracle: the
      golden walk's 58 turns and a1's 100 steps, every node equal to the whole)

  @OR-9972
  Scenario: A search of the known ways is held where the ways it went by come out the same
    Spec: test/small/graph-moves.test.ts
    In: the presenter's queries on the presenter graph
    Test: holds a search of the known ways where an act writes nothing it read, and checks it once a world
    Sources: OR-9743 (graph-1224): the searches had been KeptParts' parts, kept by every read under them, so a thing
      learnt that the ways told read searched again though the known ways' node held (some 150 of a1's 450 searches
      in 100 steps). Asking the known ways of their node directly keeps the search by early cutoff. Validation is
      breadth (the spike's finding 5): asked forty times a step, the node checked every node under it each time (the
      readings checked rose from 424 to 1,219 a step), so an entry now keeps the world it last held in, weakly, and is
      not checked again there (Salsa's verified-at): 389 a step. Over a1's 100 steps the searches worked out fell from
      some 450 to 335 (those for a name written, from about 150 to 32); the frame's time a step did not move beyond the
      machine's noise (a1's median 90 ms either way), the searches for somewhere new (260) being most of what is left
      (OR-9976). The oracle found a defect on the way, mended: a search
      kept to no first place shared its key with one kept to none

  @OR-9973 @P2 @direction
  Scenario: A fight's forecast is kept by its fighters' own stamps
    Wanted: The reckoning of a fight (DangerSense: its trials fought out) is the largest part of the frame left on
      no-lead-round's a1 walk, 12 to 19 ms of a step's own time, kept today by a key of who stands as they stand
      (the creature store is no part of the world's stamps). The presenter graph's spike named it: the creatures want
      stamps of their own, a version per creature, before what reads them can be a node | OR-9743's profile
      (graph-1224)
    Status: open (24 Dec)
    When: M22-beta, Instruments

  @OR-9974 @P2 @direction
  Scenario: The aim's lead is carried from one world to the next where what it read holds
    Wanted: AimLeading.of is worked out once a world (a WorldMemo not carried), and on a1's honest walk it comes out
      the same as the last nine times in ten, some 4 to 5 ms a step. What it reads of the campaign besides the world
      (where the company has been and what it recalls: VisitedPlaces, CompanyRecall; the aim followed) is to be said as
      its args, so that it can be a node of the presenter graph and its world-pure parts (what teaches what the aim
      waits on, AimAdvances.learned; the observations scanned for it) nodes of their own | OR-9743's profile
      (graph-1224)
    Status: open (24 Dec)
    When: M22-beta, Instruments

  @OR-9975 @P2 @direction
  Scenario: The legal actions are grouped by each row's identity and the company's sight
    Wanted: ChoiceGrouping (withheld, place) and Withheld.rows are some 10 ms of a1's step, worked out for every row of
      every frame though four rows in five are of an act asked the step before. A node keyed by a row needs the row's
      identity (its act and bindings) and the company's sight (Knowing: in view, visited) as its args, the spike's
      second blocker (presenter-graph-2026-12-15.md) | OR-9743's profile (graph-1224)
    Status: open (24 Dec)
    When: M22-beta, Instruments

  @OR-9976 @P2 @direction
  Scenario: A search somewhere new grows from the last, and roams on the graph too
    Wanted: Of a1's searches of the known ways, most are for somewhere new (a new key: 357 of 405 workings over the
      graph oracle's two walks), which no node can hold. The search should be derived from the last one and the step
      (the spike's third need: KnownWays.grown does it by hand for one case), its queue a heap, not a list sorted at
      every place settled; and the roaming searches (the open country not yet seen, read of the campaign) brought
      onto the node | OR-9743's profile (graph-1224)
    Status: open (24 Dec)
    When: M22-beta, Instruments

  @OR-9977 @P2 @direction
  Scenario: A node is passed in one test where nothing written since it held is among its reads
    Wanted: A node checked at one world of a line is checked at the next by each of its reads and each node under it
      (KeptReading.holds, some 390 calls a step on a1). The command's delta (OR-9505: the relations and measures it
      wrote) is the names written between two worlds: where none of them is among a node's reads or its nodes', it
      holds in one test (Salsa's durability), connecting WorldReads to the delta without another framework |
      OR-9743's profile (graph-1224)
    Status: open (24 Dec)
    When: M22-beta, Instruments

  @OR-10217 @P1 @requirement
  Scenario: A projection invalidated by what the command changed
    Wanted: Each derived query of the presenter (a PresenterNode or its like) declares the world relations, creature
      ids and installation inputs it reads; after a command only the nodes its delta (World.delta, CreatureDelta and
      the per-creature versions, OR-10214) intersects are worked out again, a cold full recomputation kept as the
      oracle and the incremental frame proved equal to the cold one. First the legal actions, then the scene's rows,
      the gold and the place's presentation; the decision, the still turn and the journey leg measured after each
      family | the owner's architecture review of 26 December (asks/2026-12-18-arch-review.md, §3)
    Status: closed (26 Dec, incr-1226): the first family, the legal actions, measured and found incremental already:
      each schema's grounding kept with what it read (KeptGroundings, OR-91, OR-183, OR-1700, OR-5412), filed by the
      keys the world's writes stamp (LineReads, KeyedReads: the command's delta as the world keeps it) and passed over
      while none is written, held where nothing written is among what it picked (KeptReading.holds), the list worked
      out once a world (CampaignGrounding). Its cold oracle now stands at the campaign's door: CampaignGrounding.cold,
      a grounding and operators of their own keeping nothing, against which Campaign.offered is held after every
      command of a seeded walk, a Tiny world's (test/small/offered-equals-cold) and Iscoed's adit wandered by a seeded
      draw (test/groundings-incremental, 30 commands, 6 s), every grounding passed over held to a fresh one besides
      (ReadsOracle); a stale kept grounding planted fails both. Measured on the golden walk's 50 still turns
      (a profile by bun:jsc's sampler, each turn alone, and timers): the player's legal actions some 8 ms a still turn
      (87 groundings taken a turn, held or grounded again; 1,056 schemas found shut by who they need; 115 passed over)
      and about a third of a decision (the act some 16 to 20 ms); the still turn's frame elsewhere (the screen 42 ms,
      the narrator's leaf 36 of which the glance 26, the act's telling 18 with what is perceived, the act 16). Each
      candidate's verdict kept with what it read was tried and measured: 0.8 ms of the 8 a still turn, and keeping
      them cost more than it saved (1.3 ms against 0.8): not kept. The schemas each actor performs worked out once
      for each (Operators.performed: 1.07 ms a still turn to 0.52). The quality walk's readings, three alternate runs
      each on the shared machine: before, decision 26, 28, 38 ms (p95 52, 66, 82), still turn 98, 115, 135 (p95
      190, 213, 292), leg 24.9, 28.7, 41.9 (p95 110, 132, 159); after, decision 23, 29, 33 (p95 45, 67, 103), still
      turn 87, 102, 111 (p95 173, 206, 242), leg 19.3, 29, 36.7 (p95 102, 115, 120): the same within the machine's
      noise. The next families, each with its cold oracle: OR-10280 to OR-10286
    Spec: test/small/offered-equals-cold.test.ts
    In: the legal actions, kept from world to world, against the cold computation
    Test: agree after every command of a seeded walk of a small world
    When: M22-beta, Instruments

  Scenario: The glance keeps possible companions across turns until the company can pay
    Spec: test/small/companion-priced.test.ts
    In: one who would join for a price
    Test: is the same answer through a wait, and another once the purse has changed
    When: M22-beta, Instruments

  @OR-10281 @P2 @requirement
  Scenario: The glance worked out by its parts, each kept by what it read
    Wanted: The glance (Glance.of, within the narrator's leaf) is 26 ms of a still turn on the golden walk, worked out
      whole for each new reading of the campaign. Its parts (the lead, the ways, the aims, the people) each a node
      kept with what it read and the creature versions it read, a cold glance the oracle after every command; the
      still turn measured before and after. Coordinate with whoever holds Glance's lens filtering | OR-10217's
      profile (incr-1226)
    Status: open (26 Dec)
    Note: r5, quality job 156342194464 in run 50666972773. On one runner, before, after, after, before
      the two presenter changes, still-turn medians over the golden walk's 50 turns were 76.6, 75.0, 74.6,
      78.8 ms. Glance.of means were 13.32, 11.95, 12.00, 13.38 ms. Companions.possible took 0.52, 0.18,
      0.18, 0.51 ms per turn. test/screen-oracle passed the golden walk, seeded journey and Ombra wait.
      The delayed run 50665685349 also finished. In the same order its medians were 69.3, 67.7, 72.9,
      68.9 ms, Glance.of 12.92, 11.60, 13.96, 11.62 and Companions.possible 0.48, 0.17, 0.19, 0.47.
      Only the recruitment saving repeated consistently. The lead, ways and aims remain.
      The quality gate read 74 ms against a kept 63, so the baseline stands.
    Note: r5, diagnostic job 156827133589. Four walks, before, after, after, before. CompanyLight.of
      averaged 0.07, 0.03, 0.03, 0.06 ms per turn. LeadsOn.told averaged 0.04, 0.02, 0.02, 0.04.
      The 50 still turns had medians 86.7, 87.1, 84.9, 83.4 ms. No overall gain established.
      test/screen-oracle passed. All 53 golden walk and 1857 continuity perceptions agreed.
      The subsequent quality gate failed on the old ladder lead. Its replacement passed both gold
      walks in job 156826888393. The full quality gate needs its own reading.
    Note: r5, hosted run 50824044719, job 156853792944. The town and lodging searches now wait for an
      empty selection. test/small/gold-out-townward records zero fallback searches on the way down, previously
      two town searches. The company’s ways from a place are kept by actor, place and their world reads.
      test/small/tower-foot-means compares a cold reading across a wait and a rope purchase. The stair opens
      at purchase. The screen oracle passed. The golden walk and continuity census agreed on 1,915 perceptions.
      In order before, after, after, before, the 50 still turns averaged 1.12, 0, 0, 0.75 ms looking for the
      town and 0.34, 0.28, 0.29, 0.33 ms in KnownWays.stand. Glance.of averaged 12.94, 12.19, 10.52, 11.61 ms.
      Still-turn medians were 70.2, 70.3, 65.9, 68.4 ms. The local saving repeated. Whole-turn timings overlap.
      The quality gate passed with decision, still-turn and leg medians of 19, 71 and 26.7 ms. All three
      targets remain unmet. The gate also passed on the ladder repair alone (50819436391).
    When: M22-beta, Instruments

  @OR-10282 @P2 @requirement
  Scenario: A creature's record read as a keyed read, by its version
    Wanted: A reading that reads the creature store (Campaign.readout, the company's rows, the member sheets, what is
      perceived of the company) reads everything (WorldReads.all), so nothing over it is kept, and CampaignReading
      turns on the whole store's version. A creature read noted by its id and version (CreatureStore.versionOf, beside
      WorldReads' names and picks), a kept reading holding while each creature it read is at the version it read; the
      company's rows (ScreenModel.party, MemberSheets: 4.4 ms and 2 ms a still turn) the first family kept so, held to
      the cold rows after every command | OR-10217's profile (incr-1226); the owner's architecture review of 26
      December, §3 ("creature versioning already provides exactly the right invalidation key")
    Spec: test/small/readout-reads.test.ts
    In: the readout stamped
    Test: keeps sheets by member version and matches fresh party rows after each change (OR-10282)
    Status: closed (31 Dec, register-1231): a creature is read by its id and version (ReadoutReads), and the company's
      rows and sheets are kept while each stands, held to the cold rows. ScreenModel.party fell from 0.54 to 0.31 ms
      and MemberSheets from 0.31 to 0.07 on the spec's yard. The turn as a whole is OR-12075's
    When: M22-beta, Instruments

  Scenario: A member's sheet survives a bystander's wound and changes on their own
    Spec: test/small/readout-reads.test.ts
    In: the readout stamped
    Test: keeps sheets by member version and matches fresh party rows after each change (OR-10282)
    When: M22-beta, Instruments

  @OR-10283 @P2 @requirement
  Scenario: What is perceived worked out once a reading, kept by what it read
    Wanted: PlayerView.observe is asked some five times a still turn (13.8 ms with the legal actions within it), the
      act's telling (CommandTelling.of, 17.8 ms) asking it again for the command told. One reading of what is perceived
      a world, its parts kept by their reads and the creature versions they read, the cold observation the oracle
      after every command | OR-10217's profile (incr-1226)
    Status: open (26 Dec)
    Note: r5, quality job 156540637532 in 50729736059. The full snapshot now joins the screen,
      leaf, chart and views in test/screen-oracle. The golden walk, seeded journey and wait in Ombra
      matched fresh readings. The perception oracle compared 1,862 snapshots including the continuity
      census with no differences. A placement now refreshes the sources of knowledge (OR-10333).
      Names are read directly from the presented entities. The player memo count fell from 90 to 89.
      On one runner, before, after, after, before, the four 50-turn walks each asked for 4.3 observations
      and built 0.9 snapshots per still turn on average. Mean milliseconds per turn for PlayerView.labels
      were 0.65, 0.41, 0.42, 0.57 and for CompanyKnowledge.of 0.32, 0.25, 0.25, 0.33.
      PlayerView.perceive took 4.81, 4.47, 4.64, 4.81. Whole-turn medians of 75.8, 73.8, 76.9 and
      76.7 ms overlap. No whole-turn gain claimed. The cost of asking for a revision and its offers
      remains within observe. Check those dependencies before extending reuse across readings.
    When: M22-beta, Instruments

  @OR-10284 @P2 @direction
  Scenario: The legal actions after a move asked only of what the move changed
    Wanted: The company's move wakes every schema filed on where it stands (at(party, ·)); of the player's groundings
      asked again on the golden walk's still turns, 1,344 of 1,571 gave what they had (191 ms against 62 over 50
      turns), most after a move. Each candidate's verdict kept was measured and is not the cost (OR-10217): the joins
      and the needs asked (SchemaAsks.met, a fifth of the legal actions) are. A grounding brought up to the new world
      by the delta's facts alone (semi-naive: only the candidates the facts come or gone add or remove, the rest kept),
      held to the cold grounding (ReadsOracle, test/small/offered-equals-cold); the decision measured before and after
      | OR-10217's profile (incr-1226)
    Status: open (26 Dec)
    Note: r5. BindingPlan keeps the order of joins for each schema with and without an actor.
      An incomplete query replans its remaining joins. WorldReads.required passes just the failed
      prerequisite's reads to the enclosing grounding. test/small/grounding-by-place checks 600
      changes against exhaustive bindings, an incomplete proposal and two witnesses to the same act.
      packages/kyr-lang/test/fact-join checks nested, whole and discarded reads and an exception.
      Join planning alone reduced binding time but failed the decision gate at 26 ms (156552684497).
      With both changes, quality job 156560791800 in 50736159459 passed with unchanged bands.
      The 354 lines from asks-oracle matched main 8cc41793e, including the golden walk, eager and
      lazy placements and the gold walks on iscoed and a1. On one runner, before, after, after, before,
      the median decision over 42 acts took 21.8, 19.8, 19.2, 21.2 ms. The legal actions alone took
      6.4, 5.7, 5.3, 6.0 ms. Mean binding time per still turn was 1.19, 0.90, 0.91, 1.22 ms.
      Whole-turn medians overlap. The separate quality walk measured 21 ms per decision, 72 ms for
      a non-journey turn and 25.1 ms per leg, all over target. OR-10284 stays open. Woken schemas
      still recompute candidates and the number of joins per still turn remained 27.1.
    When: M22-beta, Instruments

  @OR-10285 @P2 @requirement
  Scenario: The choices grouped once for each row that changed
    Wanted: ChoiceGrouping.group lays every row of the frame again for each new reading (5.5 ms a still turn on the
      golden walk). Each row's grouping kept by the act it is and what the grouping read of the world for it, the cold
      grouping the oracle after every command of a seeded walk | OR-10217's profile (incr-1226)
    Status: open (26 Dec)
    When: M22-beta, Instruments

  @OR-10286 @P2 @requirement
  Scenario: The act's own share of a decision profiled and made incremental
    Wanted: A decision is the act and the legal actions after it; the act is some 16 to 20 ms of it on the golden walk
      (the watch's rules fired and passed, the townsfolk's plans grounded, the act's consequences composed). Profiled
      by its parts as OR-10217 profiled the frame's, its largest family kept with what it read beside its cold oracle;
      the decision measured before and after (the owner's budget is 15 ms) | OR-10217's profile (incr-1226)
    Status: open (26 Dec)
    Note: r5, 28 December (act-cost-1228). Profiled by its parts over the golden walk (42 decisions, 50 still turns,
      23 legs). A decision asks 84 rules and solves 21, asks the people 585 times what they would do and searches 0.1
      plans, and projects the creature facts 7.2 times; a leg asks 299 rules and solves 49. One rule was 568 of the
      645 ms in which the world's rules were solved: temper_yields, solved 51 times, 46 of them woken by the company's
      move, and holding once. It asked which bargaining bands were outmatched, and by any group, before it said the
      company (since OR-8103, 17 December). Asked from the company's place first (implored, imploring), it is solved 3
      times; the facts it goes through fall from 133,329 to 1,182, and every rule's together from 163,329 to 31,182.
      In one process on this machine (load 7 to 13), before, after, after, before, twice: the rules within a decision
      took 8.0, 4.3, 4.2, 8.1 and 7.0, 5.2, 6.7, 13.4 ms on the mean; its median was 25.4, 23.6, 21.9, 26.5 and 24.3,
      28.6, 33.9, 33.9 ms, which overlap: no gain claimed for the median decision (415 of the rule's 568 ms had been
      in legs), nor for the still turn (80.6, 89.7, 84.5, 102.5 and 87.4, 100.3, 133.4, 143.4). The gain is the leg's
      (OR-10802). The 15 ms are not met. Held to the old condition at each of 948 passes, asked and passed over, of
      the golden walk and four led lives (44 legs), none differing, and by test/small/temper-facing. What remains of a
      decision, largest first: the legal actions, the creature facts projected, what is perceived settled, who is
      present.
    When: M22-beta, Instruments

  Scenario: A band that begs is asked of who stands where the company does, not of every band in the country
    Spec: test/small/temper-facing.test.ts
    In: a band that begs, asked of who stands where the company does (OR-10286)
    Test: reads no more as the country's bargaining bands grow, where it had read each of them
    Sources: OR-10286; act-cost-1228, 28 Dec

  Scenario: A band yields in the same watch, and breaks a rest with the same words, as every rule asked afresh
    Spec: test/small/temper-facing.test.ts
    In: a band that begs, asked of who stands where the company does (OR-10286)
    Test: yields in the same watch, and breaks a rest with the same words, as every rule asked afresh
    Sources: OR-10286; act-cost-1228, 28 Dec

  @OR-10280 @P1 @requirement
  Scenario: The chart beside the screen worked out only where what it read was written
    Wanted: ScreenBeside's chart (ChartModel.part, its regional part above all, PresenterNode 'chart part') is the
      largest share of a still turn's screen: 17.7 ms of 42 on the golden walk's still turns (incr-1226's profile),
      worked out again on nearly every turn though the map is hidden under compactification. Its reads made finer
      (the company's place and what it knows, not every way of the country), or the chart drawn only where a step
      asks for it (the engine's hint, never the page's), each held to the cold chart (PresenterNode.oracle) after
      every command of a seeded walk; the still turn measured before and after | OR-10217's profile (incr-1226)
    Status: closed (26 Dec, chart-1226): measured again by its parts on the golden walk's 50 still turns (timers
      about each part, each turn alone): ScreenBeside 13 to 15 ms a still turn on the mean (7 to 9 the median), of
      which the region's chart 4.6 (ChartModel.kept) and the journeys beside it 4.5 to 5.7 (Itineraries.shown); the
      17.7 had counted more than the chart. Not lazy: the engine reads the region every turn (MenuModel's journeys
      and region.land.tracts, Itineraries' key and drawn, Scenery's terrain and marks, SceneKinds, KnownWays,
      Bearings for the glance and the affordances), so its reads were made finer. It had been drawn again on 32 of
      the 44 still turns that built a screen, on every fact learnt and every flag an aim's condition reads (the
      chart part read knows, ownedItem, able, day, achieved and some thirty quests' flags through KnownCountry and
      the aims' conditions). What the company knows of the country is now a node for each part (KnownCountry: the
      places told of, the ways told, the places seen, the places its aims name, what it has looked out over,
      wayfinding) and the names learnt for the glosses one more (ChartModel.learnt), each with early cutoff: the
      chart part reads only the country's geography (connects, passageKind, landform, terrain, travel times) and
      those nodes, and is drawn again on 22 of 44, for a place first been to or a new module alone. Held to the cold
      chart (no node, no part and no reading carried over) after every command of a seeded walk, every node asked
      held to itself worked out whole besides (PresenterNode.oracle); a fact told that leads nowhere and a flag an
      aim reads draw nothing again (failing before). The quality walk, five alternate runs on the shared machine (the last two under
      another builder's suite): before, still turn 79, 79, 98, 116, 92 ms (p95 155, 146, 209, 228, 179), decision
      23, 21, 23, 26, 23 (p95 50, 37, 66, 68, 48); after, still turn 78, 76, 90, 85, 90 (p95 147, 146, 169, 161,
      185), decision 21, 21, 23, 23, 24 (p95 51, 37, 42, 42, 54): a millisecond or two at best, within the
      machine's noise, and no baseline lowered. The rest of the chart's cost is a new module's (OR-10290) and a
      place first been to (OR-10292); the journeys' is OR-10291
    Spec: test/small/chart-equals-cold.test.ts
    In: the chart beside the screen, kept by what it read, against the cold chart
    Test: agrees after every command of a seeded walk, and is drawn again for fewer commands than were taken
    When: M22-beta, Instruments

  @OR-10290 @P2 @requirement
  Scenario: What was kept carried across a module's take-up, where the take-up touched none of it
    Wanted: A take-up (PendingPlacements, a placement installed between turns) or an install makes the module new,
      and every reading kept by it (PassageModel.lasting, each PresenterNode's entries, KeptReading.memo) is worked
      out cold on the next turn: on the golden walk the chart's first still turn after one took 20 to 54 ms (170 to
      323 ways of the country read again) against 0.5 to 5 otherwise, the largest of its still turns' chart times.
      What a module's growth adds (its entities, relations and facts) is its delta; a reading none of it touches is
      carried to the new module, a cold oracle beside it | OR-10280's profile (chart-1226)
    Status: open (26 Dec)
    When: M22-beta, Instruments

  @OR-10291 @P2 @requirement
  Scenario: The journeys beside the screen kept by what they read
    Wanted: Itineraries.shown is 4.5 to 5.7 ms of a still turn on the golden walk's mean, as much as the chart. Its
      key works out where the aim's means are sold (Itineraries.means: AimLeading, about 1.4 ms) at every ask, and
      what it is kept by (KeptParts, the whole region's token and every place been) is worked out again at every
      step. A node of the presenter graph by the aim followed, the region's journeys and the places been, with a cold
      oracle after every command of a seeded walk | OR-10280's profile (chart-1226)
    Status: open (26 Dec)
    When: M22-beta, Instruments

  @OR-10292 @P3 @requirement
  Scenario: The region's chart not drawn again for a room of a town already on it
    Wanted: The region's chart is keyed by every place the company has been (ChartModel.partKey), so a step into a
      new room of a town draws the whole region again (2 to 5 ms on the golden walk) though no area, way or cell of it
      changes. Keyed by what of those places it reads (the areas been in, the stretches of open country, the ends of
      the ways drawn), or grown from the last chart by the place added, held to the cold chart | OR-10280's profile
      (chart-1226)
    Status: open (26 Dec)
    When: M22-beta, Instruments

  @OR-10391 @P1 @defect
  Scenario: A page inside the first dungeon is worked out as quickly as one in the town
    Spec: test/small/forecast-asks.test.ts
    In: whether a fight asks before it is begun
    Test: parts from a settled reckoning one time in a thousand at the most, over every odds
    Wanted: The glance in the barrow's rooms takes as long as any other's. On s0's life 13 the glance takes 1.27 s in the
      chamber, 1.59 s in the recess after a fight and 0.6 s at the north recess, against 10 to 70 ms in the town; coming
      into the barrow, the screen takes 0.8 to 1.0 s | reviewing OR-10378, 28 December: the walks had not gone there
    How: read by Costs in a turn (the glance 1 call, no fight reckoned under its name). Not the aim's weighing of the ways
      (AimLeading.weighed), which was turned off and changed nothing. Guarded.hostile over every way (glance.ts, the
      dwellers beyond each reckoned by DangerSense, up to 192 fights a band) is the first to profile
    Status: closed (28 Dec, danger-1228): test/small/forecast-asks. The glance asks only whether a band's fight could be
      lost or end the one who plays, and that is settled by fewer of the same fights (DangerSense.asks); bands two ways
      on, not one, are reckoned while the player reads (ReckonedAhead). Its figures then (26 ms at the median and 142 at
      the longest on life 13's 36 turns below) hold no more: the question alone is held to more fights since (OR-13130,
      OR-13132), and a page asks as much again of the same bands otherwise. What a page after an act that leaves the
      company otherwise paid is OR-13131; what is left, the worst page and its figures, OR-13133; a walk with no time
      between acts, OR-10430
    When: M22-beta r5, Instruments

  @OR-10430 @P2 @requirement
  Scenario: A band's whole forecast, first asked at the act, costs a turn no more than a tenth of a second
    Wanted: Where nothing was reckoned ahead (a walk, CI, the terminal, an act pressed at once, or a band whose fighters
      a fight has just changed), a screen that says a band's forecast plays it whole at the act: on s0's life 13 the
      barrow's mouth takes 591 and 705 ms, its back stone 432 and 644, for 66 to 264 fights of some 3 ms each. The words
      need those fights (OR-10211); a fight costs 2.1 ms warm where it cost 3.0, and is spread thin now (what each could
      do 15%, their choosing 14%, their blows 28%, the making of the fight 16%) | OR-10391's remainder (danger-1228)
    Status: open (28 Dec)
    When: M22-beta, Instruments

  Scenario: Whether a fight asks before it is begun is the whole reckoning's answer, by fewer of its fights
    Spec: test/small/forecast-asks.test.ts
    In: whether a fight asks before it is begun
    Test: is the whole reckoning's answer, by fewer of its fights, whichever is asked first
    Sources: OR-10391; danger-1228, 28 Dec

  Scenario: Whether a fight asks before it is begun, held to the whole reckoning on a walk into the barrow
    Spec: test/danger-verdict.test.ts
    In: a fight asked of on the way down
    Test: is said as the whole reckoning says it, band by band
    Sources: OR-10391; danger-1228, 28 Dec

  @OR-13130 @P1 @defect
  Scenario: A few unlucky first fights send no company round a band that it should beat
    Wanted: "a fight asked of on the way down" was answered other than by the whole reckoning in 182 readings of 513, over
      three bands on s0's monk: asked by 2 falls in 6 fights, 4 in 18 and 2 in 6, where the one who plays falls 18, 19 and
      11 times in 192, the forecast says "should beat them" and the page led the company round | the full lane of
      join-1229, 28 December
    Spec: test/small/forecast-asks.test.ts
    In: whether a fight asks before it is begun
    Test: takes no yes of a few unlucky first fights, where she falls less than one time in ten
    Status: closed (28 Dec, forecast2-1229): the question is asked after every six fights, each one chance more to be
      misled, so a yes is held to bounds at 99 in 100, a no to 95 as before, and where the whole reckoning would stop this
      stops with it (ReckonSample.asks). Over 462 bands of s0, pufopude, nuvabefu and talirawe it had parted from the whole
      3 times and then never, by 31 fights a band for 25 (the whole plays 88); at an assault's one in twenty, once and
      then never, 26 for 24. One band more did part, and the bound was raised again: OR-13132. A floor of 24 fights before a yes still parted once, by 33. A band that sits on the line is played
      to the most, as the whole is: over 25 pages of s0's barrow and halls, asked cold, 3,534 fights for 1,632
    When: M22-beta, Game

  @OR-13131 @P1 @defect
  Scenario: The page after a night's rest, a friend asked along, a light lit or a fight won is not waited for
    Wanted: Every fight a page weighs is another fight for a company that stands otherwise, and what was reckoned while
      the player read was reckoned for the company as it stood: on s0's monk the page after a night at the shrine played
      534 fights (1.4 s), after a companion joined 318, and after a fight at the stair's foot 372 | reading what each page
      of a led life plays cold, 28 December
    Spec: test/small/standing-ahead.test.ts
    In: the bands about a company, once an act has left it otherwise
    Test: are weighed by fights played before a rest, and told the same
    Status: closed (28 Dec, forecast2-1229): what the pages lately asked of fights is noted by band (Weighed), and asked
      again while the player reads, of the company as an act offered there would leave it (StandingAhead: rested, warded,
      a light lit in the dark, a companion joined), and in a fight, once it is half won, of the company as it would come
      out (DangerAhead, between the player's blows): in 15 fights of 16 the last blow left it as it stood when asked. The
      same fights by the same keys, so no word changes. Over 60 steps each of four lives (s0's monk and cleric, s4's
      mage, s1's warrior; 285 pages) the pages play 3,846 fights for 9,756, and 12 wait for more than 150 ms of them where
      27 had; on the monk's the fights take 22 ms of a page at the 95th in 100 for 1,029, and at the worst still 2 s
      (OR-13133). Most pages play none, before and after. The host plays the more for it while the player reads: 6,048
      fights over the monk's 60 steps
    When: M22-beta, Game

  @OR-13132 @P1 @defect
  Scenario: Five unlucky fights in the first eighteen send no company round a band that it should beat
    Wanted: "a fight asked of on the way down" was answered yes of the ossuary's dwellers, where the whole says no, in 12
      readings of one standing (the monk at 4 hit points, two friends beside him): 5 falls in the first 18 fights, 19 in
      192, 72 in 1,000 | the full lane of join-1229, CI 52302979092, 28 December
    Spec: test/small/forecast-asks.test.ts
    In: whether a fight asks before it is begun
    Test: takes no yes of a few unlucky first fights, where she falls less than one time in ten
    Status: closed (28 Dec, forecast2-1229): the quick verdict's fault and not the spec's sampling. A yes held to 99 in
      100 at each of up to 32 looks parts from the whole 16 times in 12,600 fights drawn again from 504 real ones, one
      led life in twenty; held to one in ten thousand (ReckonSample.strict), never, by 40 fights a band for 32 (the whole
      plays 88). None of the 504 parts
    When: M22-beta, Game

  @OR-13133 @P1 @requirement
  Scenario: The worst page of a led life waits for no more than 150 ms of fights
    Wanted: OR-13131 left the pages that a story put in, an act's own time, a road or a cure made slow, and OR-13220 to
      OR-13222 mended those: over 60 steps each of s0's monk, s1's warrior and s4's mage, read as a player reads, the pages
      play 1,626 fights for 5,304, and 7 of 193 wait for more than 150 ms of them (some 70 fights) where 16 did, the worst
      of them 492 for 1,020. What is left cannot be known on the page before: the last exchange of a fight, where it hurts
      one of the company (492); somebody met on the road the moment a wait brings them (288); who comes in by night (222
      and 180: OR-13224); the first rooms of a level come to (156, 126); and a way gone and a candle lit in one press (96).
      In each the most of it is one band whose fight sits near a line and plays all its 192. Asked at once, with nothing
      read ahead, the same three lives' 194 pages play 11,064 fights for 13,548 since a page weighs only what one of its
      rows turns on (the scenario below), and every page is the same; the worst plays 588 for 636. Of what is left there a
      third is the words of rows that say how a fight heard ahead would go, and a third what holds the company from the
      rest of a site, where every room of it is held. A pause long enough for the stories come near to be taken up
      (EngineTakeUp.run) is not counted in the 1,626: with it the lives take other turns, and their pages play 5,334
      fights, the worst 636; why what was weighed before is asked again there is the next to find. So what is wanted is a
      fight that costs less (2 to 2.5 ms on this machine, no part of it standing out), or a page that may be read before
      the odds of what is not beside the company are in | OR-13131's remainder, 28 December
    Status: open (28 Dec)
    When: M22-beta, Game

  Scenario: A page plays out the fights that one of its rows turns on, and no others
    Spec: test/small/least-weighed.test.ts
    In: the fights a page has no need of
    Test: are not played for the rooms nearer than the quiet one that the rest of a site is gone to by
    Sources: OR-13133; fightpage-1230, 28 Dec

  @OR-13220 @P1 @defect
  Scenario: A story put in between two pages lets no forecast go but those it changes
    Wanted: A forecast was kept by the whole catalog its campaign was installed with, and a story taken up between two
      pages makes that anew, so every fight weighed before it was weighed again on the page after it: 288 fights over s4's
      mage, for a story of a man on the road whom none of those fights had in them | reading what each page of a led life
      plays, 28 December
    Spec: test/small/forecast-keyed.test.ts
    In: a forecast kept by what it depends on
    Test: stands as a story brings kinds nobody there is or holds, and is made again for one of theirs made otherwise
    Status: closed (28 Dec, fightpage-1229): a forecast is kept by the kinds its own fighters are of, wear, use up and
      carry, each as its campaign makes it (ForecastKinds), and by the setting's catalog (ForecastKeys.rules). The dice
      of its fights are keyed as they were, so no word changes. Without it the spec plays 150 fights for none
    When: M22-beta, Game

  @OR-13221 @P1 @defect
  Scenario: Whether the one who plays would fall in a fight is settled by as few of its fights as settle that
    Wanted: Where the page keeps from leading back into a room (Guarded.felling), it wants to know only whether the one
      who plays would fall there, and it asked for the whole forecast: up to 150 fights more, to part odds near nine in ten
      that no word of the page then said | reading what each page of a led life plays, 28 December
    Spec: test/small/forecast-asks.test.ts
    In: whether a fight asks before it is begun
    Test: says whether she would fall as the whole does, by fewer of its fights
    Status: closed (28 Dec, fightpage-1229): a question of its own (DangerSense.fells), its yes held to the one in ten
      thousand that a fight's asking is held to (OR-13132). Neither parts from the whole reckoning in any of 513
      different fights that eight lives' pages asked of, by 54 and 53 fights a band where the whole plays 87; and the walk
      into the barrow holds both, band by band (test/danger-verdict)
    When: M22-beta, Game

  @OR-13222 @P1 @defect
  Scenario: The page after hours waited, a road gone or a cure is not waited for
    Wanted: OR-13131 weighed the bands ahead for a company rested, joined, lit or come out of a fight, and an act that did
      nothing to the company still left it another by the time it took: two hours waited in which a candle and Mage
      Armour went out, 774 fights on s4's mage; a road at the end of which s0's monk was weary, 330; and a cure guessed
      at by dice not its own, 792 played for nobody | reading what each page of a led life plays, 28 December
    Spec: test/small/standing-led.test.ts
    In: the bands about a company, once the time of an act has left it otherwise
    Test: are weighed by fights played before the hour their ward runs out in
    Status: closed (28 Dec, fightpage-1229): the company is foreseen as what the page leads with would leave it: at the
      place it goes to, by the dice the act will throw (Campaign.fieldSeed), and with what will have run out by then run
      out, weary or hungry as the world's own rules have it (StandingAhead). A fight about to be won is weighed for from
      three fifths of the foes' life, not half. Without it the spec's four acts play 168, 168, 180 and 240 fights at the
      page after them, for none. The host plays the more for it while the player reads: 59,910 fights over the 180 steps
      of OR-13133 for 42,835, and none of its steps is longer than it was
    When: M22-beta, Game

  @OR-13223 @P2 @defect
  Scenario: A charm taken into the pack is in the forecast of the fights it works in
    Wanted: What works for its bearer unworn (a black card, thieves' tools) was no part of what a forecast is kept by, so
      a fight weighed before one was taken was told as it stood without it until something else about the company
      changed | found with OR-13220, 28 December
    Spec: test/small/forecast-keyed.test.ts
    In: a forecast kept by what it depends on
    Test: is made again for a charm taken into the pack, and not for a thing of no use in a fight
    Status: closed (28 Dec, fightpage-1229): what works carried is named in the forecast's key (ForecastKinds.borne)
    When: M22-beta, Game

  @OR-13224 @P2 @requirement
  Scenario: Whoever will have come in by morning is weighed before the night
    Wanted: Newcomers to a site are drawn as the watches of a night pass, so no page before it can weigh them, and the
      page after it does: 180 fights on s1's warrior and 222 on s4's mage, up to 192 of them of one band on the line of
      falling one time in ten. Wanted is that the night's comings are drawn ahead by the dice they will be drawn by, or
      that the night itself weighs them as it passes | OR-13133, 28 December
    Status: open (28 Dec)
    When: M22-beta, Game

  @OR-13667 @P2 @defect
  Scenario: A band that the hour brings a step from the company is weighed before that hour
    Wanted: The turn that searched the gatehouse of the Iscoed gate took 271 ms, 190 of them 102 fights with the conger,
      which the world's own rule puts in the well below from nine at night: the host foresaw how the hour would leave the
      company, and not whom it would bring. With the SRD's bodies that fight sits near a line, where thirty fights had
      settled it, and the slowest turn in twenty stood at 12.8 times the fixed reckoning for a limit of 9.77 | the
      nightly of 30 December
    Status: closed (30 Dec, nightly-1230): the company foreseen after an hour has whoever the world's rules bring or
      take by that hour, the conger among them, and ReckonedAhead.about weighs a band newly a step from it; the search
      takes under 150 ms, and the slowest turn in twenty is 171 ms for 271, 8.15 times the fixed reckoning for 13.12
      by the same machine. Whom a night's dice bring is OR-13224's still
    Spec: test/small/standing-led.test.ts
    In: the bands about a company, once the time of an act has left it otherwise
    Test: are weighed before the hour that brings one of them a step from the company, where the page offers to wait it
    When: M22-beta, Instruments

  Scenario: The bands about a company that a friend joins are weighed before he does
    Spec: test/small/standing-ahead.test.ts
    In: the bands about a company, once an act has left it otherwise
    Test: are weighed by fights played before a friend joins
    Sources: OR-13131; forecast2-1229, 28 Dec

  Scenario: The bands about a company in the dark are weighed before a torch is lit
    Spec: test/small/standing-ahead.test.ts
    In: the bands about a company, once an act has left it otherwise
    Test: are weighed by fights played before a torch is lit
    Sources: OR-13131; forecast2-1229, 28 Dec

  Scenario: The bands about a company in a fight are weighed before the fight is won
    Spec: test/small/standing-ahead.test.ts
    In: the bands about a company, once an act has left it otherwise
    Test: are weighed by fights played before a fight is won
    Sources: OR-13131; forecast2-1229, 28 Dec

  Scenario: A company come out of a fight is weighed once the fight is near won, and its foes as down
    Spec: test/small/standing-ahead.test.ts
    In: the bands about a company, once an act has left it otherwise
    Test: are weighed of a company come out of a fight only once the fight is near won, and of its foes as down
    Sources: OR-13131; forecast2-1229, 28 Dec

  Scenario: A fight played out only to be reckoned is the fight itself, event for event
    Spec: test/small/forecast-asks.test.ts
    In: a rehearsal
    Test: is the fight itself, event for event
    Sources: OR-10391; danger-1228, 28 Dec

  @OR-10801 @P2 @requirement
  Scenario: The way into a country not yet entered settles as any act does
    Wanted: The last leg of a journey over a march-stone settles in 1.4 to 3.1 s headless on a busy machine (28
      December, crossing-profile --asked at load 10) against an ordinary act's 300 ms. It comes once a country. Within
      300 ms, or a budget of its own for this one act, set on what a CI runner reads | split from OR-5320, 28 December
      (speed-1228)
    Status: open (28 Dec)
    How: what joins the world checked for what it adds alone; a country's composing done ahead of the
      crossing, a turn at a time, as its drawing is (OR-8500)
    When: M22-beta, after r5

  @OR-11194 @P2 @requirement
  Scenario: What a command did to the stories installed is read from the stories it touched
    Wanted: After each act every installed situation's conditions and phases are tried in the world before and after it
      (CommandLineage.of), so the cost of an act grows with the stories installed and not with what it did. The
      review's trial with parts the engine has already (KeyedReads, LineReads) tried 5 conditions for 4,001 at a
      thousand situations, the lineage the same. Acceptance: the lineage of every act of the golden walk and of four
      led lives is the same, byte for byte, as the whole reading's; the conditions tried an act do not rise with
      situations the act does not touch; what is kept for it is measured | the review of 24 December
      (asks/2026-12-24-arch-critique-marginal-cost.md)
    Status: open (24 Dec)
    How: what the final world's changes touch, what the act serves by name, and what is newly installed or cannot be
      keyed, in the order declared; the whole reading kept beside it as the oracle. With it the reads that ask a whole
      relation a question about one row: ProcessActs.held, WayBars.opening, Troubles.broughtUp, each only as far as
      the reads census shows it asked
    When: M22-beta, Instruments

  @OR-10802 @P2 @requirement
  Scenario: A journey's leg takes five milliseconds at the median
    Wanted: A leg's median is 14 to 19 ms on CI (three nightlies' quality gates) against 5 (BRIEF §4). Most of
      it is the world's rules woken by the watches the leg passes, 10 to 15 ms | split from OR-4881, 28 December
      (speed-1228)
    Status: open (28 Dec)
    How: a rule asked again only where what it read has changed, the people's moves waking no rule that asks after
      another (OR-2070's direction)
    Note: r5, 28 December (act-cost-1228). Of the rules a leg wakes, temper_yields alone was 415 of the 453 ms they
      were solved in over the walk's 23 legs, woken as the company moved. It is now asked from the company's place
      (OR-10286). In one process on this machine (load 7 to 13), before, after, after, before, twice: the leg's median
      54.9, 26.6, 27.2, 31.5 and 41.6, 26.6, 31.0, 43.9 ms, its rules' 27.4, 7.5, 8.5, 15.9 and 23.2, 7.8, 10.4, 22.6.
      The leg fell by about what its rules did (15 and 14 ms on the mean of the medians): the work did not move
      elsewhere in the leg. The 5 ms are not met, and the quality gate's own reading on CI is still to come. What
      remains of a leg's watches is spread over 299 askings; the dearest rule left, lingers, solves in 0.5 ms a leg.
    When: M22-beta, after r5

  @OR-2200 @P2 @requirement
  Scenario: What is withheld is worked out by what changed, not whole for every revision
    Wanted: What is withheld is worked out whole for every revision: the three readings of what the company could do but for a skill, the coin or someone's will (SkillReading, CoinReading, RefusalReading, beside the rows: Withheld.rows) each ground the actions again in a world supposed for them, every act and every hour of a wait, though kept groundings make each schema cheap: 2 to 3 ms a turn of the golden walk, some 2 ms an hour in Ombra's corpus case, the screen's largest part left there (scripts/screen-parts.ts). Each reads the campaign's readout (every creature, read whole: WorldReads.all) and what is on offer, so none can be kept by its world reads as it stands. Wanted: each kept as a part, by the world it read (the supposed world's names are the world's), the operators on offer by their tokens and the party's records, its readout read outside it; held by test/screen-oracle | OR-1362's measured remainder (screen-1128, 28 November)
    Status: open (28 Nov)
    When: M22-beta, Instruments

  @OR-2201 @P2 @requirement
  Scenario: A fight foreseen at first sight is reckoned ahead, never on the turn it is seen
    Wanted: A fight foreseen at first sight is played out whole on the turn it is first seen: DangerSense.reckon plays six to eighteen or more fights for a lineup it has not reckoned (who would fight, how each stands), some 40 to 60 ms a time, seven times on the golden walk's turns without a journey (300 ms of them), so that the walk's p95 turn without a journey is a fight foreseen. DangerSense.advance already reckons a fight a trial at a time while the player reads (the host's idle, OR-145 (b)); wanted: the screen's reckonings of a lineup newly in view begun ahead the same way, or the trials made cheaper, never a reckoning that differs from the one at the act | OR-1362's measured remainder (screen-1128, 28 November)
    Status: open (28 Nov)
    When: M22-beta, Instruments

  @OR-2202 @P2 @requirement
  Scenario: The ways, the chart and the services are worked out by what an act changed
    Wanted: The parts of the screen each act of the golden walk wakes are worked out whole: the ways from each place the company stands (KnownWays.tree, 137 times over the walk's 53 turns without a journey), the chart and the journeys (39 and 38), the services (36: every counter read again where anyone stands at one moves, at picked) and the quarters (22), each again whole for a write to any of what it read; and the grouping of the rows asks every row what it would teach (Knowing.teaches, three fifths of ChoiceGrouping), and the glance its aim aside (AimAside) and the talk's weight every aim's advances (AimAdvances), per act. The turn without a journey stays 85 to 107 ms against BRIEF.md §4's 30. Wanted: those parts kept finer, by place or by row (a search kept for each place it settles, the services by counter), each held to its afresh by test/screen-oracle | OR-1362's measured remainder (screen-1128, 28 November)
    Status: open (28 Nov)
    When: M22-beta, Instruments

  @OR-1439 @P2 @requirement
  Scenario: A journey's leg wakes only the rules that its move bears on
    Wanted: What still costs a journey's leg in the world's own act, after OR-1438 (the golden walk's 17 legs, about 47 ms of act each, unwrapped): the rules held on a part asking of a ?variable (the temperaments' rules, held on every fact of where anyone is, asked some 68 times a walk each; owner_objects and its kin) wake on any write of their relations, and are solved whole; the projection of each actor's facts (Campaign.refresh, about 6 ms a leg; CreatureFacts.project and changes) runs every watch; and the rest of Campaign.complete's own watches (the planner's NPCs, perceptions settled) about 24 ms a leg | the Game builder, 27 November (OR-1438)
    Status: open (27 Nov)
    When: M22-beta, Instruments

  @OR-4880 @P2 @requirement
  Scenario: A schema whose need is a measure is not grounded whole to come to nothing
    Wanted: Of the schemas a move grounds again and that come to nothing, those whose need is a measure are still grounded whole: sell (pays(buyer, form) >= 1), 35 asked on the golden walk, none giving an act, about 0.8 ms each; buy_item, change_thing_paying and change_thing_spending likewise compare a measure. A comparison of a measure asked of what the place proposes could be a need (SchemaAsks), as a query's proposals now are (QueryProposals) | the or1700-1201 builder, 1 December (OR-1700's remainder)
    Status: open (2026-12-01)
    When: M22-beta, Game

  @OR-6050 @P2 @requirement
  Scenario: A country's joined check trusts what was checked as its module was composed
    Wanted: A crossing's joined check still reads what joined fact by fact: the country beyond's road adds some 17,000 initial facts, each checked again in the world (7 to 8 ms) though each was checked as its module was composed; the copies' lookups re-asked one declaration at a time (some 3,000 rules and observations, 10 to 13 ms); and the joined part's own scans (the sources it names, 3 ms). The join's check is 41 to 52 ms of the 300 ms a crossing is allowed (OR-127). Wanted: a module's facts checked as composed held at the join on their lookups as its acts are (one evidence for the list, not one for each fact, for the heap's sake), and the lookups re-asked once for an installation, not per declaration | spine2-1201, 1 Dec (scripts/performance/crossing-profile.ts; the check by its parts)
    Status: open (2026-12-01)
    When: M22-beta, Game

  @OR-2072 @P3 @requirement
  Scenario: A grounding left asleep costs the legal actions nothing when it wakes
    Wanted: A kept reading decides whether what it picked of a name written was written by diffing the name's facts between the world it was kept in and this one (KeptReading.holds), so that a grounding left asleep while others were brought up reads the diff from a world of its own: filed by what they picked, the kept groundings cost the legal actions 2 to 3 ms an act more for none fewer asked again (OR-1700, 28 November). The stamps of the things picked (KeyedReads' first and second places) could answer it with no diff | the reads-1128 builder, 28 November (OR-1700)
    Status: open (28 Nov)
    When: M22-beta, Instruments

  @OR-12938 @P2 @requirement
  Scenario: An hour's wait reads the few creatures it moves, and not every one there is
    Wanted: On two countries read, an hour waited reads all 392 and all 506 creatures, for the transcript's digest
      (Digest.of) and for the conditions that tick; everything else that reads them wants one to six. Wanted: the digest
      taken of the same values, in the same order, from what is kept of each creature, and the creatures with a condition
      running kept as a set; each command, an undoing, a replay and a resuming held to the whole reading; the reads
      counted, and the first frame and an act pressed at once timed old and new in pairs | the review of 28 December,
      step 5 (DR-505); design-lazy-activation.md
    Status: closed (29 Dec, hour-1231): the digest keeps its words for each creature and the clock whether a condition
      of it runs, each by the creature's version (EachCreature), and a commit asks whose each thing is of what was kept
      as records were written (ItemOwners), no longer of every creature. An hour waited reads none it does not move,
      where it read 909 of s0's 910 and 780 of a1's 781, each world installed whole, and ends in the same digest. The
      digests of an hour take 0.16 ms on s0 and 0.13 on a1, where they took 1.2 and 1.0. Over a round (s0's cleric,
      106 presses, out, down, home, a sale and down again) the three take 114 to 154 ms, where they took 390 to 483; the
      round is some 50 s here, so no wait is shorter by what a player could notice: neither the hour's page, the first
      frame, an act pressed at once nor the worst press moved
    Spec: test/small/each-creature.test.ts
    In: what an hour waited reads of the creatures there are
    Test: is nobody it does not move, and the torch burns down as it did
    When: M22-beta, Instruments

  @OR-13416 @P3 @requirement
  Scenario: The followed aim's leading is kept from one turn to the next where nothing it turns on has changed
    Wanted: The way an aim leads next is kept for one state of the world alone, so the aim followed is led afresh after
      every act. Of 218 leadings in 60 presses of talirawe's warrior, 126 came out as they last did from that place, and
      123 of 165 in 60 of the s0 cleric's; kept by the reads they note, 3 and 12 would have held, none of them wrong,
      for a leading notes 'everything' wherever it reads the company's readout. What it turns on besides the
      world's rows, and why nothing notes it: the log (campaign.history, by the places visited and what the company
      recalls), which no reading records; what is on offer (campaign.offered, in the givers passed and an aim's means),
      which records nothing; and the company's strength and who is about (campaign.readout, in the giver's bands, the
      sense of danger, the stranded and the carriers), recorded only as everything there is. Wanted: each of the three
      read by its parts and noted, and then the leading kept by its reads; every leading kept held to the one worked
      out afresh, over whole lives, and the leadings and the trial fights of a round counted before and after | the
      leadings counted for OR-12624, 28 December
    Status: open (28 Dec)
    When: M22-beta, Instruments

  @OR-12941 @P3 @requirement
  Scenario: Two installations with one name between them are joined without reading either again
    Wanted: Where an installation declares a name its host has, ModuleBundle writes its source over with the name set apart
      and parses it a second time. Wanted: one such clash, of two installations, with quoted prose and a braced reference
      in it, joined by the symbol table: the same binding, the same words shown, the same place in the source where it is
      faulty, and no second parse | the review of 28 December (DR-506); module-bundle.ts, ModuleShadow.text
    Status: open (28 Dec)
    When: M22-gamma, Instruments

  @OR-13450 @P3 @requirement
  Scenario: An act shut where the company stands is not asked of again until what shuts it is there
    Wanted: The golden walk's fifty-two turns with no journey take 87 ms at the median (the night of 28 December,
      against 30 aimed at). Listed by what is worked out again there though nothing it reads has changed since the
      turn before, with what each took at the median and what would keep it: an act of somebody elsewhere, asked again
      by every reader of what may be done, 1,082 schemas a turn, kept by who or where shuts it; what would further the
      aim, 5.0 ms, by the frame's rows; the lines seen where the company stands, 2.9 ms, by what they read of the
      world; who has put a question, 2.7 ms, by the module's rules; who goes about there, 2.1 ms, by the place and
      what they read; and the rules and lines of the whole world gone through for the two or three a turn told of,
      some ten times a turn, by an index of the list. Wanted of these, first: each schema asked again only once the
      one it wants, or the place it is done at, is where the company is | the still turn's profile, 29 December
    Status: closed (29 Dec, still-1229): KeptGroundings files a shut schema by what shuts it (PresenceGate.bars), and
      goes through those due alone. Schemas asked in a still turn of the walk: 1,082 and now 86. With OR-13451 and
      OR-13452 the fifty-two turns take nine tenths of what they took (0.90 line by line, 0.93 of the processor's
      time; medians 186 and 163 ms), four times beside the branch they stand on at one moment, on a busy machine: 87
      ms there would be about 80. The 60 ms hoped for of these three is not met. What is left is spread thin, no one
      thing worked out again taking more than a few ms. The heap after the start and the first page is the same (231
      MB). The sixty-one pages of the walk are the same
    Spec: test/small/still-turn.test.ts
    In: a turn in which nothing is changed but the hour
    Test: asks nothing of the acts of whoever is elsewhere, which are open again once they are come to
    When: M22-beta, Instruments

  @OR-13451 @P3 @requirement
  Scenario: What a turn told of is looked up among the world's rules and lines, never searched for
    Wanted: A world's rules, lines and acts are some thousands, and an act tells of two or three; each reader of what
      was told went through them all, some ten times a turn. Wanted: each found by its id, by the fact it teaches, by
      its place or by what an act comes to, of a list read once | the still turn's profile, 29 December
    Status: closed (29 Dec, still-1229): kyr-lang's LineIndex, read once for a list and again where it has grown, in
      place of eighteen searches; and PutQuestions.by, read of the rules once. Two indexes of a module's queries by
      name are gone into the third (QueryIndex)
    Spec: test/small/still-turn.test.ts
    In: a turn in which nothing is changed but the hour
    Test: goes through neither the rules nor the lines of a place to find those it told of
    When: M22-beta, Instruments

  @OR-13452 @P3 @requirement
  Scenario: What two readers of one page ask is worked out once
    Wanted: The attention and the glance each worked out what would further the aim; the act's telling and the page,
      each what is seen where the company stands; every act that takes its time, who goes about there. Wanted: each
      once, and again only where something it read is written | the still turn's profile, 29 December
    Status: closed (29 Dec, still-1229): AimLeads.advances is kept by the frame's rows, Nearby.seen and Goers.about by
      what they read of the world (WorldMemo)
    Spec: test/small/still-turn.test.ts
    In: a turn in which nothing is changed but the hour
    Test: reads what is seen there no more, and works out once what would further the aim
    When: M22-beta, Instruments

  @OR-13446 @P2 @defect
  Scenario: The glance of a page drawn in a fight plays no other fight out
    Wanted: As a fight begins, the glance of its first page works out what the place it is in leads to, none of which that
      page draws: whether the rooms an aim waits in can be won (HeldLead, AimAside, Guarded, DangerSense), each played
      out by the dice. Three such pages of bakoru's thief waited 2.9, 1.3 and 4.5 s on this machine (the howe's
      forecourt, the water-stair, the sluice-niche). Wanted: while a fight waits for its turn (Campaign.fighting), the
      glance works no lead of the place out | the led lives' fight pages timed, 29 December
    Status: closed (29 Dec, fightfirst-1229): a page drawn while a fight waits for its turn has the telling, the
      toasts and the instruments alone (Glance.led): no glance, no aim pulled next, no way out. Nothing that draws a fight
      read them. The spec, of two rooms and one aim, counts twelve fights played without the mend and none with it.
      Proven of the glance alone: a first page may still play fights out elsewhere, and the page after a fight works its
      place's leads out as before, so a wait the glance had spent is met there where nothing had been kept of it. What is
      left, with bakoru's pages timed old against new, is OR-13453
    Spec: test/small/fight-page-alone.test.ts
    In: a fight's page
    Test: plays out no fight of another room, and leads on from its place once it is over

    Status: open (29 Dec)
    When: M22-beta, Instruments

  @OR-13453 @P2 @defect
  Scenario: A page plays few fights out to say whether the rooms about it can be won
    Wanted: Whether a room can be won is reckoned by playing its fight out with the dice (DangerSense), and a page may
      wait for hundreds of them. Bakoru's thief led for 120 presses, before OR-13446 and with it, once each, side by
      side on a busy machine; the fight's first page, then the page after it, with the fights each played out: the
      forecourt, first 6.3 s of 204 and now 5.8 s of 192, after 0.5 s of none and now 0.6 s of 12; the water-stair,
      first 4.0 s of 138 and now 0.1 s of none, after 0.4 s of none and now 3.7 s of 114; the sluice-niche, first 12.3
      s of 330 and now 0.1 s of none, after 0.4 s of none, both; the wheel-room, first 0.4 s of 30 and now 0.1 s of
      none, after 0.6 s and 0.5 s of 84, both. Of 110 acts with no fight taken turn by turn, 12 had a page of over a
      second: into the halls at Whitewatch 6.9 s of 210; a flame changed at the water-stair 5.1 s of 156; a hand hired
      at the ford 3.4 s of 198; the wheel wound 3.3 s of 78; the lintel read 3.2 s of 108; a wait 2.7 s of 180. The
      whole life played 1,770 on the pages after its acts, 192 on fights' first pages. Who asked for those 1,770: what
      is left of a site (SiteRest) 816, the way in to a site's rooms (SiteOutsides) 288, what an aim waits behind
      (AimAside) about 280, the ways a wait leads by (WaysLed) 180, a row's own forecast 138. Wanted: a verdict is
      kept by what it turns on, the company as it would fight and that room's foes, asked only of rooms the page draws
      or leads by, and played no further than it is plain; the verdicts a page draws stay as they are | bakoru:thief
      led, 29 December
    Status: closed (29 Dec, reckon-1229): what turns on several fights (a site to go into, a way to go by, a room to
      be come to) is asked of them all at once, each played a little way before any is played further, and answered by
      the plainest (OpenQuestion); why an aim waits is worked out only where it is told (AimReason); and a condition
      that no fight asks anything of, letters read or a lock opened, is no part of who fights (Flames.idle). Four led
      lives of 260 acts, no time taken to read a page: 3,780 fights on their pages before and 2,946 now, the same in
      every row and word of all 260. Nearly all that is spared is bakoru's thief's, beside a howe near the line of her
      company's odds: 1,866 and 1,080. Kite's cleric's were 1,854 and are 1,806; the other two lives have few. Hers
      timed three times by turns with the old, on a busy machine: Whitewatch, 6.8, 4.1 and 3.4 s, now 0.3 s each; the
      flame changed, 7.3, 3.7 and 2.5 s, now 0.9, 0.6 and 0.7; the hand hired, 2.0, 1.8 and 1.3 s, now 0.3, 0.3 and
      0.4; the wheel wound, 2.9, 2.3 and 1.5 s, now 0.8, 0.5 and 1.0; the forecourt, 5.9, 5.4 and 3.5 s, now 2.8, 1.7
      and 2.3. Acts with a page of over a second: 8, 8 and 7 of 109, now 5, 4 and 4. Two verdicts move, neither on
      those pages. A site is warned of ("the first fights in there are more than you can take") where each of its
      first three bands is beyond the company by two dozen of its fights, those that leave it open taken by the side
      of the line they lie on, no longer by the last of 192: of 103 ways in that were warned of, at forty starts, five
      no longer are, and four more now are (still-1229; taken as not beyond the company wherever two dozen left it
      open, as reckon-1229 first had it, twenty lost their warning). Each room is still barred by its own. And a fight
      is told the same with such a condition as without: one who had read old letters had been told that, now
      lettered, a fight was no match for them. What still waits is OR-13455
    Spec: test/small/least-weighed.test.ts
    In: a question of several fights
    Test: is answered by the plainest of them, wherever it stands
    When: M22-beta, Instruments

  @OR-13454 @P2 @defect
  Scenario: The bands about the place a page leads to are weighed while the page is read
    Wanted: While a player reads, the host plays ahead what the next page may ask, for the company as the page's
      leading act would leave it: the bands about where it stands, and those pages have lately asked of. The first
      thing a page at the end of a road asks is whether to lead in among whoever is a step on, and those may be
      neither: Moss Mound, come to by bakoru's thief after four seconds of reading, played 198 fights and took 1.7 s.
      Wanted: the bands a step on from the place led to are weighed ahead too | OR-13453's lives, read at leisure, 29
      December
    Status: closed (29 Dec, reckon-1229): ReckonedAhead.about. With four seconds to read each page, the four lives of
      OR-13453 play 690 fights on their pages, where they had 1,162 on main and 882 with OR-13453 alone; Moss Mound's
      are 6. No more are played ahead for it, 28,741 for 29,243, for most were to be played on some page; and no page
      changed
    Spec: test/small/standing-led.test.ts
    In: the bands about a company, once the time of an act has left it otherwise
    Test: are weighed before the place the page leads to is come to, where they are about that place alone
    When: M22-beta, Instruments

  @OR-13455 @P2 @defect
  Scenario: A page that asks of a fight near a line of its odds is drawn without a wait
    Wanted: Where a fight's odds lie near the line a verdict turns on, up to 192 of it are played to tell. After
      OR-13453, for a player who reads no page: kite's cleric waits on 192 at the pillared hall, 180 in the bailey,
      162 in the gate-passage and 150 in the toll-hall, 0.7 to 2 s each on a busy machine; bakoru's thief on 198 at
      Moss Mound and 114 at the water-stair, 1.5 to 2.9 s. Two pages play more than they did: the marks read at the
      water-stair 84 for 60, and Moss Mound 198 for 180. Who asks now, over the four lives: the way out past a band
      (WayPast) 858, a row's own forecast 528, the rest of a site (SiteRest) 630, a way further in (WaysLed) 192. For
      one who reads four seconds, those left are a fight's: the page after it, of a company that came out otherwise
      than was foreseen (138, 84 and 66), and the water-stair's 114. Not yet weighed: how many verdicts move if one
      near the line is settled by 96; what a fight costs, 5 to 27 ms, by who is in it; and leaving the ground out of a
      fight's key where nobody in it reads it. Wanted: no page of a led life plays more than 60, and the verdicts that
      move are listed | OR-13453, 29 December
    Status: closed (29 Dec, nearline-1229): what a page weighs is fewer; where each stops is kept. WayPast weighs a
      band on the way out only where another way goes round it, and whoever is on the way out only of a company the
      page could lead out by them: over the four lives and 392 pages the acts wait on 3,432 fights, where they had
      3,804, and every page is the same. A looser stop was measured over the forty starts and the led lives (3,918
      fights led, 17,316 of the forty), a verdict that names death or the company's end left exact. Settled by 96, it
      saves 192 and 204, and three verdicts move (1 led, 2 of the forty); a no said sooner alone (z 1.28), 306 and
      540, and none moves; a yes so too, 408 and 876, and two move. Yet what a page asks of a fight then
      parts from what the same page says of it (test/small/forecast-asks: 2.3 in a thousand where one is held), so the
      stop is as it was. What is still played near a line is OR-13498
    Spec: test/small/least-weighed.test.ts
    In: a question of several fights
    Test: that no way goes round is not asked, and is once another way is open
    Test: that the way out goes by is not asked of a company led the other way
    When: M22-beta, Instruments

  @OR-13498 @P3 @defect
  Scenario: The words told of a fight near a line of its odds cost a page no wait
    Wanted: A row that tells how a fight would go plays up to 192 of it where its odds lie near a line of its words, 5
      to 28 ms each by who is in it: kite's cleric waits on 192 at the pillared hall. To stop sooner saves a tenth and
      parts what the page asks from what it says (OR-13455). To weigh: a fight itself made cheaper, the ground left
      out of a fight's key where nobody in it reads it, and the words told in two readings, the odds first and the
      line once it is known. Wanted: no page of a led life waits on more than 60 | OR-13455, 29 December
    Status: open (29 Dec)
    When: M22-beta, Instruments

  @OR-13486 @P1 @defect
  Scenario: Each of a new life's first ways settles in under 300 ms
    Wanted: test/input-answered-browser holds each of the first three ways of a new life under 300 ms, and is red on CI
      now and then: at caff0e6444 (On demand 52550055178) twelve lives on six runners took 356, 325 and 303 ms on the
      mean, steadied, the worst 460, and one life of the twelve was under it | the coordinator, 29 December
    Status: closed (29 Dec, firstway4-1229): read twice in a row with the scenarios below, twelve lives each
      (52579907708, 52581185487): 256, 242 and 244 ms, then 240, 229 and 229, the worst way 291 and 290, none over. The
      readings between: 314, 279 and 302 with the first three below (52550024541); 266, 256 and 247 with the first
      five and the texts apart (OR-13481; 52558596167), eleven of twelve; 253, 239 and 235 with the next
      (52565512727, 52567449672), twenty-three of twenty-four; and eleven of twelve again (52573090760), the one 307.
      Of a way at 390, by its parts at their medians: 155 to 181 ms the engine's, 21 to 36 the page's drawing, 4 to 7
      from drawn to idle, and 26 to 51 before the press reaches the page, where the harness finds the row and waits for
      it to hold still: that last had been taken for the page's. The two last scenarios style a third to a half less to
      draw a way, and move the clock by less than two readings of the same build differ
    Spec: test/input-answered-browser.test.ts
    In: every input answered at once
    Test: at 1280x800: an act, a talk and its reply at once, and a journey at one press, once
    Test: at 390x844: an act, a talk and its reply at once, and a journey at one press, once
    When: M22-beta, Instruments

  Scenario: A place of many rows is not laid the same way twice as its pages are made two
    Spec: test/small/place-rows-gathered.test.ts
    In: a place that nothing makes two pages
    Test: is not laid the same way twice, and the mark of each of its rows is read once for all the ways
    Sources: OR-13486; firstway-1229, 29 Dec

  Scenario: The ways known from a place not yet walked to are searched ahead of the step there
    Spec: test/small/page-ahead.test.ts
    In: the page of a way on, read ahead of the step that comes to it
    Test: has the ways known there already, and searched: the step searches none again
    Sources: OR-13486; firstway-1229, 29 Dec

  Scenario: The map's chart is planned a few places at a time, a press heard between them
    Spec: test/small/chart-laid.test.ts
    In: the map's chart, sent apart from its frame
    Test: is planned a few places at a time, a press heard between them, and once each
    Test: is kept while nothing it read is written, and nothing is then planned for it
    Sources: OR-13486; firstway-1229, 29 Dec

  Scenario: The way on that a page leads with is read ahead as soon as its frame has gone
    Spec: test/small/page-ahead.test.ts
    In: the page of a way on, read ahead of the step that comes to it
    Test: is read at once where the page leads with the way
    Sources: OR-13486; firstway2-1229, 29 Dec

  Scenario: What is on offer in a place ahead is asked a few schemas at a time, a press heard between them
    Spec: test/small/page-ahead.test.ts
    In: the page of a way on, read ahead of the step that comes to it
    Test: is asked what is on offer there a few schemas at a time, and none of them again for the whole
    Sources: OR-13486; firstway2-1229, 29 Dec

  Scenario: The first step of a life is tried while the player reads, and taken back whole
    Spec: test/small/step-tried.test.ts
    In: a step tried while the player reads
    Test: leaves the game as it was
    Test: is the way the page leads with, and tried once
    Test: fights no one, though a fight falls in it
    Sources: OR-13486; firstway3-1229, 29 Dec

  Scenario: The row just taken lets go of the focus before the page it led to is drawn
    Spec: test/small/walked-then-scene.test.ts
    In: a journey set out on
    Test: has the row it was taken by let go of the focus before the page it came to is set
    Sources: OR-13486; firstway4-1229, 29 Dec

  Scenario: What a command wrote is told from the entries that differ, the world's lists not gone through
    Spec: packages/kyr-lang/test/fact-lineage.test.ts
    In: a world read off its lists' lines
    Test: tells the changes that make one world another, in the order the whole lists give them
    Test: tells them of one thing moved without going through where every other is
    Sources: OR-13570; turn-time-1229, 29 Dec
    Note: the gain of OR-13570 to OR-13575 together is not proven. On CI, one run each side on runners of one speed and
      with other landings between, the still turn's median read 81 then 72 ms and its p95 177 then 187; but a nightly
      without them had read 73, and five rounds in turn on a busy machine showed none. By the profile they are about a
      twentieth of a still turn, under what the readings wander by. What is held is the work: this spec holds that a
      command's receipt goes through no whole list where one thing moved

  Scenario: An act tells what others were seen to do from what it added to the log
    Spec: test/small/npc-told.test.ts
    In: what others are seen to do
    Test: is told in the words of the act: the raiding party closes to attack, not "Fall on You"
    Sources: OR-13571; turn-time-1229, 29 Dec
    Note: held: the whole log is told over at no act's telling (the gain unproven: OR-13570's note)

  Scenario: What an aim promises, and who names a thing, are read once of all the acts there are
    Spec: test/small/asked-of-less.test.ts
    In: what an act and its page ask
    Test: reads what an aim promises, and who names a thing, once of all the acts there are
    Sources: OR-13572, OR-13573; turn-time-1229, 29 Dec
    Note: held: the acts are read once for each, however often asked (the gain unproven: OR-13570's note)

  Scenario: No aim is tried for a question that changes nothing
    Spec: test/small/asked-of-less.test.ts
    In: what an act and its page ask
    Test: tries no aim for a question that changes nothing, and for another only as far as the aim it gives
    Sources: OR-13574; turn-time-1229, 29 Dec
    Note: held: how many aims are tried (the gain unproven: OR-13570's note)

  Scenario: Creatures not written to since a copy was taken are not gone through to say so
    Spec: test/small/asked-of-less.test.ts
    In: what an act and its page ask
    Test: goes through no creature written to when none was since the copy was taken
    Sources: OR-13575; turn-time-1229, 29 Dec
    Note: held: no version is looked up (the gain unproven: OR-13570's note)

  @OR-13576 @P3 @requirement
  Scenario: The act a page leads with is done ahead, and kept for the press
    Wanted: While the player reads, each row that the page leads with (four at most) carried out, its page read, and all
      of it undone; and where one of them is pressed with the campaign as it was, what was done is taken up and not
      done again. Dropped at any change of the campaign; no fight, and no journey | split from OR-7850's turn, 29
      December (turn-time-1229)
    Status: open (29 Dec), put off by the lead: the still turn, 72 ms on CI against a target of 30, is under what a hand
      notices at a desk; the background's work doubles on a phone's battery; and a second path through a command is a
      lasting risk
    Evidence: on the golden walk, on a busy machine, the page after an act takes 127 ms the first time and 7 once the act
      is undone and put back; with only the log's last entry another, 78, so that the whole command must be foreseen,
      its telling too. Of 54 still turns some 33 take a row that the page already leads with, so that the median could
      come under 30 and the p95 could not: reckoned, not built. An act tried ahead and thrown away saves nothing
    How: PlaySession.mark and retract take a command back whole; what is wanting is to put it back. The quality walk
      does the same between its turns as the page would, or the gate does not see it
    When: M22-gamma, Instruments

  @OR-13586 @P1 @defect
  Scenario: A line to notice of the shared rules is the world's, once
    Wanted: What is heard from the next room was written in the shared rules, and each module that reads them brought its own copy of every line. A drawn world had 273 such lines for nine, each asked every turn. An hour's waiting at Porthalen took 125 ms, where it had taken 60 at the revision's start. Wanted: each line of the shared rules declared once in the world, as a rule of theirs is | the revision's first commit timed beside its last, 29 December
    Status: closed (29 Dec, land-1229-m91): each such line is named by the shared rules (ModuleNamespace.observation) and declared once as modules are joined (ModuleInstallations.noticed); the same waiting takes 82 ms. It never reached main
    Spec: test/calling-copies.test.ts
    In: a calling in a campaign of several modules
    Test: hears what the shared rules give to hear by one line of each, however many modules read them
    When: M22-beta, Instruments

  @OR-13587 @P3 @requirement
  Scenario: The gold's next step costs a still turn little
    Wanted: Of a wait in which nothing changes, 66 ms on this machine where the same took 42 at the revision's start, some 20 are the gold's: the aim's chain, the way held and what goes before (Glance.led, HeldLead.first, HeldWay.folded, AimLead.step). They were built in this revision and are worked out again each turn | two profiles of one act in one place, sixty times, 29 December
    How: what they read kept as the page's other readings are (WorldMemo), so that a turn that writes nothing they read asks nothing again
    Status: open (29 Dec): a part is done (quicker-1229): the view of an aim not followed is kept while the world stands, and
      takes the rows and the sight of the campaign's own (test/small/as-if-followed.test.ts); the parts of a rule are asked whom
      they name before whether they are so; and no way is laid to look for a stop where none was ever shown. A wait in s0
      is a tenth quicker by it, 52 ms to 47, against 35 at the revision's start. The larger half left is the second page
      worked out for the aim offered (HeldWay.way, some 15 ms) and the lead's own chain. Then four small wastes were taken
      out (quicker-2-1229), a tenth of the profile's samples between them, and the clock did not move: 48 ms beside 47 by the
      middle of six rounds of each. To trim more is not
      worth it. Then the country's ways and its map were kept while the company goes nowhere new
      (test/small/travels-key.test.ts), and the second page was handed what turns on no aim (quicker-3-1229): Iscoed's wait 79
      ms to 71, the others' by one or two. It is still 27 to 39% slower than at the revision's start, and what is left is the
      rest of that second page and the lead's own chain. Then a list with one fact put back in it was compared by what
      was written since, and no longer whole (shared-page-1229; FactLineage.moved): some 3 ms of a wait with an aim followed. By
      five rounds of the three versions in turn, 29 December, that wait is level with the revision's start (s0 42 ms beside 44,
      Merefast 40 beside 38), and s0's walks are (Merefast's are not, 59 beside 53); a wait before any aim is chosen is not (40 beside 33, 42 beside
      29). What is left there is the second page, 8 ms of it: to hand it more of the first page's rows would save 1.5, and
      its answer cannot be kept from turn to turn while it reads the campaign's whole readout, in some dozens of places
      (CampaignReading.reading, Campaign.readout: OR-7850). And a life taken up from the site's making (start-troubles-1229): its first
      frame had come 27% later than at the revision's start and its first act 25%, and come 20% and 14% later now, the troubles
      near the company asked for only as an aim is put by them (Troubles.near), and what each act asks of a skill carried as a
      place joins (SkillAsks). Those two are a bare process's, which reads what the site has baked, and are no player's wait:
      by the browser lane's own timings the first page and the first press are no slower than on 20 December, and the one that
      was, setting out on a life drawn ahead, is OR-13681's. Then the second page's answer was kept, by every question it
      asks (speed-1230, 30 December): some 5 ms of 45 on a still turn, for a thousand lines and 2 to 3 ms more on others. It
      was sound, and was left out (the lead): nobody would feel it. No more is spent here unless a wait is felt; what is felt
      is the first press of a new life (OR-7850)
    When: M22-gamma, Instruments

  @OR-13589 @P2 @requirement
  Scenario: The night times the same act in the same place, whatever the walk has become
    Wanted: The gate times the turns of a golden walk, and the walk changes as the world does: it said a turn was a tenth quicker over a stretch in which one act in one place grew a third to a half slower. Wanted: one act in one place of one kept world, timed beside the walk, so that a night is read against another | the close of the revision, 29 December
    Spec: test/small/same-acts.test.ts
    In: the same acts timed every night
    Test: holds the gate on a creep of a quarter, which no other band of a turn would
    Status: closed (29 Dec, quicker-3-1229): the gate times the same few acts in the same place of the nightly's town (a while
      waited with no aim, the same with one followed, a step between the green and the next place: SameActs), each over the
      fixed reckoning beside it, with a fifth of slack; and beside each reading the night is told how far it stands from the
      revision's first commit, read once by this file in that tree and never taken again. The slip was not told because the
      golden walk had changed as the world did, because its limits had been taken again when it changed, and because its
      milliseconds may grow by half before the gate stops. A start from a world made ahead is held the same way
    When: M22-beta, Instruments

  @OR-13624 @P2 @defect
  Scenario: A night's readings are printed whatever the censuses weigh
    Wanted: The experience gate kept the lives of its walks and of its censuses in one process, some eight GB, and the snapshot of the heap taken last brought the engine down before a reading was printed, so that a night timed nothing anybody could read | runs 52390427492 and 52653106393, 28 and 29 December
    Spec: test/small/gate-apart.test.ts
    In: the gate's censuses, read apart
    Test: asks one process for those wanted, and takes what it read
    Status: closed (29 Dec, gate-apart-1229): the gate reads its censuses, which count and time nothing, in a process of their own,
      whose lives go with it; the snapshot of the heap is taken with the walks alone standing, and a census that fails says so
    When: M22-beta, Instruments

  @OR-13694 @P2 @defect
  Scenario: The world gate's outings walk known ground as the page has it walked
    Wanted: Since OR-13449 known ground is one walk of the page's, and the five outings still went over it a press to a
      room, the crypt down and up on every trip: of s4's later moves 73 in a hundred were errands and walking, and 64 by
      the page's walks, its fights and its coin the same | two lives' outings taken apart by kind of move, 30 December
    Spec: test/small/outings-walk.test.ts
    In: the outings' way over ground they know
    Test: is the page's own walks, and a step only where it has none
    Status: closed (30 Dec, r6-1230): the outings go by the furthest walk the page has along their way (QuantityWay.known).
      It mends the reading and not the game: a player meets no less walking than before. The share kept, 76, is taken
      again for it at 66, the highest of the three lives read (58, 64 and 66)
    When: M22-beta, Instruments

  @OR-13588 @P3 @requirement
  Scenario: The world gate's five outings go where a life of the village goes
    Wanted: Five outings, the veteran's staging and the fights off the dungeon are read at the town's old way down (region__s1_ud), where the village's lives go first to the crypt under its church (region__s1_crypt), so that several of the gate's numbers are of a dungeon met second | the close of the revision, 29 December
    Spec: test/small/outings-walk.test.ts
    In: the outings' way over ground they know
    Test: counts the crypt under the church as below, and the church above
    Status: closed (30 Dec, r6-1230): the outings clear the crypt first (OR-12263), and what is done there is counted as
      done below (QuantityPlaces.side)
    When: M22-gamma, Instruments

  @OR-14208 @P1 @requirement
  Scenario: The next step of an aim is found by one search back from what it wants, and no shape of story needs a case of its own
    Wanted: "massively refactoring whatever is going in these logic centers that change all the time and are defect magnets" | the owner,
      31 December (asks/2026-12-31-logic-centres.md; DR-704)
    How: AimChain's search over the acts the company knows of, each with what it needs, what it makes and its price; run beside AimLeading and
      leading nobody, every difference kept by page and sorted. What it costs is an order: deadly, risky, minutes; an unseen room is an act that
      may give what is wanted; and where it finds no way, it says what stopped it. Acceptance: on the pages of ninety led lives no difference that
      is worse, and the led lives as good; AimLeading.step's cases are gone and nothing stands in their place; a turn is no slower; three
      stories never seen before are led to their ends with no change to it; and the share of all commits that touch the aim's files is
      down by a third four weeks after, where the count says some four in ten could go
    Status: open (31 Dec)
    When: M22-beta for the sorting and the two side by side; the handing over case by case after

  @OR-14209 @P2 @requirement
  Scenario: A page's parts are handed to it, and a new one is a file and a line of a list
    Wanted: "a simple integration point with whatever components are being composed there injected" | the owner, 31 December
      (asks/2026-12-31-logic-centres.md; DR-704)
    How: a part says what it reads and what it gives; Glance goes down the list, and the rows of affordances.ts come by kinds in the same way.
      Acceptance: every page of the kept traces the same to the byte; two parts that give one thing are refused as the list is made; and the
      last ten changes of each file, tried again on the new shape, touch neither
    Status: open (31 Dec)
    When: M22-gamma, Instruments, after OR-14208's first cases are handed over

  @OR-14210 @P3 @requirement
  Scenario: Whoever reads a campaign asks for the view it needs and not for the whole
    Wanted: "a simple integration point with whatever components are being composed there injected" | the owner, 31 December
      (asks/2026-12-31-logic-centres.md; DR-704)
    How: the 184 files that import campaign.ts take CampaignView or a narrower one, and the stages of an act are handed in. Acceptance: fewer
      than thirty import the class, and the layers' check holds it there
    Status: open (31 Dec)
    When: M22-gamma, Instruments, after OR-14209

  @OR-14211 @P2 @requirement
  Scenario: What a creature has that the world may ask of is a list of sources, each in a file of its own
    Wanted: "preserve whatever the fixes are, but ... make them churn a lot less by virtue of structure" | the owner, 31 December
      (asks/2026-12-31-logic-centres.md; DR-704)
    How: perks, feats, burden, calling, condition and the rest each say what of a creature they read and what relations they write;
      creature-facts.ts goes down the list, and reads again only the sources that a change touches. Acceptance: the worlds of ninety led lives
      the same to the byte; the reading no slower; the last ten changes, tried again on the new shape, leave creature-facts.ts alone
    Status: closed (1 Jan): twenty-three sources in src/campaign/creature-sources, each a file that says what it writes, what of a creature
      and of the world it reads, and when it is asked again; creature-facts.ts goes down their list, 95 lines of 438 (test/small/creature-sources
      watches each at work). Before it, forty-nine mends were counted: 14 held by a quick spec, 8 by a slower one, 27 by none. Of those, 26
      are in test/small/creatures-mended, each seen to fail with its mend taken out, and one was done already by the store and is let go. The
      old reading beside the new over 96 led lives, 13,891 readings: the same 2,234,485 changes in the same order, and no slower. Of the last
      ten commits that had touched creature-facts.ts, none would now
    When: M22-gamma, Instruments; the first of them, as the smallest proof of the shape
    Spec: test/small/creature-sources.test.ts
    In: the sources of the creatures' facts
    Test: each write, and read, no more than they say

  @OR-14212 @P2 @requirement
  Scenario: What is made ahead of the player has one owner, who alone says when it is taken up
    Wanted: "preserve whatever the fixes are, but ... make them churn a lot less by virtue of structure" | the owner, 31 December
      (asks/2026-12-31-logic-centres.md; DR-704)
    How: what is held, what has come and what is taken up are three states of one thing, changed in one place; a session, a campaign and the
      page ask it and keep nothing of their own. Acceptance: every order of arriving, pressing and leaving that the specs have met is tried in
      a fragment with no world; no press waits that did not before; and play-session.ts and campaign.ts do not name what is held
    Status: open (31 Dec)
    When: M22-gamma, Instruments, after OR-14211

  @OR-14213 @P3 @requirement
  Scenario: A census walks by what a row is for, and a likeness is chosen by an order of named reasons
    Wanted: "preserve whatever the fixes are, but ... make them churn a lot less by virtue of structure" | the owner, 31 December
      (asks/2026-12-31-logic-centres.md; DR-704)
    How: the walks of atlas-census.ts and continuity-census.ts take a row by its kind and its subject, never by its words or its place on the
      page; what the continuity census excuses is said where the consequence is declared; sittings.ts asks an order of reasons as AimOrder is
      asked. Acceptance: the censuses count what they did; a row renamed or moved on the page breaks neither; every face of the kept lives
      stays the same
    Status: open (31 Dec)
    When: M22-gamma, Instruments
