# IV. Experience › Pictures.
# A capability of the feature map (doc/architecture/feature-map.json): its words, then its proof. A met
# scenario names the spec that proves it (Spec, In, Test); a wanted one says what we add and how
# (doc/architecture/registers.md). Run: bun scripts/features.ts run <this file's name>.
Feature: Paintings and portraits

  Scenario: keeps to the world's sky and hour at every turn of the warrior's golden walk, from the way in
    Spec: test/features/world/the-sky-in-the-painting.pin.test.ts
    In: the painting a scene shows
    Test: keeps to the world's sky and hour at every turn of the warrior's golden walk, from the way in

  Scenario: A site painted by the kind the map knows it for is that kind in any weather by day, never the land it stands in (OR-9040)
    Spec: test/small/site-own-painting.test.ts
    In: a site painted by the kind the map knows it for
    Test: is that kind in any weather by day, never the land it stands in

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

  Scenario: paints one whose words name no work as one of the country of their sex, of their years
    Spec: test/features/character/a-portrait-for-anyone-met.pin.test.ts
    In: a portrait for anyone met
    Test: paints one whose words name no work as one of the country of their sex, of their years

  Scenario: whoever is neither rich nor of the court is painted in nobody's velvet, with a trade or with none
    Spec: test/small/plain-faces.test.ts
    In: whoever is neither rich nor of the court
    Test: is painted in nobody's velvet, with a trade or with none

  Scenario: reads a preacher as the faith and a sexton as the church's servant
    Spec: test/features/character/a-portrait-for-anyone-met.pin.test.ts
    In: a portrait for anyone met
    Test: reads a preacher as the faith and a sexton as the church's servant

  Scenario: paints a life's own cast first, then whoever words place, then whoever they do not, then over the march
    Spec: test/features/character/a-portrait-for-anyone-met.pin.test.ts
    In: a portrait for anyone met
    Test: paints a life's own cast first, then whoever words place, then whoever they do not, then over the march

  Scenario: A painted sitter is chosen by calling, sex and years, and never against what is said of someone (OR-10940)
    Spec: test/small/sitters.test.ts
    In: a sitter for whoever they fit
    Test: is never against their years, their looks or their people

  Scenario: A girl whose years are said is painted as a girl of those years, and nobody else as a child
    Spec: test/small/sitters.test.ts
    In: a sitter for whoever they fit
    Test: is a child for a girl whose years are said, the one of those years, and for nobody else

  Scenario: Whoever goes by a calling of several words, a man-at-arms, is painted as one of that calling
    Spec: test/small/sitters.test.ts
    In: a sitter for whoever they fit
    Test: reads a calling of several words whole

  @OR-11096
  Scenario: Whoever no sitter fits is drawn by an old master of the years said of them, in their role or as they are met
    Spec: test/small/sitters.test.ts
    In: a sitter for whoever they fit
    Test: leaves nobody to an old master of other years than are said of them

  Scenario: How someone greets is read for who is painted as them, less their own words (OR-11096)
    Spec: test/small/sitters.test.ts
    In: a sitter for whoever they fit
    Test: are told how someone is met by their greeting, less their own words

  @OR-8556 @P1 @requirement
  Scenario: Every painted sitter is cut out of the dark, with no hard edge, to stand in any place (OR-8556)
    Spec: test/sitters-cut-images.test.ts
    In: the talk page's sitters, cut out
    Test: has a copy of every sitting, whole, its field clear and its dark edges soft

  Scenario: Someone spoken with stands in the place they are met in, cut out of the dark (OR-8557)
    Spec: test/small/sitters.test.ts
    In: a sitter for whoever they fit
    Test: is shown cut out of the dark, and nobody else is

  Scenario: No two people of a country hang in one painted sitter (OR-10940)
    Spec: test/small/sitters.test.ts
    In: a sitter for whoever they fit
    Test: hangs for one person of a country, and for nobody a country away while the world holds them

  Scenario: The books' chapters are opened by plates in the books' own look, each once (OR-10941)
    Spec: test/small/book-openings.test.ts
    In: a chapter's opening plate
    Test: stands once at the head of its one chapter, before the chapter's words, and says what it shows

  Scenario: An opening plate is printed in the books' ink on clear paper and is light to load (OR-10941)
    Spec: test/small/book-openings.test.ts
    In: a chapter's opening plate
    Test: is printed in the books' ink on clear paper, at the size the page keeps for it, and is light to load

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

  @OR-11137 @P2
  Scenario: takes up a stylesheet saved in place, draws the frames again for a component, and nothing for the rest
    Spec: test/small/lookbook-watch.test.ts
    In: the lookbook kept live
    Test: takes up a stylesheet saved in place, draws the frames again for a component, and nothing for the rest
    Sources: OR-11137 (the owner, 28 December: "it would be nice to have a hot-reloadable lookbook!", DR-399)
    Status: closed (28 Dec): `bin/kyrie lookbook --watch [--port 8090]`

  @OR-13355 @P2
  Scenario: draws each instrument alone, with every set it may be tried with
    Spec: test/lookbook.test.ts
    In: the lookbook
    Test: draws each instrument alone, with every set it may be tried with
    Sources: OR-13355 (the owner, 28 December: "If we could see the sky instrument in isolation, or the circular
      carousel wheels and test them with different objects/entities/glyph sets"; DR-530,
      asks/2026-12-28-lookbook-instruments.md)
    Status: closed (28 Dec): the lookbook's third kind of specimen (web/lookbook/instruments.tsx): the wheel, the sky
      of the making and the sky opened in play, each alone and live by the game's own component and wiring, its sets
      a link each, what it holds said under it; `lookbook/specimen.html#wheel/mono/signs` opens one in a window of
      any size

  @OR-13356 @P3 @requirement
  Scenario: The opened sky in the lookbook is the engine's row
    Wanted: The lookbook's opened sky (DR-530) is drawn from an instrument's row made in the lookbook, its reading a
      stand-in ("Full, and the Waking Bear rising."): the fixed fragment has no night and no one lying back to watch
      the sky | the lookbook's instruments, 28 December (asks/2026-12-28-lookbook-instruments.md)
    Status: open (28 Dec): acceptance: the fragment has a frame at night with the sky opened, by one who reads the
      stars and one who does not; Instruments.Night draws from those rows and makes none
    How: an act of the fragment after dark (src/cli/lookbook-rows.ts), its frame kept beside the five
    When: M22-beta, Instruments

  @OR-13357 @P3 @direction
  Scenario: An instrument's numbers in the hand, and its rows beside it
    Wanted: An instrument alone in the lookbook (DR-530) is tried at any size and with any set, but its timings (the
      wheel's rest of 160 ms, its dwell of 140 and its turn of 900; the sky's rest and its drift) are read from the
      source and changed there; and the wheel is tried without the rows it is a second way to, so the rest that turns
      it from a row is not tried at all | the lookbook's instruments, 28 December
      (asks/2026-12-28-lookbook-instruments.md)
    Status: open (28 Dec): acceptance: each instrument's timings are tokens of the page, set from its lookbook page
      and kept in the address; the wheel has a set with its rows beside it, the page's own (ComposedRow)
    How: the timings read from custom properties where a script holds them today (CallingWheel.rest, .dwell,
      ComposedCreation.rest); the rows by ComposedCreation.Options in the instrument's stage
    When: M22-beta, Instruments

  @OR-543 @P3 @direction
  Scenario: A lookbook (the owner, 25 November)
    Wanted: A lookbook (the owner, 25 November): `bin/kyrie lookbook` writes a design manual beside the handbooks, a
      tool page rather than a game page. It shows the page's components drawn from fixed engine rows (a visual
      regression check too), the colour Atlas with each tone's meaning and where it may appear, and each terrain with
      a representative hex as the board draws it, its paintings by light and weather, and what is likely found there
      from the generation tables. The terrains are also in the Encyclopedia, from the same data | the owner, 25 Nov
    Status: closed (29 Nov, lookbook-1129): `bin/kyrie lookbook [--html dir]` plays one fixed Kyr fragment through the
      engine's own host (EngineHost.adopt) and keeps its frames as the lookbook's rows (web/lookbook/rows.generated.json);
      every frame and element is drawn from them by the game's own page and components, in both clients, its markup
      kept in doc/lookbook/specimens.html; the palette from Emphasis with the colour grammar; the one frame outlined;
      published at out/site/lookbook beside the handbooks. The terrains are OR-2541's
    Spec: test/lookbook.test.ts
    In: the lookbook
    Test: builds: its rows are the engine's answers now, and its specimens what the components draw of them now
    Note: 14 December, the owner: "over time we should also build up a whole design system with foundations and atoms
      and so on all the way to whole pay layouts but we can start top-down with a few seeds (global page template and
      inventory components) … we shouldn't indulge in components for their own sake (we should in any case have a very
      small number of them)"; the lookbook as the game's minimal working examples, one kept for each mission (OR-8571,
      OR-8572; asks/2026-12-14-lookbook-mwes.md (archived: docs-decisions-2026-12-28))
    When: M22-beta, presentation

  @OR-2541 @P3 @direction
  Scenario: The lookbook's terrains
    Wanted: The lookbook's terrains (OR-543's third part): each terrain's representative hex as the board draws it,
      its paintings by light and weather (Scenery's variants, the weather-free fallback where none), and what is
      likely found there from the generation tables, drawn in the lookbook from the same data as the Encyclopedia |
      lookbook-1129, 29 November
    Status: open (29 Nov)
    How: a terrain section of web/lookbook drawn from the engine's tables and the paintings' corpus (no hand list),
      each terrain a specimen of the board's hex and Scenery's choices at each light and sky
    When: M22-beta, presentation

  @OR-2626 @P2 @requirement
  Scenario: A lizardfolk has no face
    Wanted: A lizardfolk has no face: the player characters' corpus (data/paintings/pcs.json) paints humans, elves,
      dwarves, catfolk and birdfolk, so a playable lizardfolk is made and plays without a likeness, and the
      conversation page draws none for one met | OR-2624's closing, 29 November (lizardfolk-1129)
    Status: closed (29 Nov, portraits-1129): the owner's lizardfolk sheet (assets/pcs/lizardfolk i.png) cut into the
      corpus, a playable lizardfolk and one met painted by it (test/features/character/a-portrait-of-ones-own-people)
    How: a commission (the corpus lacks the people, not a named person): a lizardfolk sheet of the callings, as the
      birdfolk's
    When: M23, art
    Spec: test/features/character/a-portrait-of-ones-own-people.pin.test.ts
    In: a portrait of one's own people
    Test: paints whoever is met as one of their own people, of their calling and as they present

  Scenario: is the same for the same name, whatever the order of the paintings, and spread among them
    Spec: test/features/character/a-portrait-drawn-by-who-you-are.pin.test.ts
    In: a portrait drawn by who you are
    Test: is the same for the same name, whatever the order of the paintings, and spread among them

  Scenario: keeps everyone's portrait when one is painted later, but whoever it is drawn for
    Spec: test/features/character/a-portrait-drawn-by-who-you-are.pin.test.ts
    In: a portrait drawn by who you are
    Test: keeps everyone's portrait when one is painted later, but whoever it is drawn for

  Scenario: sets out in the face creation showed
    Spec: test/features/character/a-portrait-drawn-by-who-you-are.pin.test.ts
    In: a portrait drawn by who you are
    Test: sets out in the face creation showed

  Scenario: paints whoever is met as one of their own people, of their calling and as they present
    Spec: test/features/character/a-portrait-of-ones-own-people.pin.test.ts
    In: a portrait of one's own people
    Test: paints whoever is met as one of their own people, of their calling and as they present

  @OR-2700 @P3 @requirement
  Scenario: Elf men have one portrait of the cleric, the ranger and the commoner, where every other…
    Wanted: Elf men have one portrait of the cleric, the ranger and the commoner, where every other calling of humans,
      elves and dwarves has two or more of each presentation: the owner's second elves sheet (assets/pcs/elves ii.png)
      paints humans ii's cleric, ranger and commoner in those cells (no pointed ears) and elves i's six elf men again,
      rendered anew; and "dwarves ii.png" is "dwarves i.png" saved again, pixel for pixel. Those 18 cells are recorded
      and not given (data/paintings/pcs.json, usable false), so dwarf men have two of each calling (dwarves i and the
      old matrix), not the three the sheets promised | portraits-1129, looking at every cell (29 November)
    Status: open (29 Nov)
    How: acceptance: a sheet of elf men in the nine callings, and the second dwarf men's sheet the owner meant, cut
      and looked at; test/small/portraits-offered's count of fewer than two then empty
    When: M22-beta, World (the owner's paintings)

  @OR-2701 @P3 @requirement
  Scenario: The peoples painted one to a sheet are painted as one sitter, mostly a woman
    Wanted: The peoples painted one to a sheet are painted as one sitter, mostly a woman: the fishfolk, merfolk,
      catfolk, foxfolk, centaurs and halflings as women in every cell; the orcs as a man (the monk bare-chested); the
      ogres, trolls, gnolls, kobolds, lizardfolk, snakefolk and birdfolk as neither but where dress says a woman (the
      bodice, the apron, the gown). A man of those peoples is painted in the woman's portrait, or the one that shows
      neither (the stated fallback, test/small/portraits-offered: a lizardfolk thief or commoner man), and a woman of
      the orcs in the man's | portraits-1129 (the owner, 29 November: "only humans/dwarves/elves get lots of
      alternatives and clear male/female renderings of each class")
    Status: open (29 Nov)
    How: acceptance: for the peoples met most (the lizardfolk first, made playable by lizardfolk-1129; then the
      kobolds and the gnolls), a sheet of the other presentation, cut and looked at, the fallback rows of
      portraits-offered gone for them
    When: M22-beta, World (the owner's paintings)

  @OR-2702 @P3 @direction
  Scenario: Four peoples painted have no people in the canon, so their portraits are cut and recorded but…
    Wanted: Four peoples painted have no people in the canon, so their portraits are cut and recorded but never shown:
      the orcs (the canon has half_orc, a half-human the orc sheet does not show), the snakefolk (the bestiary's
      yuanti is a species, met as a creature), the foxfolk and the centaurs (data/catalog/ancestries.json has none) |
      portraits-1129 (29 November)
    Status: open (29 Nov)
    How: a direction for the peoples wheel
      (doc/design/direction-2026-11-28-peoples.md (archived: docs-prune-2026-12-28)): each, when made a people, has
      its portraits already, by id in data/paintings/pcs.json; until then nothing is shown wrong
    When: M22-gamma, World

  @OR-2703 @P3 @requirement
  Scenario: The peoples the canon has and no sheet paints are met by their emblem, never a portrait
    Wanted: The peoples the canon has and no sheet paints are met by their emblem, never a portrait: gnomes, goblins,
      half-elves, half-orcs, sylphs, undines, the fae, minotaurs and the glimmerkin (CompanyPortraits.peoples;
      Sittings paints a person of them nowhere) | portraits-1129 (29 November)
    Status: open (29 Nov)
    How: acceptance: a sheet for each people met in the first hour of the reference game (the goblins first), cut and
      looked at
    When: M22-beta, World (the owner's paintings)

  @OR-2704 @P3 @requirement
  Scenario: The figures painted whole (the kobolds, the centaurs, and in part the snakefolk and the ogres)…
    Wanted: The figures painted whole (the kobolds, the centaurs, and in part the snakefolk and the ogres) have small
      heads near the top of their cells: the square about the face is 150 to 200 pixels of the sheet, made 320 for the
      company's page and the conversation, and is soft beside the busts; and the crests, horns and crowns of the
      lizardfolk, the trolls and the ogres are cut by the cell's own top | portraits-1129, the cuts' contact sheets
      (29 November)
    Status: open (29 Nov)
    How: acceptance: the sheets of those peoples painted as busts, or larger, recut; each face's square at least 240
      pixels of its sheet
    When: M22-beta, World (the owner's paintings)

  @OR-1093 @P1 @requirement
  Scenario: The portrait corpus under-used: 1,293 paintings, 434 of them single-sitter portraits, yet people…
    Wanted: The portrait corpus under-used: 1,293 paintings, 434 of them single-sitter portraits, yet people are met
      in words; measure how many people a fresh life meets without a painting, and why (no painting of their sex and
      station left, a calling the chooser cannot map, a sitter unfit), and make the most of what is there before
      commissioning
    Status: open (26 Nov): research then a slice; acceptance: the census of people met without a portrait over the
      reference game's seeds, its causes counted, and the chooser widened (synonyms, families, stations, held
      paintings reused at a distance) until nearly everyone met has one
    Sources: the owner, 26 November (on the conversation page and the portrait corpus)
    Note: moved from the buglist (29 Nov, map-1129): 29 Nov, map-1129: research then a slice (a census of people met
      without a portrait, the chooser widened): a wanted measure and widening, no contract broken
    When: M22-beta, World

  @OR-4020 @P3 @direction
  Scenario: Paintings the first hour lacks
    Wanted: Paintings the first hour lacks (toll-house hall and counting-house, a warehouse, a muck pit, cave
      interiors); rooms of one kind share one painting; scenery kinds not yet placed
    Status: open (29 Nov)
    Sources: the owner (as cited); re-heard by the asks audit of 29 Nov from the bankrupt batch, where it was CP-02
      (doc/architecture/record.md)
    When: re-heard, 29 Nov

  @OR-4511 @P2 @requirement
  Scenario: A census of painted subjects against what each place is, in every country
    Wanted: A census of painted subjects against what each place is, in every country (OA-14's remainder, split 30
      November by gate-1130): each place of each country's first hour read with the painting chosen for it, by what
      the painting shows (data/paintings/seen.json), so that a subject wrong though it contradicts no state (a windmill
      for a marsh, a still life for a treasury, an angel among bodies for a crypt) is found by an instrument rather
      than by a player
    Status: open (30 Nov)
    How: a script over the reference seeds and the other countries' openings, listing each place, its kind and the
      painting's shows words; the wrong ones fixed in data/paintings/scenery.json and pinned in
      test/small/paintings-fit
    Sources: OA-14 (split from OA-13, 20 November)
    When: M22-beta, World

  @OR-1094 @P2 @requirement
  Scenario: Portraits whose calling the world never uses
    Wanted: Portraits whose calling the world never uses: paintings of professions no person of any setting holds
      (data/catalog/professions.json's 383 derived from the paintings, against those placed), as a worldbuilding list
      of callings to bring into the world | the owner, 26 November (on the conversation page and the portrait corpus)
    Status: open (26 Nov): a report: each such portrait with its calling, its station and the kind of place it would
      belong to
    When: M22-beta, World

  @OR-7510 @P1 @requirement
  Scenario: The item art keyed off its warm parchment, served with alpha
    Wanted: The item art freed from its warm parchment ground: each plate of arms, armour, gear, consumables,
      valuables, stones and plants keyed off the sheet (shadows neutral, black at the alpha of their darkening; metal
      highlights kept; the sheet's rules painted out at the cut) and served as WebP with alpha, drawn in the pack with
      no square of paper behind it | the owner, 4 December (the plates' bright ground forced the backstage parchment
      bright to match, against the dark glass of play)
    Spec: test/item-keyed-images.test.ts
    In: the item plates, keyed
    Test: has every served plate with an alpha channel and clear corners
    Status: closed (4 Dec, items-1204): scripts/item-key.py, 387 plates, proved by test/item-keyed-images (the images
      lane: every served plate has alpha and clear corners); looked at on contact sheets, the pale things hand-fixed
      (PALE, FILLED, HULLED); candle wax drips, a few botanical plates' pale stems and the battleaxe's edge flagged

  @OR-1095 @P2 @requirement
  Scenario: Which portraits compose well
    Wanted: Which portraits compose well (a clear subject on a dark field): a first measure finds 115 of the 434 with
      a dark ground and a lit subject, 212 dimmer, 107 on a light ground; the chooser may prefer the first where it
      has a choice, and the page treat the third | the owner, 26 November (on the conversation page and the portrait
      corpus)
    Status: open (26 Nov): acceptance: the measure kept as a field of the registry (scripts/paintings.ts), the chooser
      preferring a dark-field portrait among equals, and the conversation page composed for a light ground
    Note: 23 December, the owner (asks/2026-12-17-design-threads.md): "Curate dark-field portraits; prepare suitable
      variants of existing assets before commissioning replacements. Preserve contextual paintings for other uses": a
      dark-field variant of a portrait made from the painting we have (its ground darkened, its subject kept), the
      original kept for its scenes
    When: M22-beta, Game

  @OR-1096 @P3 @requirement
  Scenario: A commission list of callings the corpus lacks, never of named people
    Wanted: A commission list of callings the corpus lacks, never of named people (the owner: portraits are
      professions, not specific people; a ringleader for Gosse's racket is a calling): the callings the world's people
      hold with no painting of their sex and station | the owner, 26 November (on the conversation page and the
      portrait corpus)
    Status: open (26 Nov): a list, after OR-1093's census, for the owner to commission from
    When: M22-beta, World

  @OR-12616 @P1 @requirement
  Scenario: Whoever is of the company is painted as one of the sitters
    Spec: test/company-from-the-sitters.test.ts
    In: a company painted from the sitters
    Test: is of one make, no face of theirs worn by another
    Wanted: "Player characters and recruitable party member portraits must be drawn from sitters." Acceptance: whoever is made at creation, hired or met as one who would come is painted as a sitter of their calling, sex and years, the same face in the talk, on the sheet, in the fight and at the camp; no two of a company share one, and nobody else of the world wears one of theirs; no human of a company is ever drawn in a portrait of another make | the owner, 27 December (asks/2026-12-27-the-company-from-the-sitters.md, DR-487)
    Status: closed (27 Dec, company-1227): 103 of the 108 sitters stand for a company, the callings each could be written down by looking at them (data/paintings/company.json). In worlds of three seeds the player's life and everyone human who could come to go with them is painted as one of these, of their calling and sex, and of their years where a sitter is left; no two share a face and nobody else in the world wears one of theirs, so that the face in the talk is the one on the sheet and in the fight. Who can be hired in a drawn country is OR-12618. The thin places, for the owner's next plates, are women as rangers and warriors, men as monks, and an old woman of any fighting calling
    When: M22-beta, Game

  @OR-12617 @P1 @requirement
  Scenario: The company stands together as one picture, in the fight and backstage
    Spec: test/small/company-together.test.ts
    In: a company standing together
    Test: is the same picture in the fight and backstage, of one to six, each a sitter's figure
    Wanted: "So that we can compose the party cleanly in combat and backstage scenes." Acceptance: a company of one to six is drawn as cut figures on one ground, in one light and at one distance, side by side, in the fight, on the company's page and over each one's sheet, in both dresses, at 1280 and at 390; each one's name, hurts and readiness stay theirs and readable; nothing stands over the words | the owner, 27 December (asks/2026-12-27-the-company-from-the-sitters.md, DR-487)
    Status: closed (27 Dec, company-1227): each a sitter's figure cut out of its ground, all at one distance on one ground that runs into the page, their names and what is left of them at their feet. In the fight whoever acts stands forward (test/fight-fit-browser.test.ts, test/features/interface/spectrum-fight.pin.test.ts); on a sheet whoever it is of does, each of them chosen where they stand (test/roster-browser.test.ts); and the company's own page has them larger. In the Spectrum they are lit out of the dark in the same places. Someone of a people nobody has sat for has their portrait, its edge let go into the ground. A company seen where it sleeps out is OR-12750
    When: M22-beta, Game

  @OR-12619 @P2 @requirement
  Scenario: The face a life sets out with is chosen among those who fit it
    Spec: test/small/another-face.test.ts
    In: another face for a life
    Test: gives each who fits in turn, its own first and round to it again
    Wanted: At creation the life's face is one of the sitters who fit its calling and how it presents, and the player may take another of them before setting out. Acceptance: the face shown is the one that sets out; another is taken by one press, with no page of its own; the choice is kept with the life | the lead, on DR-487 (asks/2026-12-27-the-company-from-the-sitters.md)
    Status: closed (27 Dec, company-1227): a row of creation's last page, Another face, gives the next sitter who fits the life, and after the last its own again, on that page in both dresses. It is kept with the life that sets out (test/company-from-the-sitters.test.ts), and let go where the life is changed into one it does not fit. The terminal has no row for it, having no pictures
    When: M22-beta, Game

  @OR-12534 @P2 @requirement
  Scenario: The side panel's company stands together
    Spec: test/small/party-aside.test.ts
    In: the party's aside
    Test: is drawn beside play, the company together or one alone large, with the mark that puts it away and no word "game" on that mark
    Wanted: The panel beside play has each of the company in a row of their own, one large and the rest small, where a fight and the company's page have them standing together, cut out of their ground (DR-487). Acceptance: the panel shows the company as the one picture, each still pressed for their own page, hit points shown on the hurt alone, at 1280 and 390; and everywhere the company is drawn, its figures stand close, each a little over the next | the lead, on DR-487 (asks/2026-12-27-the-company-from-the-sitters.md)
    Status: closed (29 Dec, title-spread-1229): two or more stand together where the round was, as wide as the panel, by the
      one composition every page has (DR-610); each is pressed for their own page, how much is left of whoever is hurt is the
      meter under their name, and what ails them is said under all of them. One who goes alone keeps the round
    Note: 29 December, the owner again: the grouped portraits "should go in the main circle there" (asks/2026-12-29-playtest.md, DR-546)
    When: M22-beta, Game

  @OR-13514 @P2 @requirement
  Scenario: On a character's page the others stand smaller, and are pressed to turn to
    Wanted: Whoever else is of the company is drawn on the page of one, smaller and cut out, and a press on them
      turns the page to them; no row says "Turn to" anybody, and every client has the same by its own means | the
      owner, 29 December (asks/2026-12-29-playtest.md, DR-546)
    Spec: test/small/hero-page.test.ts
    In: the hero page
    Test: has the others of the company in its rail, each pressed to turn to them, and no row to turn by
    Status: closed (29 Dec, hero-pages-1229): the others are the page's rail, the engine's (HeroAsked.rail). On a desk
      they stand along the foot of the page beside whoever is shown; on an upright page, in the band, on the side whoever
      is shown leaves to them. The Spectrum opens the sheet, whose rail is the whole company, and the terminal prints
      every one of them at once. Looked at in photographs at 1280, 820 and 390, with companies of three and of five
    When: M22-beta, Game

  @OR-13515 @P2 @requirement
  Scenario: In a fight and in a rehearsal the company stands close together
    Wanted: The company is drawn too far apart in both. They stand as a party, shoulder to shoulder, each still told
      from the next and still pressed by themselves, at 1280, 820 and 390 | the owner, 29 December
      (asks/2026-12-29-playtest.md, DR-546)
    Spec: test/small/company-together.test.ts
    In: a company standing together
    Test: stands shoulder to shoulder, no face behind another, and each wide enough to press (OR-13515)
    Status: closed (29 Dec, health-meter-1229): each has a little less than their shoulders' width for a place, where it
      had been half as much again, in the fight, at its threshold, in a rehearsal and over the sheet; and on a phone
      never less than 64 px while the page has it
    When: M22-beta, Game

  @OR-12750 @P3 @requirement
  Scenario: A company that sleeps out is seen where it sleeps
    Wanted: Where the company makes camp or rests in the open, its figures are in the place's painting, by the fire's light where there is one. Acceptance: at 1280 the company stands or sits in the resting scene's own painting, over none of its words and hiding nothing that can be chosen; on a phone the painting stays as it is where there is no room for them | the lead, split from OR-12617 (asks/2026-12-27-the-company-from-the-sitters.md, DR-487)
    Status: open (27 Dec)
    When: M22-gamma, Game

  @OR-6083 @P3 @direction
  Scenario: Glyphs for the major perks, and spells drawn by sub-school
    Wanted: Glyphs for the major perks, and spells drawn by sub-school: every major perk a glyph unique among the
      perks, linked to where it already lives in play; forty-seven new emblems (fourteen arms, three armours, six
      domains, five perks, nine sub-schools, ten of the Major Arcana) and two frame rings | the perk design, 1 December
      (doc/design/direction-2026-12-01-perks.md (archived: docs-prune-2026-12-28))
    Status: open (1 Dec)
    How: a direction; the perk-map census holds glyph uniqueness; SpellKinds reads a sub-school before its school
    When: M23, Instruments

  @OR-7207 @P2 @direction
  Scenario: The surface between world and interface as an artistic canvas: a repertoire of backgrounds and effects
    Wanted: The surface between world and interface as an artistic canvas: a repertoire of backgrounds and effects:
      about ten animated background treatments and ten overlay or distortion effects (embers, firelight, fog, rain,
      condensation, rivulets, dust, caustics, celestial field, mineral textures, shadows, heat refraction, chromatic
      displacement, exposure changes, colour dragging), as artistic experiments with a small previewer varying colour,
      intensity, movement, density and pacing over different images; used with restraint; beautiful ones found before
      any framework | the owner, 2 December
      (doc/design/direction-2026-12-02-grammar.md (archived: docs-prune-2026-12-28))
    Status: open (2 Dec)
    How: a previewer page and a handful of treatments, judged on contact sheets; then their places (title,
      exploration, combat, sleep, planes, magic, weather, wonders, transitions)
    When: the grammar of the interface, filed 2 Dec

  @OR-7722 @P2 @requirement
  Scenario: The encyclopedia's plates converted for a dark page
    Wanted: The encyclopedia's images are down-converted to 1 or 2 bits, which suits a light page; on dark glass they
      want their ground keyed out and their ink lightened, beside OR-7510 | the owner, 6 December
      (asks/2026-12-06-dark-glass.md (archived: docs-decisions-2026-12-28))
    Spec: test/small/books-material.test.ts
    In: the books' material
    Test: prints every plate the books show in the book's ink, one bit, its paper clear
    Status: closed (10 Dec, encyc-1210): the plates are converted to one bit (scripts/ink-plates.py, Atkinson
      diffusion, the ground let go), for the light page the owner's ask of 13 December made the books (OR-8507); the
      dark page's inverse this row asked for is retired with the photo negative
    Note: 13 December (ink-1210): a painting cut out on nothing (the items', the plants') had its lights let go with
      an assumed ground, so its plate read sliced (the owner: "slicer is leaving weird artifacts on some items in the
      encyclopedia"); it is printed with no ground lifted, its lightest tones drawn in to a stipple, and the printer
      refuses a cut-out plate that leaves over 3% of its subject without ink near (15 of 314 before, the chalk 75%; none
      under 99.8% since); the plates 2.6 to 3.5 MB
    When: M22-beta, Game

  @OR-11015 @P3 @requirement
  Scenario: The old masters' and the player characters' portraits cut out too
    Wanted: The rest of OR-8556: whoever is not drawn as one of the talk page's own sitters (OR-8556, met for those)
      is still shown on their painting's own ground, in a talk, on the sheet and on television. Acceptance: a figure cut
      out of a painted ground, not a black one, with no hard edge, and drawn in the place as the sitters are | the
      owner, 13 December, night (asks/2026-12-13-tv-portraits.md (archived: docs-decisions-2026-12-28))
    Status: open (28 Dec, split from OR-8556)
    When: M22-beta, Game

  @OR-11136 @P2 @requirement
  Scenario: Whoever is in the room stands in its painting, and a talk goes closer to one of them
    Wanted: The people of a place stand in its painting as cut sitters, in its light, each where they would be and none over
      the words; to talk is to go closer to one, the others and the room falling soft behind, with no page turned and the
      same one scene to come back to | the owner's play, 28 December ("compose people in the room already with
      compose-able sitting portraits into the space if we can, so that conversation is just zooming in on one portrait and
      blurring the others?"; asks/2026-12-24-playtest-footpads-more-combat.md, DR-397)
    Status: open (28 Dec): the one talked with stands in the place since DR-389
    How: two and three sitters in one painting tried first on six places at 1280 and 390, looked at whole; a place's floor
      line and light from its painting's own record; whoever has no cut portrait stays a likeness beside (OR-11015)
    When: M22-beta, Game

  @OR-8557 @P2 @direction
  Scenario: Big heads while speaking, in every renderer
    Wanted: TV's staging (the one who speaks large on the scene) taken back into the other renderers as a dialogue modality, above all for several speakers; the two-party conversation page, one of the only screens the owner truly likes, kept and evolved from, never replaced | the owner, 13 December, night (asks/2026-12-13-tv-portraits.md (archived: docs-decisions-2026-12-28))
    Status: open (13 Dec)
    How: the two-party page's sitter stands in the place since 28 December (DR-389); then several speakers
    When: M22-beta, Game

  @OR-8561 @P3 @requirement
  Scenario: The cloak's painting whole, its hood not cut flat
    Wanted: web/reader/paintings/gear/cloak.webp is cut flat across the top of its hood in the painting itself, so its
      plate in the encyclopedia's Arms reads sliced (the owner, 13 December: "slicer is leaving weird artifacts on some
      items"; the rest of those artifacts were the printer's, mended by ink-1210). A painting of the cloak whole, or the
      painting moved down within its frame where the source has the hood | asks/2026-12-13-priest-plates-simplicity.md (archived: docs-decisions-2026-12-28)
    Status: open (13 Dec)
    When: M22-beta, World

  @OR-8571 @P1 @requirement
  Scenario: The page, working: a minimal working example of the frame and its menu
    Wanted: "MWE component specs for overall page template with menu action items -- ideally 'working' and able to move
      between several pages." The lookbook plays a tiny Kyr fragment live, through the engine's own host as its rows are
      made now (OR-543): two places, a person to talk to, a chest, a company of two. The one page frame and its menu
      move between the place, the other place, the talk and the character page in the browser, by press and key. It
      is this mission's MWE, kept under its name; each mission after keeps one, so that the lookbook remembers them.
      More game than webapp: what is drawn is the game's own page, never a mock | the owner, 14 December (asks/2026-12-14-lookbook-mwes.md (archived: docs-decisions-2026-12-28))
    Status: deferred (14 Dec): behind the reference route (the external review's hold on new presentation surface,
      asks/2026-12-14-external-review.md (archived: docs-decisions-2026-12-28)); the inventory's own example (OR-8572) goes on, on the route
    How: the fragment beside the lookbook's rows (src/cli/lookbook-rows.ts), served live by the page's worker host;
      a page-object spec headless (each press moves the frame where the engine says) and one browser spec walking the
      four pages at 1280 and 390
    When: M22-beta, Instruments

  Scenario: Tethys painted from its own setting, never against it, and none of the canon's likenesses for its people
    Spec: test/boundary-coexist.test.ts
    In: Tethys's paintings and portraits
    Test: are each of its own setting, or none: never the canon's country or its people

  @OR-9380 @P2 @requirement
  Scenario: Tethys's people have faces of their own setting
    Wanted: Tethys's people have faces of their own: its company and those met in its episode (a salvage captain, a
      station's operations chief, a data broker, a barkeep) are drawn without a likeness since OR-9209, the corpus
      holding no portrait of a panhuman future | OR-9209's closing, 21 December (defects14-1221)
    How: a commission (the corpus lacks the setting, not a named person): a sheet of Tethys's callings and peoples, after
      OR-9210's top-down design, read by a likeness family of the setting's own
    When: M23, art

  @OR-9685 @P3 @direction
  Scenario: A small vocabulary of atmospheric fields: embers, mist, rain, dust, dancing lights, refraction
    Wanted: "Build toward a small reusable vocabulary of atmospheric fields: embers, mist, rain, dust, dancing lights
      and refraction. Distinguish the background field, the depicted subject, foreground atmosphere and effects on the
      virtual glass. Experiment with restrained use during conversation and other appropriate scenes. Explore how these
      phenomena can be translated into the Spectrum client's palette, contrast and displacement effects. This is an art
      direction exercise, not authorization to add independent animation systems to every page." Acceptance: each field
      a lookbook specimen in both clients, its four layers named, its cost per frame measured; one tried in a
      conversation and judged on a contact sheet | the owner, 23 December (asks/2026-12-17-design-threads.md)
    Status: open (23 Dec)
    How: one field engine hinted (as the weather and the title's embers are), drawn by one shared drawer per client;
      nothing flashes a colour (test/small/no-flash); the weather a field reads where the outside is seen (paintings
      answer the weather)
    When: M22-gamma, Game

  @OR-10942 @P2 @defect
  Scenario: A townsperson of another people is painted as one of their own people
    Wanted: The people of other peoples in the generated towns (dwarf, halfling, birdfolk) given one of their own sheets
      (paintings/pcs) or none, never a human old master: the towns' writer names an old master for each of them
      (CommunityWriter.likenessOf), and 139 of the 587 painted townspeople of six worlds are so
      (scripts/likeness-census.ts, its last column) | found while binding the sitters, 28 December (OR-10940)
    How: the writer leaves whoever is of another people to CompanyPortraits, as anyone met is; more sheets commissioned
      where a calling has none
    Status: open (28 Dec)

  @OR-10943 @P2 @defect
  Scenario: The old masters are chosen by the years a person's words say
    Wanted: Whoever is said to be old, young or a number of years painted at those years, where no sitter fits them
      ("a drover's boy, fourteen", "the old woman in the doorway"): Likeness.read reads years from whose they are and
      from titles, never from these words, and they are most of what still goes against people's words (62 of 133 of
      everyone in six worlds, scripts/likeness-census.ts) | found while binding the sitters, 28 December (OR-10940)
    How: Likeness.read asks LikenessWords.years, as the sitters do; the census before and after; likenesses in kept
      traces move
    Status: open (28 Dec)

  @CP-03 @P3 @requirement
  Scenario: A bone flute and betony have a plate of their own
    Wanted: Missing plates: bone flute, bronze mirror, cloak, betony; new kinds show an empty square | E95, E72 (betony), M19-145
    Status: open · progress (19 Nov, re-checked): a cloak plate and mirror plates now exist (web/reader/paintings/gear/cloak.webp, gear/mirror.webp, valuables/hand_mirror.webp). Remains: no plate for a bone flute or betony by name; the owner's art to add
    When: later, aesthetic

  @OR-13381 @P2 @requirement
  Scenario: The sittings of 28 December are adapted
    Spec: test/small/sitters.test.ts
    In: a sitter for whoever they fit
    Test: says where every sitter looks, and keeps whoever was painted from further off out of a company
    Wanted: Every new sitting in the owner's checkout (the people of the plays, the muses, the graces, the furies, the
      fates and the hours, and some twenty of the soldier's trades) checked in byte for byte, looked at, cut from its
      field, described by what it shows, and bound to whoever it could be | the owner, 28 December
      (asks/2026-12-28-the-company-on-the-title.md, DR-537)
    How: scripts/sitters-cut.py, by the sitter; a ground that is not true black (courage) cut at a level of its own; each
      cut-out looked at whole over light and dark; data/paintings/likeness.json and company.json say who each could be
    Status: closed (28 Dec, sittings-1228): 129 new pictures and four painted again (Beatrice, Cassandra, Hector and the
      Storyteller; the first pictures of three are kept as the Nurse, the Speaker and Alazon), 237 sitters in all, each
      with what it shows, its callings and where it looks. Most stand on true black and are cut as before; 33 stand on a
      lit ground, where no level parts a black gown from the wall, and are cut by a matte read once from the painting and
      kept (assets/mattes). 212 sitters stand for a company, 110 of them new, their heads level and of one size,
      Courage's too; a side the painting's own edge cuts through is let go softly. 18 are whole figures painted from
      further off (Agamemnon, Aglaea, Ajax, Alecto, Calliope, Clotho, Dike, Diomedes, Erato, Euphrosyne, Euterpe, Hector,
      Lachesis, Polyhymnia, Telemachus, Terpsichore, Tisiphone, Urania): each is shown alone by the part of its picture
      that brings it near, and is of no company until painted again. Left out of a company besides: Eirene, with her
      child, and the Thespian, seen from behind with an arm raised
    When: M22-beta, Game

  @OR-13382 @P2 @requirement
  Scenario: A player character is painted only as somebody who could be a hero, of their standing
    Spec: test/small/another-face.test.ts
    In: another face for a life
    Test: is a hero's, of the calling it follows, and of the standing it was born to where one is left
    Wanted: "Specially marking certain ones to serve as different social statuses/standings (we picked one for a
      protagonist that wasn't really appropriate for a hero ...) ideally we'd start picking appropriate portraits for
      each of the classes". Acceptance: each sitter says whether they could be the hero of a life and what standing they
      are of; over every calling, sex and birth creation offers, the likeness given is a hero's of that calling, and of
      that standing where one is left; every calling has a man and a woman, and the callings short of one are listed |
      the owner, 28 December (asks/2026-12-28-the-company-on-the-title.md, DR-537)
    How: two marks in data/paintings/company.json, read by CompanySitters for whoever is played and nobody else; the
      choice of another face at creation (OR-12619) offers heroes first
    Status: closed (28 Dec, heroes-1228): 151 of the 212 sitters in a company are marked as heroes, each of low, middling
      or high standing; whoever is played is one of these, of their calling, then of their birth's standing, then not
      old. Before, a man who began as a cleric was the Elder a third of the time, and a woman who began as a ranger the
      Woman in her shawl as often. Every calling has a man and a woman, and every calling creation offers at least four
      of each for a hero's birth. Short of a standing, and so wanted of the owner's next plates: a thief who is a woman
      of high birth, a monk of high birth of either sex, and men whose first calling is the commoner's
    When: M22-beta, Game

  @OR-13641 @P3 @requirement
  Scenario: Every sitting is tagged by its theme
    Spec: test/small/title-spread.test.ts
    In: a spread of sitters
    Test: is of its theme alone where a theme drew it, and every sitting has one
    Wanted: "Tag the sittings by broad 'theme' (divinities, virtues, characters from fiction, archetypes) and try to
      perform drawings from those" |
      the owner, 29 December (asks/2026-12-29-the-title-spread.md, DR-610)
    Status: closed (29 Dec, title-spread-1229): data/paintings/themes.json, four themes, more than one to a sitter
      who is of more; the title draws by three of them (OR-13640)
    When: M22-beta, Game

  @OR-13643 @P2 @requirement
  Scenario: A company is composed by its figures wherever it stands
    Spec: test/small/title-spread.test.ts
    In: a company composed
    Test: hides nobody's face, and leaves no two of them apart
    Wanted: "See if we can't get the whole party _even more closely_ together, not just in the title but in any
      places they show up they should be more tightly composed and read as a unit ie in aside, combat etc". Acceptance:
      one composition for every page, by what is painted of each figure and never by its frame; every face clear and every name read, at 1280 and 390 |
      the owner, 29 December (asks/2026-12-29-the-title-spread.md, DR-610)
    Status: closed (29 Dec, title-spread-1229): Stances measures and Together.composed places, for the title, a fight,
      its threshold, a rehearsal, the company's page, the character's, the others beside a hero and the aside (OR-12534); the number each page
      had of its own is gone. The Spectrum's company stands on its character cells, and is as it was
    When: M22-beta, Game

  @OR-13645 @P3 @requirement
  Scenario: A life made after the title is a little likelier to have the face of somebody seen there
    Spec: test/small/another-face.test.ts
    In: another face for a life
    Test: is a little oftener one seen across the title, never before one who fits better, and as ever where none was
    Wanted: "Maybe we could even have those portraits be ranked slightly higher so you're more likely to see them?"
      Acceptance: a small keyed weight that never puts one who fits worse before one who fits better; no title seen, no
      weight; a life and its replay the same |
      the owner, 29 December (asks/2026-12-29-the-title-spread.md, DR-610)
    Status: closed (29 Dec, title-spread-1229): the page tells the engine who came, and a life made by choices draws
      its face with one of them about twice as likely as another as good; the face is kept with the life. The people of a
      world are not weighted: they are painted when it is made, and a world made ahead would differ from the same world
      made after a title
    When: M22-beta, Game

  @OR-13647 @P3 @requirement
  Scenario: Nine sitters more of the owner's: Badb, Brigid, Danu, Eris, Fand, Hecate, the Huntress, Macha and Nemain
    Spec: test/small/sitters.test.ts
    In: a sitter for whoever they fit
    Test: has every sitter looked at, with a sex, an age and callings, served in both sizes and cut out
    Wanted: The owner's own pictures of 29 December, checked in byte for byte, cut, described and given their gaze |
      the owner, 29 December (asks/2026-12-29-the-title-spread.md, DR-610)
    Status: closed (29 Dec, title-spread-1229): each sits for a company, six of them for a hero; 246 sittings, 221
      of them figures
    When: M22-beta, Game

  @OR-13430 @P2 @defect
  Scenario: The gate of a village is painted as a village's gate
    Wanted: The gate a life's first village is left by is told as a gap in a paling with a trader's cart beside it, and
      painted as the broken arch of a ruined keep: any place called a gate draws from the forts' paintings. Acceptance:
      over the site's four countries the gate shows a painting of a town's or a village's gate, or of its country |
      the pictures taken for OR-13419
    Spec: test/scenery-kinds.test.ts
    In: the painting of a place
    Test: is of a village's gate by the country it opens on, at every hour and season, and of no castle or keep
    Status: closed (29 Dec, ways-row-1228): a kind of its own, told by the gate being its village's shop besides, painted
      by the land: a field gate on a lane, a hamlet's track, a shore, a fen's landing; by night the lane under the moon
    When: M22-beta, Game

  @OR-14052 @P2 @defect
  Scenario: A great church, a nave and a castle's hall are each painted from within at their own size
    Wanted: The abbey's church is painted as a wayside stone under a roof of shingles, under words about a roof that goes
      up into the dark. Acceptance: over every church, nave, chapel and hall of the library, a great church shows a great
      church, a chapel a small one, and a castle's hall a great hall; and no room of a laid place is painted by the way
      it is come to | the lead, on Story tables' sheet of 31 December
    Spec: test/scenery-kinds.test.ts
    In: the painting of a great building
    Test: is of a church, a nave and a hall by the size of what each is in
    Status: closed (31 Dec, plans-church-1231): two causes. A church was a word of the wayside shrine's kind, and a nave of
      none; now a church is a kind of its own, and a nave, a choir and a hall are painted as what they are in paints
      them, a building's word before its site's. And a laid room was read by its whole id, which is the way it is come
      to: a castle's great hall was its bailey, an abbey's frater a road by a valley. Only the last word is the room's
      own. Of 2,734 places of the library read by day, 46 change (seven adventures were not read). A room none
      of whose paintings fits the weather now shows one that fits the hour, for the sky is not seen from it. By evening
      and by night a great church still has none, and is a dim ground (doc/design/paintings-needed.md asks for one).
      So are the rooms of the nave cut in the ice, which had been plain lived-in rooms
    When: M22-beta, Game

  @OR-13432 @P2 @defect
  Scenario: A village's places are painted as their pages tell of them, in any sky
    Wanted: In the rain a life's first village is painted as a town's wet back lane, its green, its smithy and its church
      alike; and its church, "A long stone under a low roof … the thatch lets rain in", is a sunlit marble temple on a fair
      day. Acceptance: over the site's four countries, none of the village's six places (green, gate, church, healer's
      house, smithy, woods' edge) shows a painting its page denies, in four weathers and two hours; the church is seen
      from within | the pictures taken for OR-13419; careful reader v3-16, P60
    Spec: test/scenery-kinds.test.ts
    In: the painting of a village
    Test: is of its places as their pages tell of them, in any sky, and never of a town's
    Status: closed (29 Dec, painted-1229): the page's path says which settlement is a village (townSize), and a village is
      painted by a village's own and never by a town's lanes: in rain and fog the thatched village in that sky, though it
      is painted in spring. Where nothing of a place or its land is painted in the sky now, its own weather-free painting
      is kept. The church is a stone under a roof of shingles, seen from within; the healer's a room with a hearth, herbs
      and a curtained bed, where it had been a town inn's taproom; the wood and the fell have their own nights; the head of
      a fell's lane and the end of a fen's causeway are no town's street and no stone bridge. Not to be had of the
      paintings there are, and so wanted of the owner's next plates: a village's green in rain, in fog and under snow by
      day, and a thatched church from within
    When: M22-beta, Game

  Scenario: A toll road that runs beneath tree roots is painted as a way under them, with no sky over it
    Spec: test/small/site-own-painting.test.ts
    In: a place said to be in the open
    Test: is a way under tree roots, for the toll road that runs beneath them, with no sky over it at any hour

  Scenario: Whoever may come along and is called somebody's child, or is still learning, has a young face
    Spec: test/small/company-sitters.test.ts
    In: whoever is called somebody's child, or is still learning
    Test: has a young face, and whoever is only told by their work any

  @OR-13965 @P2 @defect
  Scenario: Nobody's arm lies across the face of whoever stands beside them
    Spec: test/small/title-spread.test.ts
    In: a company composed
    Test: stands whoever holds an arm out behind the one it is held out to, whoever that is, and two liked as they were seen
    Wanted: "When the dancer is immediately to the left of the lover, she needs to be behind him or her upraised arm
      will be in his face". Her arm hid over a quarter of the face of 220 of the 221 who could stand at her right, and
      the puppeteer's hid 17 at his left | the owner, 30 December (asks/2026-12-30-who-stands-by-whom.md, DR-662)
    Status: closed (30 Dec, r6-batch17): whoever reaches so far at the height of the head stands behind the one they
      reach toward (Stances.before), wherever a company stands: of all 48,620 pairs none hides more than 8 in 100 of a
      face. The spec there was had asked too little, and passed her
    When: M22-beta, Game

  @OR-14033 @P3 @requirement
  Scenario: The queen's tomb is painted as a tomb in a desert
    Wanted: The queen's tomb (OR-14030) is shown by day with the sphinx's own dunes, at evening and by night with dunes and
      no hill at all, and inside by a crypt with a window, a hall with a statue and a barrow of rough stone, which its
      words deny. Three paintings: a hill of four straight sides in the waste at evening, one place near its top still
      gold; a long straight gallery of dressed stone, painted from end to end with people carrying water-jars, in blue
      and red as fresh as this morning, by lamplight; and a small high room under a roof of gold stars, a bed of black
      stone in it, and someone lying there who is only a shape. Dry air, no moss, no roots; majesty, and nothing of
      horror (DR-589) | the World builder, 31 December, of OR-14030
    Status: open (31 Dec): data/paintings/scenery.json has the nine rooms' stand-ins, each a line to change
    When: M22-beta, World

  @OR-14032 @P3 @requirement
  Scenario: The nave in the ice is painted as ice
    Wanted: The nave in the glacier (OR-13739) is shown by a green cave with a waterfall and by a stone crypt, which its
      words deny. Two paintings: a nave hewn in blue ice, as high as a church and lit by one small lantern low at the
      left, snow falling inside it from its own roof, pillars nobody carved, and a floor of clear ice with sleepers in
      winter coats seen dimly under it, side by side and at peace; and a small room in the same ice, a shelf and a table
      cut from it, blue in the depth and gold where the lantern falls. No waterfall, no moss, no daylight; dread, and
      nothing of horror (DR-589) | the World builder and the lead, 31 December, of OR-13739
    Status: open (31 Dec): data/paintings/scenery.json has the nine rooms' stand-ins, each a line to change
    When: M22-beta, World
