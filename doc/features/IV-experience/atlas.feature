# IV. Experience › The page.
# A capability of the feature map (doc/architecture/feature-map.json): its words, then its proof. A met
# scenario names the spec that proves it (Spec, In, Test); a wanted one says what we add and how
# (doc/architecture/registers.md). Run: bun scripts/features.ts run <this file's name>.
Feature: The Atlas: marks and their witnesses

  Scenario: draws blue on a likeness exactly where its drawer has a blue question
    Spec: test/features/interface/drawer-truth.pin.test.ts
    In: Interface › A likeness and its drawer agree
    Test: draws blue on a likeness exactly where its drawer has a blue question

  Scenario: marked green as having something for you, leads its talk with the reply that pays, marked
    Spec: test/marks-kept.test.ts
    In: a mark on the page
    Test: marked green as having something for you, leads its talk with the reply that pays, marked

  Scenario: are said broken where a talk's row is drawn plain over a reply that teaches, and where two views differ
    Spec: test/small/threads.test.ts
    In: the Atlas threads
    Test: are said broken where a talk's row is drawn plain over a reply that teaches, and where two views differ

  Scenario: put what bears a colour among a talk's few before what bears none
    Spec: test/small/threads.test.ts
    In: the Atlas threads
    Test: put what bears a colour among a talk's few before what bears none

  Scenario: break no more than the ratchet keeps, on the golden walk and the three players on s0
    Spec: test/thread-census.test.ts
    In: the Atlas threads across the walks
    Test: break no more than the ratchet keeps, on the golden walk and the three players on s0

  Scenario: tells one search for one place, with what is known of the place under it
    Spec: test/marks-kept.test.ts
    In: a mark on the page
    Test: tells one search for one place, with what is known of the place under it

  Scenario: where companion lies on the green
    Spec: test/small/promises-kept.test.ts
    In: a facet drawn is a promise the act keeps
    Test: where companion lies on the green

  Scenario: where danger lies on the green
    Spec: test/small/promises-kept.test.ts
    In: a facet drawn is a promise the act keeps
    Test: where danger lies on the green

  Scenario: where payoff lies on the green
    Spec: test/small/promises-kept.test.ts
    In: a facet drawn is a promise the act keeps
    Test: where payoff lies on the green

  Scenario: where knowledge lies on the green
    Spec: test/small/promises-kept.test.ts
    In: a facet drawn is a promise the act keeps
    Test: where knowledge lies on the green

  Scenario: is broken where an act is drawn for what it does not bring
    Spec: test/small/promises-kept.test.ts
    In: a facet drawn is a promise the act keeps
    Test: is broken where an act is drawn for what it does not bring

  Scenario: for the warrior on the drove road, its first 3 turns
    Spec: test/golden-promises.test.ts
    In: the golden route keeps its promises
    Test: for the warrior on the drove road, its first 3 turns

  Scenario: for the mage of the weir, its first 4 turns
    Spec: test/golden-promises.test.ts
    In: the golden route keeps its promises
    Test: for the mage of the weir, its first 4 turns

  Scenario: are kept, every facet drawn on a thirty-turn walk
    Spec: test/laboratory-promises.test.ts
    In: the laboratory's promises
    Test: are kept, every facet drawn on a thirty-turn walk

  @OR-4630 @P2 @requirement
  Scenario: A colour borne on a check drawn as a forecast
    Wanted: A colour borne on a check drawn as a forecast (thread-1130): a row whose colour comes of its act's success
      under a check or a die ("Pole Ianto's fuel boat down the cut · likely · one try", gold and blue) says its odds in
      its words but is drawn as certain; its witness should be grounded as uncertain (Grounds, signal) where the act
      resolves by a check, so that Threads' forecast kind reads it, and the page draws it as the condition it is
      (Indicator.condition), never as a promise kept
    Status: open (30 Nov)
    When: M22-beta, Game

  @OR-4631 @P3 @direction
  Scenario: The fight's hand held to the threads
    Wanted: The fight's hand held to the threads (thread-1130): Threads reads the place's question and the talks it
      opens; a fight's hand (SheetTree.fight) is folded by its own rows and read by no census. Bring it under the
      one fold once the fight's page settles (the fight's page was outside this branch)
    Status: open (30 Nov)
    When: M22-beta, Instruments

  @AP-18 @P1 @requirement
  Scenario: R9's false-promise corpus
    Wanted: R9's false-promise corpus: the broken promises of cold plays 2-7 (mission-22/cold) replayed as fixtures,
      each case as state, signal, act, result and contract, failing where the promise is broken again; and R10-03's
      rendered check that silver, neutral and dim are told apart (contrast measured, not the builder's renders) (split
      from AP-01, 20 November)
    Status: open (20 Nov)
    When: M22, playability

  @AT-10 @P1 @direction
  Scenario: The opportunity architecture's M23 part (AT-07 split, 19 November
    Wanted: The opportunity architecture's M23 part (AT-07 split, 19 November;
      doc/architecture/reviews/opportunity-architecture-2026-11-19.md (archived: docs-prune-2026-12-28) §5 steps 5 to
      7): the Offering tree in place of
      Doable, paging and grouping in the engine, bounded reachability behind a Known facade, `kyrie inspect --why
      indicator`
    Status: open (19 Nov)
    When: M23

  @OR-534 @P1 @requirement
  Scenario: Knowledge integrity across walks (split from OR-524, 25 Nov)
    Wanted: Knowledge integrity across walks (split from OR-524, 25 Nov): the noninterference cases are fragments;
      wanted, the same over representative and adversarial walks of a generated world (a hidden person, way or fact
      flipped in one copy, frames compared turn by turn), so that no lens, card or map reveals what the company does
      not know on the golden walk and a wanderer's. Perhaps the knowledge boundary's (OR-527) own |
      test/small/knowledge-noninterference (OR-524's closing); trust-contracts.md
    Status: open (25 Nov)
    When: M22-beta, trust

  @OR-560 @P1 @requirement
  Scenario: The knowledge boundary's remaining moves (split from OR-527, 25 Nov)
    Wanted: The knowledge boundary's remaining moves (split from OR-527, 25 Nov): the player layer still reads the
      world as it is 736 times outside the door (test/small/knowledge-door, by file and kind), the most in the chart
      and passage models, the screen's model, the aim's leads and the itinerary. Wanted, in the trust thread's order,
      each behind Knowing with its noninterference case and the census falling: ways and destinations (KnownWays,
      ChartModel and PassageModel read the world's ways; the glance's holding and inside read every connects, a hidden
      way's too, for an aim's site; whereabouts reads where someone an aim names stands now), talk, danger and fights,
      undertakings' guidance, the character and the pack; then the rest by the census | OR-527's closing;
      platform-separation.md, the trust thread, point 3
    Status: open (25 Nov)
    When: M22-beta, platform, trust

  @OR-292 @P2 @requirement
  Scenario: OR-302's remainder
    Wanted: OR-302's remainder: a place's mark on the Atlas (the map's place facets, a way's tile) held against what
      is offered on arriving there, at every turn of iscoed's two routes, as test/mark-truth-walk holds a person's
      against their drawer (no breach observed; the invariant not yet extended to places) | OR-302, 24 Nov
    Status: open (24 Nov)
    When: M22-beta, Game

  @OR-313 @P2 @requirement
  Scenario: Latent and immediate opportunities told apart
    Wanted: Latent and immediate opportunities told apart: what the company knows may be had, quieter (pastel), and
      what is reachable now, plainer, by what is known and genuinely reachable, never to excuse a mark that misleads
      (OR-302) | the owner's playtests, 23–24 Nov (doc/design/playtest-2026-11-24.md (archived: docs-prune-2026-12-28))
    Status: open (24 Nov)
    When: M22-beta, Game

  @OR-741 @P2 @requirement
  Scenario: The knowledge door as a capability boundary (the fifth review's step 6), slice by slice
    Wanted: The knowledge door as a capability boundary (the fifth review's step 6), slice by slice: the door is
      declarative (ScreenModel takes the campaign and hands it to dozens of helpers, Knowing worked out lazily during
      presentation); each slice makes a downstream API stop accepting `Campaign` and take what the company knows, ways
      and destinations first (travel's speed and hidden ways' correctness together), then talk, danger and fights,
      undertakings' guidance, the character and the pack. Each slice done when its APIs take no Campaign, its
      noninterference case passes and the door's census (test/small/knowledge-door) falls; OR-560 is the census's
      count, this the boundary | platform-separation.md, the fifth review, step 6;
      doc/architecture/defects-by-cause-2026-11-25.md (archived: docs-prune-2026-12-28) §2 (cause M), §5
    Status: open (25 Nov)
    When: M22-beta, atlas, trust

  @OR-1252 @P3 @requirement
  Scenario: Place-marks on the places lens's tiles and in the terminal (a coloured dash before a place's…
    Wanted: Place-marks on the places lens's tiles and in the terminal (a coloured dash before a place's name, every
      client alike) | the Game builder, 26 November (split from OR-1248)
    Status: open (26 Nov)
    How: a requirement
    When: M22-beta, Game

  @OR-2037 @P3 @direction
  Scenario: The one declared perception reach has no percept in the world
    Wanted: The one declared perception reach has no percept in the world: a possible companion one place off, for
      anyone (Perception.reach, the owner's 11 and 17 November), drawn on the way's row ("someone who might go with
      you") and faint along it, though nothing the company sees or hears through a door says so; classed uncertain
      ("perhaps"), and justified only where the company knows of them (Thea, by the inn's word known from the start) |
      the Atlas epistemology census, 28 November
    Status: open (28 Nov)
    How: a direction for the owner: keep the reach as a declared sense (said as perhaps), or ground it in a percept
      (voices through a door, a pack by the hearth, the keeper's word), or keep it for a Gregarious company alone
    When: M22-beta, Game

  @OR-2038 @P3 @requirement
  Scenario: The near-diamond explanation drawn on the page
    Wanted: The near-diamond explanation drawn on the page: what each colour of the diamond signifies here and how the
      character knows it, from Rail.why alone (the engine's grounds of the folded lenses' rows), compact, beside the
      diamond whatever it comes to hold (the owner, 28 November: the diamond absorbs the whole rail, and a life starts
      with nothing) | the Atlas epistemology census, 28 November
    Status: open (28 Nov)
    How: the engine's data is built (Rail.why, test/small/atlas-grounds); not drawn: the stock life's diamond holds
      nothing through act I, so the census's sequence never shows it, and its contact sheets at 1280 and 390 want a
      full worktree. Acceptance: drawn on a long press or hover of a lit diamond, its words Rail.why's, with contact
      sheets
    When: M22-beta, Game

  @OR-2039 @P3 @requirement
  Scenario: A question's specificity is read by a heuristic
    Wanted: A question's specificity is read by a heuristic: GroundWords stems a question's words (less a fixed list
      of the words any question is framed in) against everything the company has met, in the census and strict modes
      only; a production glance does not ask it | the Atlas epistemology census, 28 November
    Status: open (28 Nov)
    How: acceptance: specificity read structurally (what a question names shared with the facts its answer teaches,
      the names the company knows those by), cheap enough for every glance, and the stoplist gone
    When: M22-beta, Instruments

  @OR-3988 @P3 @direction
  Scenario: An opportunity profile for scenarios
    Wanted: A theory of opportunity density: a lightweight, source-grounded opportunity profile for scenarios and their
      major dramatic segments (what invites involvement, the meaningful alternatives, the risks and costs, what can be
      discovered), since counting places, actions, people or encounters is no evidence of a compelling adventure
    Status: open (29 Nov)
    Sources: the owner, 19 Nov (doc/design/directions-2026-11-19.md (archived: docs-prune-2026-12-28)), §2 (kept whole;
      filed by the asks audit of 29 Nov)
    When: a direction kept whole

  @OR-6125 @P2 @requirement
  Scenario: Every Atlas colour offered often enough in a life's first days to be taken
    Wanted: The world gate's colour exposure (OR-6122) finds violet offered six times in four census walks (about 260
      presses) and taken twice, red 46 / 5 and green 54 / 8 against blue's 545 offers; thorn's gold-follower takes only
      two colours. A floor on each colour's offers in a walk where it is clearly too low (violet first), held once the
      world gives it | the meter-1201 builder, 1 December (scripts/quantity/days.ts)
    Status: open (1 Dec)
    When: M22-beta, World

  @OR-7746 @P3 @direction
  Scenario: The adversarial dreamer: the opposite of what the player seeks
    Wanted: Read the player's behaviour by Atlas colour as the run unfolds (drawn to, avoided), then offer the opposite,
      with spaced repetition of the familiar | the owner, 2 December
    Status: open (7 Dec, register-1207)
    How: after OR-7730's census
    When: M23, Game

  @OR-7962 @P2 @requirement
  Scenario: The Atlas census reads the oubliette's first act
    Wanted: The Atlas census (scripts/atlas-census.ts) walks the oubliette, the condemned's first act (OR-10895), and
      holds each coloured claim there grounded, as it does the town's; until then its town walk begins without it |
      the lead, 7 December (pulp-1211)
    Status: open (7 Dec)
    When: M22-beta, Instruments

  Scenario: draws the indicator the same at rest, under the hand, at the keys and pressed, in every stylesheet
    Spec: test/small/row-states.test.ts
    In: the one row's states
    Test: draws the indicator the same at rest, under the hand, at the keys and pressed, in every stylesheet

  @OR-8651 @P2 @direction
  Scenario: The Atlas's colours as challenges to a heroic attribute
    Wanted: A light reinterpretation, not a formula (the owner, 15 December): green the colour of gain, worth having,
      and each other colour "a challenge to the relevant heroic attribute". Red is a fight, strength's. Blue is
      knowledge won by work: a contested roll, an inference, a source read against another (being told is green).
      Violet is a wonder or an equation that tests understanding. Coral is narrowed to a genuine charisma challenge
      (recruiting only where it is hard). Dexterity and constitution are the negative space: few dexterity challenges
      and little modelling of heights, gaps or high ground; endurance tasks paid in fatigue, made easier by
      constitution, a colour of their own only if extraordinary ones earn it. Each colour later its own lifestyle and
      day-flow | the owner, 15 December (asks/2026-12-15-atlas-attributes.md (archived: docs-decisions-2026-12-28))
    Status: open (15 Dec)
    Note: 23 December, the owner (asks/2026-12-17-design-threads.md): "Extend OR-8651's design direction thoughtfully.
      Distinguish the Atlas's indication of stakes and opportunities from the attribute or skill genuinely tested by an
      action. Experiment with related palettes before changing established operational meanings"; the attributes' own
      presentation is OR-9686, the repertoire of challenges that makes them felt OR-9687; M22-gamma
    When: after M22-beta

  @OR-8752 @P1 @requirement
  Scenario: The gold followed end to end holds one of four at every turn, the same in every client
    Wanted: OR-8094's acceptance as a walk: the owner's kind of route followed through every frontier, asserting at
      every turn exactly one of a witnessed gold step, a grave but led step, a stated frontier, or an aim completed
      and its aftermath; no two places pointing back at one another without the world changing; and the same Stand
      giving the same gold in the page's engine, the terminal and the runner. The deep loop's hanging cause
      (gold-to-help, OR-8741's record) found on its own first | asks/2026-12-19-architecture-reframe.md (archived: docs-decisions-2026-12-28) ("Close gold
      continuity as a world-derived contract")
    Status: open (19 Dec; first part the same day, page-1219: the contract read at every turn by GoldRounds.breach,
      with an aim followed exactly one of a witnessed gold step (its row drawn, the one gold), a grave but led step (its
      row drawn, no gold) or a stated frontier; with none followed, none, but a held aim's light in the dark
      (AimKindle) and the care of one of the company down (AimContinuity.unaimed), each found by the reader on a walk
      and ruled deliberate; test/gold-rounds' sixteen lives and owner10 hold it, test/small/gold-contract shows the
      reader sees each breach. Over five page-lead walks (399 glances) none broke it. Left: the owner's route through
      every frontier kind, and the same Stand giving the same gold in the page, the terminal and the runner)
    When: M22-beta, Game

  Scenario: coin spent keeps no gain
    Spec: test/small/atlas-keeps.test.ts
    In: what keeps a mark's promise
    Test: coin spent keeps no gain

  Scenario: a wonder is kept by its own thing's answer, never by another thing's change
    Spec: test/small/atlas-keeps.test.ts
    In: what keeps a mark's promise
    Test: a wonder is kept by its own thing's answer, never by another thing's change

  @OR-10740 @P1 @requirement
  Scenario: Each kind of mark is declared once, with what keeps it
    Spec: test/small/atlas-keeps.test.ts
    In: what keeps a mark's promise
    Test: is declared in kinds the engine knows, for every aspect but the aim's own gold
    Wanted: The setting's Atlas (data/rules/atlas.mercy) says of each kind which consequences keep it, in the engine's
      own typed consequences (ActConsequence), and every judge of a kept promise reads that: the regular expressions
      of src/cli/runner-fidelity.ts go. Coin spent keeps no gain; a wonder is kept by its own thing's answer, not by
      any thing's change; a new kind needs a declaration and no TypeScript table | the owner, 28 December
      (asks/2026-12-23-atlas-ontology.md), DR-369
    Status: closed (28 Dec, atlas-1228): test/small/atlas-keeps. data/rules/atlas.mercy declares what keeps each
      aspect (Keeps), in the kinds src/campaign/act-answers.ts names: the engine's typed consequences, and what the
      thing acted on answers with, read by relation from the act's own change. RunnerFidelity reads that and holds no
      expression of its own
    When: M22-beta, Game

  Scenario: is as many legs off as the way been along leads on, and kept by coming nearer
    Spec: test/small/atlas-reach.test.ts
    In: where a mark is kept
    Test: is as many legs off as the way been along leads on, and kept by coming nearer

  Scenario: is the nearest of its leaves, and a leaf of another row is inside this one
    Spec: test/small/atlas-reach.test.ts
    In: where a mark is kept
    Test: is the nearest of its leaves, and a leaf of another row is inside this one

  @OR-10741 @P2 @requirement
  Scenario: A mark says how far off its promise is, and is checked as that on every surface
    Spec: test/small/atlas-reach.test.ts
    In: where a mark is kept
    Test: is now for the act that does it, inside for the row that opens onto it, toward for a way
    Wanted: A witness names its reach: now, inside, or toward and how many legs. One census reads every surface that
      draws a mark (rows, openers, lenses, the closed diamond, places, ways) and reports by reach how many are
      witnessed and how many are kept as that reach promises: an opener by a row in it, a way by what it leads to. No
      other type is added beside Claim, Witness, Leaf and Attested; one may go | the owner, 28 December
      (asks/2026-12-23-atlas-ontology.md), DR-369
    Status: closed (28 Dec, atlas-1228): test/small/atlas-reach. A witness names the reach of each aspect it bears
      (Attest: now, inside, toward) and, toward, how many legs off, in place of direct and directional; Fold.reach
      reads a row's of its leaves. RunnerFidelity judges by it (toward, by coming nearer), and scripts/atlas-
      honesty.ts reads every surface that draws a mark (scripts/atlas-surfaces.ts) and reports by surface, aspect and
      reach
    When: M22-beta, Game

  Scenario: is on the way not taken alone, and an act led for itself bears nothing where it stands as it stood
    Spec: test/small/atlas-exploration.test.ts
    In: exploration
    Test: is on the way not taken alone, and an act led for itself bears nothing where it stands as it stood

  @OR-10742 @P2 @requirement
  Scenario: Exploration means a way toward somewhere not yet been
    Spec: test/small/atlas-exploration.test.ts
    In: exploration
    Test: is a way toward somewhere not yet been, or on from one been to the unseen, whatever it is led for
    Wanted: A row bears it only where following it brings the company somewhere it has not been, or nearer to it. What
      is led for a look, a sign, a hold on another aim or the way back out is led as before and bears nothing. Closes
      OR-8305 with it | the owner, 28 December (asks/2026-12-23-atlas-ontology.md), DR-369
    Status: closed (28 Dec, atlas-1228): Aspects.of draws it only for an act that goes somewhere not yet been, or on
      from one been to the unseen (leads). Why a row is led still orders it (Promoted.weighs, Aspects.weighs): over
      194 turns of golden, cold-5 and cold-8 every page, lens, offer and map listed the same rows in the same order
      before and after. Closes OR-8305
    When: M22-beta, Game

  @OR-10743 @P2 @direction
  Scenario: Why a row is led does not decide what it promises
    Wanted: Aspects.by reads a kind from the reason a row was promoted. The kind comes instead of what the act would
      do, as teaching already does (Choice.teaches), gain and company next; the reasons go on ranking and no more |
      the owner, 28 December (asks/2026-12-23-atlas-ontology.md), DR-369
    Status: open (28 Dec)
    How: the seam is cut (atlas-1228): Aspects.weighs already orders a row without saying anything of it, so a reason
      leaves Aspects.by once the act says the same. Gain is to be read from the act's typed effects as Keeps reads
      them after a press (what it gives, a payment owed), company from Willing and Joins; the aim's reasons go to
      gold's own contract. What is left in by is danger's, which its marks already say.
    When: M22-beta, Game

  @OR-10744 @P2 @requirement
  Scenario: A ground that cannot refuse is counted as the Atlas's courtesy
    Spec: test/small/atlas-grounds.test.ts
    In: a coloured claim's grounds
    Test: names a ground that refuses nothing the Atlas's courtesy, and one the company holds never
    Wanted: Four grounds never refuse (anything uncanny; whoever may pay, tell or come along). Each is named a
      courtesy, told apart in the census from what the company knows, and its count read | the owner, 28 December
      (asks/2026-12-23-atlas-ontology.md), DR-369
    Status: closed (28 Dec, atlas-1228): GroundRules.courtesy makes the four (Ground.courtesy), and the honesty census
      (scripts/atlas-honesty.ts) tells every surface's marks by what the company knows or by courtesy alone: of the
      marks drawn over the first turns of golden and cold-3, 96 of 125 of company, 65 of 138 of knowledge and all
      three of wonder. A risk run that did not strike on the one roll replayed is read as a chance, not a promise
      broken
    When: M22-beta, Game

  @OR-9217 @P2 @direction
  Scenario: The rail's instruments are tinted by what they hold, the map and the compass by their ways
    Wanted: The rail's two kinds held consistently: instruments tinted by what they hold (the diamond by every lens's pips; the map and the compass by the pips of every way they hold), and lenses, each a pip where it holds an indicated act; the misfits (the book's backstage and character pages, and Yourself) out of the rail into the hamburger's aside (OR-8668, amended: the word 'Game' gone, the aside unfolding useful stats and a synopsis of the party's roster) | the owner, 21 December (asks/2026-12-16-rail-kinds.md)
    Status: open (21 Dec): direction. The book out of the rail and into the party's aside, opened by the aim there, 28 December (DR-382, DR-389); Yourself is a lens and one of the rail's; left: the map and the compass tinted by the ways they hold
    When: M22-beta, Game

  @OR-9219 @P2 @direction
  Scenario: The four favour acts that are marked, four intentions in four colours where they can
    Wanted: Indicated acts promoted ahead of unindicated ones, reconciled with the four's other heuristics (four different colours, four different intentions: doc/design/menu-items.md) | the owner, 21 December (asks/2026-12-16-rail-kinds.md)
    Status: open (21 Dec): direction
    When: M22-beta, Game

  @OR-13491 @P1 @defect
  Scenario: What is led out of a talk is drawn at the place by all its row bears
    Wanted: The brothers' letter, led on the first page out of the talk with whoever it is for, is green there and green
      and blue in every other view of it: the place read it by the glance alone, and lost that it teaches the way |
      test/thread-census-wide, s0's order life at turn 0, the suite of 29 Dec (52526908493)
    Spec: test/small/threads.test.ts
    In: the Atlas threads
    Test: draw what is led out of a talk by all its row bears, where the menu itself holds no such row
    Status: closed (29 Dec, letter-blue-1): what the glance leads with is folded by its own row, the scene's where the
      menu holds none (MenuTree.marks), as every other view folds it
    When: M22-beta, Game
