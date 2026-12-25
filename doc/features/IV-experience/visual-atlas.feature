# IV. Experience › Pictures.
# A capability of the feature map (doc/architecture/feature-map.json): its words, then its proof. A met
# scenario names the spec that proves it (Spec, In, Test); a wanted one says what we add and how
# (doc/architecture/registers.md). Run: bun scripts/features.ts run <this file's name>.
Feature: Paintings by terrain, subject, season, weather and light

  Scenario: A painting kept to its season and light
    Spec: test/small/paintings-season.test.ts
    In: a painting's light, season and weather
    Test: keep the temple in summer sun from the shrine under snow, and not a snowbound town or a lamplit shrine

  @OR-442 @P2 @requirement
  Scenario: Asset metadata and placement interfaces (the direction's §6 and §11, beta case 6)
    Wanted: Asset metadata and placement interfaces (the direction's §6 and §11, beta case 6): a painting's terrain,
      subject (overview, shelter, hamlet/town, city/metropolis, wilderness/pastoral, wonder), canonical place or
      archetype, season, weather and light as data, and a place's painting chosen from them by the one projection, so
      that gamma's visual atlas (OR-454) is filled without rewriting presentation or world assembly; the existing
      paintings given these where seen.json already says them | the owner's direction, 24 Nov
      (doc/design/direction-2026-11-24-civilization.md)
    Status: open (24 Nov) · 24 Nov (the lead), a first step
    How: the owner's scene paintings kept in folders of terrain (assets/bg/terrain/<t>/), each painting's id kept for
      good by data/paintings/sources.json (its file and digest: moved or renamed, followed by its bytes) and its
      terrain read from its folder (scripts/bg-import.ts; test/small/bg-sources); the subject, place or archetype,
      season, weather and light still to be data
    When: M22-beta, World (sprint 3)

  @OR-454 @P3 @direction @deferred
  Scenario: The visual atlas (gamma G5)
    Wanted: The visual atlas (gamma G5): assets indexed terrain → subject → place or archetype → season → weather →
      light, filled selectively by usefulness; a canonical place's variants one place, its geography and buildings
      kept; a coverage report naming holes; agents organizing, the owner curating (builds on OR-442) | the owner's
      direction, 24 Nov (doc/design/direction-2026-11-24-civilization.md)
    Status: deferred (24 Nov)
    How: M22-gamma (doc/architecture/mission-22/gamma/COMMISSION.md); beta prepares only its proving cases
    Note: 23 December, the owner (asks/2026-12-17-design-threads.md), the visual corpus: every retained active painting
      with at least one meaningful consuming context (portrait, environment, canonical place, wonder, encyclopedia,
      tarot, book, vision, memory); the visual atlas and portrait censuses extended both ways, reporting unillustrated
      fiction and unconsumed artwork; distinctive paintings as creative seeds, generation able to begin from an asset's
      requirements, not only to choose one after a place is made; relationships between existing assets and fiction
      found before commissioning generic material. The paintings' column of the integration census (OR-9690)
    When: M22-gamma, World

  @OR-7203 @P1 @requirement
  Scenario: Each page has one coherent material: parchment where it surfaces the encyclopedia, near-black over
    painting in combat
    Wanted: Each page has one coherent material: parchment where it surfaces the encyclopedia, near-black over
      painting in combat: a page that prominently surfaces encyclopedia entries is parchment throughout; never a
      parchment slab on dark glass; combat is the painted environment with near-black surfaces, legible figures,
      strong contrast, the Spectrum's combat the reference | the owner, 2 December
      (doc/design/direction-2026-12-02-grammar.md (archived: docs-prune-2026-12-28))
    Status: open (2 Dec)
    How: the material an engine hint for the whole page (AGENTS: themes are set globally); a material check spec at
      1280 and 390
    When: the grammar of the interface, filed 2 Dec

  @OR-7721
  Scenario: Only the books may draw parchment. Options, creation and the callings' wheel stay on dark glass (OR-7721, OR-8148, revised by OR-8507)
    Spec: test/small/no-parchment.test.ts
    In: no page draws the parchment
    Test: sets no light colour scheme, and none of the parchment's paper or inks

  Scenario: Outside the books, no reading surface is lighter than the glass (OR-7721, OR-8148)
    Spec: test/small/no-parchment.test.ts
    In: no page draws the parchment
    Test: lays every page read on the dark: no ground on it lighter than the glass

  Scenario: The folio is drawn in the dark colour scheme (OR-8148)
    Spec: test/small/no-parchment.test.ts
    In: no page draws the parchment
    Test: draws the folio in the dark colour scheme

  @OR-7941 @P2 @requirement
  Scenario: The sky's stars as spheres, its interaction smooth
    Wanted: The constellations impressive, the stars convincing spheres not flat circles, the interaction quick and
      smooth (not stilted, jarring or slurring), the background continuing the embers' movement | the owner, 6
      December
    Status: open (7 Dec)
    When: M22-beta, Game

  @OR-8444 @P1 @requirement
  Scenario: Secondary text bright enough on every page, at every size
    Wanted: An external review (13 December): secondary text too dark against the black, unreadable on a bright monitor or a handheld. Measured on today's sheets: one line below AA at 1920x1440 (a fight's blow, 4.38:1), one at 390 (the hand's talk). Acceptance: no line below AA on the full contact sheet at 390, 820, 1280 and 1920; the contrast ratchet at zero | the owner, 13 December, afternoon (asks/2026-12-13-contact-sheets-review-journey.md (archived: docs-decisions-2026-12-28))
    Status: open (13 Dec)
    When: M22-beta, Game

  @OR-8445 @P2 @requirement
  Scenario: The external review's notes that hold, built; those the rulings refuse, answered
    Wanted: The external review's notes read against today's pages and the standing rulings (the triage in the ask): centered body text left-aligned; justified text flush left; a portrait's lower edge faded into its ground; the name field's affordance; the story page's scroll thumb. Refused, with why: words in a hue (banes red, boons green), a bright filled call to action, parchment, a card round each calling's icon | the owner, 13 December, afternoon (asks/2026-12-13-contact-sheets-review-journey.md (archived: docs-decisions-2026-12-28))
    Status: open (13 Dec)
    When: M22-beta, Game

  @OR-8446 @P1 @requirement
  Scenario: The frame grows with a large desk
    Wanted: At 1920x1440 the fight's field, its telling and its rows keep their 1280 sizes in a sea of painting (the external review: "the combat UI is tucked into a tiny box"). The frame's type, its columns and the fight's cards scale with a large desk, as the frame's grid does at its other sizes. Acceptance: the 1920x1440 sheets of the fight, a resting scene and a talk looked at: the field and the rows a proportion of the window, not a fixed size | the owner, 13 December, afternoon (asks/2026-12-13-contact-sheets-review-journey.md (archived: docs-decisions-2026-12-28))
    Status: open (13 Dec): asked again by the external design review of 24 December for creation too (asks/2026-12-17-design-review.md): at
      1920x1440 creation's question hugs the left and its rows the right, some 500 px of black between them
    When: M22-beta, Game

  @OR-8535 @P2 @direction
  Scenario: The diamond, closed, lets the Atlas be ignored
    Wanted: The diamond open or closed decides whether the Atlas indicators show at all: closed, no gold and no colour on any row, so the player may wander without being led, which is hard otherwise and may be part of the wandering feeling | the owner, 13 December, night (asks/2026-12-13-rail-and-sheet.md (archived: docs-decisions-2026-12-28))
    Status: open (13 Dec)
    How: a HUD state the engine keeps (the session's), every client drawing the rows' indicators by it
    When: M22-beta, Game

  @OR-8536 @P2 @direction
  Scenario: The compass leads, quietly, where it is asked to
    Wanted: The non-lens tools draw what they find in dim grey when selected: the compass the routes. A point of interest may be set for it to lead to; by default it points out of the current structure, never solving a maze for the player | the owner, 13 December, night (asks/2026-12-13-rail-and-sheet.md (archived: docs-decisions-2026-12-28))
    Status: open (13 Dec)
    How: the compass's leading a projection the engine owns (Bearings), its target the session's; a maze's own ways not given away
    When: M22-beta, Game

  @OR-8537 @P1 @defect
  Scenario: The key lens says what it marks
    Wanted: What the key lens indicates is unclear; at the least a hover names the kind of thing it marks ("places", "people"). Acceptance: every lens names its kind on hover, on every client | the owner, 13 December, night (asks/2026-12-13-rail-and-sheet.md (archived: docs-decisions-2026-12-28))
    Spec: test/small/rail-marks.test.ts
    In: the rail as one list
    Test: names the kind of thing each mark marks, for a hover, a key and a reader of the turn
    Status: closed (28 Dec, defects-1228): each mark of the rail carries the kind of thing it marks from the engine
      (RailMark.covers: people here, things here, time and rest, a closer look, your own acts, places); the painted
      page says it on a hover, the terminal beside its key, the runner in its list, and the Spectrum, whose one mark
      is the diamond, says there what the folded lenses hold · before: open (13 Dec)
    How: a lens's kind as an engine hint beside its marks (one derivation per lens)
    When: M22-beta, Game

  @OR-8538 @P2 @requirement
  Scenario: The rail is unobtrusive and still easy to press
    Wanted: The rail hidden until the player presses something that is not a menu row, then shown; still easily pressed when shown; seen at 1280 and 390 | the owner, 13 December, night (asks/2026-12-13-rail-and-sheet.md (archived: docs-decisions-2026-12-28))
    Status: open (13 Dec)
    How: the rail's showing a HUD state; contact sheets at 1280 and 390
    When: M22-beta, Game

  @OR-8539 @P1 @defect
  Scenario: A lens chosen stays chosen across screens and acts
    Wanted: Lens selections are lost when the screen changes or an act is done; they are part of the HUD, not the scene. Acceptance: a lens chosen stays chosen across acts, screens and a page drawn again, until the player puts it away | the owner, 13 December, night (asks/2026-12-13-rail-and-sheet.md (archived: docs-decisions-2026-12-28))
    Spec: test/small/lens-held.test.ts
    In: a lens chosen
    Test: stays chosen across an act, a walk and a game taken up again, till it is put away
    Status: closed (28 Dec, defects-1228): the lens turned on is the session's (PlaySession.lens), told by the
      client and said in every frame's question, kept with the game: across acts, across screens and a page drawn
      again (a reload takes up the game kept) it is drawn over every place at rest that holds something for it, the
      scene as at rest where it holds nothing, until the player puts it away or turns to their own page (one lens at
      a time, OR-9216); the terminal keeps it so too. The runner's lens stays a question asked once, and the
      Spectrum has no lens to keep · before: open (13 Dec)
    How: the chosen lens held by the session (as attention is: SessionAttention), never by the page alone
    When: M22-beta, Game

  @OR-11375 @P2 @requirement
  Scenario: Every colour of the page is seen on one sheet, and in other hands
    Spec: test/small/lookbook-colours.test.ts
    In: the sheet of colours
    Test: is a page of the lookbook, each hand on the game's own rows
    Wanted: "a clear lookbook if only for the atlas/foundations/indicator colors … (what do they look like as pastels?
      neons? We could even assign them rough ranking and do metallics like silver and gold)", with the other colours of the
      page beside them, each shown where it is used | the owner's play, 25 December (asks/2026-12-25-friday-playtest.md;
      DR-422)
    Status: closed (25 Dec, toast-1225): the lookbook's sheet of colours (lookbook/colours.html, ColoursPage,
      LookbookColours, Hands): the Atlas's five as they are and in five other hands (quieter, pastel, neon, metals by
      kind, metals by worth), each on the game's own rows and diamond, ranked by how surely anybody tells the five apart
      as a row draws them; every colour of the foundations drawn as most of its uses draw it, with where it is used;
      those a sheet keeps for itself; and those written out by hand. No value is changed: the owner chooses from it. The
      lookbook's own diamond, dim in every state since OR-9215, is filled again
    How: a page of the lookbook read from foundations.css and the Atlas's own rows, so that it cannot fall behind them
    When: M22-beta, Game

  @OR-11402 @P2 @requirement
  Scenario: The Atlas's five are told apart by whoever sees no green from red
    Wanted: the blue of something to learn and the violet of the uncanny are all but one colour to whoever sees no green
      from red (as a row draws them, .7 hundredths of OKLab apart, where under ten are taken for one another; 5.3 to
      anybody else), and they are as light as each other (.74 and .75), so that nothing in the marks tells one from the
      other | the sheet of colours (OR-11375), 25 December
    Status: open (25 Dec): acceptance: as a row draws them, no two of the five nearer than eight, as anybody sees them
      and as somebody with no green does, and each at 3 to 1 or more on the page's ground
    How: the owner's choice of a hand on the sheet, with how strongly a row draws its mark (OR-11403); "Quieter" there,
      each colour of its own lightness, comes nearest (6.6 at today's strength, 9.1 at the .81 where all five are seen)
    When: M22-beta, Game
