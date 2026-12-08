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

  @OR-7721 @P2 @direction
  Scenario: Dark glass for Westernesse: the backstage, Options and the encyclopedia
    Wanted: "We should consider the parchment a trap ... move fully into dark glass and absorb whatever visual
      consequences that has for the encyclopedia." The backstage, Options and the encyclopedia in the app's dark glass;
      parchment only as another world's theme. Supersedes OR-7203's parchment where the encyclopedia surfaces, and the
      AGENTS.md folio once the owner confirms it | the owner, 6 December (asks/2026-12-06-dark-glass.md)
    Status: open (7 Dec, register-1207). 7 Dec (r3): the encyclopedia is on dark glass (f44223cbc); the backstage still lays the paper over the whole window
      (e26e0b38c's Books.theme), seen on the backstage contact sheet at 1280 and 390 on main d8f374ea6
    How: contact sheets at 1280 and 390 of every backstage page, the contrast ratchet held
    When: M22-beta, Game

  @OR-7941 @P2 @requirement
  Scenario: The sky's stars as spheres, its interaction smooth
    Wanted: The constellations impressive, the stars convincing spheres not flat circles, the interaction quick and
      smooth (not stilted, jarring or slurring), the background continuing the embers' movement | the owner, 6
      December
    Status: open (7 Dec)
    When: M22-beta, Game
