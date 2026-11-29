# IV. Experience › Pictures.
# A capability of the feature map (doc/architecture/feature-map.json): its words, then its proof. A met
# scenario names the spec that proves it (Spec, In, Test); a wanted one says what we add and how
# (doc/architecture/registers.md). Run: bun scripts/features.ts run <this file's name>.
Feature: Paintings and portraits

  Scenario: keeps to the world's sky and hour at every turn of the warrior's golden walk, from the way in
    Spec: test/features/world/the-sky-in-the-painting.pin.test.ts
    In: the painting a scene shows
    Test: keeps to the world's sky and hour at every turn of the warrior's golden walk, from the way in

  Scenario: gives a kind whose paintings are all of a dry day to what it lies in, in rain, fog and storm
    Spec: test/features/world/painted-for-the-sky.pin.test.ts
    In: a place painted for the sky it is under
    Test: gives a kind whose paintings are all of a dry day to what it lies in, in rain, fog and storm

  Scenario: gives a kind painted only by day to the town's night after dark
    Spec: test/features/world/painted-for-the-sky.pin.test.ts
    In: a place painted for the sky it is under
    Test: gives a kind painted only by day to the town's night after dark

  Scenario: paints the sky's own weather first: the rain in the rain, the fog in the fog
    Spec: test/features/world/painted-for-the-sky.pin.test.ts
    In: a place painted for the sky it is under
    Test: paints the sky's own weather first: the rain in the rain, the fog in the fog

  Scenario: opens the way in on the land, or the wild, where its own land has nothing for the sky
    Spec: test/features/world/painted-for-the-sky.pin.test.ts
    In: a place painted for the sky it is under
    Test: opens the way in on the land, or the wild, where its own land has nothing for the sky

  Scenario: paints one whose words name no work as one of the middling folk of their sex, of their years
    Spec: test/features/character/a-portrait-for-anyone-met.pin.test.ts
    In: a portrait for anyone met
    Test: paints one whose words name no work as one of the middling folk of their sex, of their years

  Scenario: reads a preacher as the faith and a sexton as the church's servant
    Spec: test/features/character/a-portrait-for-anyone-met.pin.test.ts
    In: a portrait for anyone met
    Test: reads a preacher as the faith and a sexton as the church's servant

  Scenario: paints a life's own cast first, then whoever words place, then whoever they do not, then over the march
    Spec: test/features/character/a-portrait-for-anyone-met.pin.test.ts
    In: a portrait for anyone met
    Test: paints a life's own cast first, then whoever words place, then whoever they do not, then over the march

  @OR-676 @P2 @direction
  Scenario: The commission list
    Wanted: The commission list: kinds of place with no commissioned painting, now painted by what they lie in
      (OR-675). A town by a river, in a forest or in a marsh (each now the plain village's views); a frost country's
      open land, and a frost town in any season but winter (now a temperate hamlet, which its words may deny); a site
      seen from outside with no kind of its own, such as a ruin or an arch (now its land's); the way into a forest,
      marsh, mountain or frost country at a new life's opening, and any way in through winter (now the land's own
      views); an abbey and a shieling seen from outside; the Infinite Library's threshold, its author's own choice.
      Wanted from the owner, in that order of how often play meets them | OR-675's sweep, 25 Nov
    Status: open (25 Nov)
    How: direction
    When: M22-beta, World

  @OR-1122 @P3 @direction
  Scenario: Materials by what they are (a direction)
    Wanted: Materials by what they are (a direction): a library's vellum for the encyclopedia, a cheaper leaf for the
      character's own notes, the map drawn in ink with its unknown country as ink not yet laid, the pack's things
      drawn as woodcuts or ink sketches rather than flat modern icons, a drop cap where a new place is first told | a
      second design review of the contact sheet, shared by the owner, 26 November
    Status: open (26 Nov)
    How: a direction, kept whole: each part only as a quiet, single-theme change, looked at on the contact sheet; the
      woodcut things are a commission, after the portraits' census (OR-1093)
    When: M22-beta, Game

  @OR-467 @P3 @direction
  Scenario: A place's painting chosen by its kind is not held to its family (Scenery.of picks from the…
    Wanted: A place's painting chosen by its kind is not held to its family (Scenery.of picks from the season's list
      by the place's hash; an authored place's seasons are held since OR-447's work): as the hour, the weather or the
      season turns, a place may be shown another place's painting rather than its own family's next, so OR-446's
      dissolve seldom has a family to dissolve within there; and a family is known only by the painter's suffixes, not
      yet by the owner's word (a family named in data/paintings/sources.json, batch 16) | OR-446, 24 Nov
    Status: open (24 Nov)
    When: M22-beta, Game

  @OR-471 @P3 @direction
  Scenario: A valley in rain
    Wanted: A valley in rain: the valley's family (scene-valley, -spring, -summer, -autumn, -night) has no rain, so on
      a first morning of rain (Iscoed's keyed weather) the company comes out of the adit to the quarry's painting, and
      OR-447's summer-to-autumn turn is seen only under a fair sky. Wanted: scene-valley-summer-rain and
      scene-valley-autumn-rain, of the same view and framing | OR-447, 24 Nov
    Status: open (24 Nov)
    When: M22-beta, art

  @OR-523 @P3 @direction
  Scenario: The page's small copies of the paintings (web/reader/paintings, some 1 250 files) are…
    Wanted: The page's small copies of the paintings (web/reader/paintings, some 1 250 files) are generated and
      checked in beside the source; made at build time into out/site instead, where CI can make them | the owner, 25
      Nov (dist and site, web's tidiness)
    Status: open (25 Nov)
    When: M22-beta, platform

  @OR-543 @P3 @direction
  Scenario: A lookbook (the owner, 25 November)
    Wanted: A lookbook (the owner, 25 November): `bin/kyrie lookbook` writes a design manual beside the handbooks, a
      tool page rather than a game page. It shows the page's components drawn from fixed engine rows (a visual
      regression check too), the colour Atlas with each tone's meaning and where it may appear, and each terrain with
      a representative hex as the board draws it, its paintings by light and weather, and what is likely found there
      from the generation tables. The terrains are also in the Encyclopedia, from the same data | the owner, 25 Nov
    Status: open (25 Nov)
    When: M22-beta, presentation

  @OR-2626 @P2 @requirement
  Scenario: A lizardfolk has no face
    Wanted: A lizardfolk has no face: the player characters' corpus (data/paintings/pcs.json) paints humans, elves,
      dwarves, catfolk and birdfolk, so a playable lizardfolk is made and plays without a likeness, and the
      conversation page draws none for one met | OR-2624's closing, 29 November (lizardfolk-1129)
    Status: open (29 Nov)
    How: a commission (the corpus lacks the people, not a named person): a lizardfolk sheet of the callings, as the
      birdfolk's
    When: M23, art
