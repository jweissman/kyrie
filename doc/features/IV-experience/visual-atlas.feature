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
    When: M22-gamma, World

  @OR-7203 @P1 @requirement
  Scenario: Each page has one coherent material: parchment where it surfaces the encyclopedia, near-black over
    painting in combat
    Wanted: Each page has one coherent material: parchment where it surfaces the encyclopedia, near-black over
      painting in combat: a page that prominently surfaces encyclopedia entries is parchment throughout; never a
      parchment slab on dark glass; combat is the painted environment with near-black surfaces, legible figures,
      strong contrast, the Spectrum's combat the reference | the owner, 2 December
      (doc/design/direction-2026-12-02-grammar.md)
    Status: open (2 Dec)
    How: the material an engine hint for the whole page (AGENTS: themes are set globally); a material check spec at
      1280 and 390
    When: the grammar of the interface, filed 2 Dec

  Scenario: No page draws the parchment: Options, the Book, the encyclopedia over the game, creation's book and the callings' wheel on the dark glass (OR-7721, OR-8148)
    Spec: test/small/no-parchment.test.ts
    In: no page draws the parchment
    Test: sets no light colour scheme, and none of the parchment's paper or inks

  Scenario: Every page read is laid on the dark, no ground on it lighter than the glass (OR-7721, OR-8148)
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
    Wanted: An external review (13 December): secondary text too dark against the black, unreadable on a bright monitor or a handheld. Measured on today's sheets: one line below AA at 1920x1440 (a fight's blow, 4.38:1), one at 390 (the hand's talk). Acceptance: no line below AA on the full contact sheet at 390, 820, 1280 and 1920; the contrast ratchet at zero | the owner, 13 December, afternoon (asks/2026-12-13-contact-sheets-review-journey.md)
    Status: open (13 Dec)
    When: M22-beta, Game

  @OR-8445 @P2 @requirement
  Scenario: The external review's notes that hold, built; those the rulings refuse, answered
    Wanted: The external review's notes read against today's pages and the standing rulings (the triage in the ask): centered body text left-aligned; justified text flush left; a portrait's lower edge faded into its ground; the name field's affordance; the story page's scroll thumb. Refused, with why: words in a hue (banes red, boons green), a bright filled call to action, parchment, a card round each calling's icon | the owner, 13 December, afternoon (asks/2026-12-13-contact-sheets-review-journey.md)
    Status: open (13 Dec)
    When: M22-beta, Game

  @OR-8446 @P1 @requirement
  Scenario: The frame grows with a large desk
    Wanted: At 1920x1440 the fight's field, its telling and its rows keep their 1280 sizes in a sea of painting (the external review: "the combat UI is tucked into a tiny box"). The frame's type, its columns and the fight's cards scale with a large desk, as the frame's grid does at its other sizes. Acceptance: the 1920x1440 sheets of the fight, a resting scene and a talk looked at: the field and the rows a proportion of the window, not a fixed size | the owner, 13 December, afternoon (asks/2026-12-13-contact-sheets-review-journey.md)
    Status: open (13 Dec)
    When: M22-beta, Game

