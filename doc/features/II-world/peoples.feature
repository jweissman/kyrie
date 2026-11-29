# II. World › Creatures and peoples.
# A capability of the feature map (doc/architecture/feature-map.json): its words, then its proof. A met
# scenario names the spec that proves it (Spec, In, Test); a wanted one says what we add and how
# (doc/architecture/registers.md). Run: bun scripts/features.ts run <this file's name>.
Feature: Peoples and ancestries

  Scenario: A region peopled by a mix that fits its country
    Spec: test/region-peoples.test.ts
    In: a generated region is peopled
    Test: by a mix of peoples that fits its country, with another people's settlement and how they came there

  @FH-19 @P2 @direction
  Scenario: Ancestry and background barely register
    Wanted: Ancestry and background barely register; no per-member ancestry or background fact; perception by
      background
    Status: open (19 Nov, re-checked)
    How: ancestry is read by authored rules in two files only (hasAncestry: the elf factor, and one rule), and no
      authored rule reads a member's background at all; perception by background does not exist
    Sources: E35, R2-B top3, R6-I §17, M19-181, M19-17 (remainder)
    When: M21, playability

  @OR-124 @P2 @requirement
  Scenario: The ancestry glyphs and encyclopedia entries do not give enough meaningful information to…
    Wanted: The ancestry glyphs and encyclopedia entries do not give enough meaningful information to choose among the
      peoples (the owner, 19 November; after OR-83's stat blocks): what living as one of them means in play, and what
      it changes
    Status: open (19 Nov)
    When: M22, lead

  @OR-2063 @P3 @requirement
  Scenario: Creation's signature chooses the protagonist's likeness on the page…
    Wanted: Creation's signature chooses the protagonist's likeness on the page (web/reader/creation/signature.tsx:
      CompanyPortraits.of by people, calling, presentation and name), the one client-side derivation of a mark left on
      the page by scripts/frame-marks.ts; wanted: the creation step's likeness supplied by the engine's creation page
      (EngineCreation) and drawn as it is; coordinated with the creation pages' own work (touch-1128) |
      scripts/frame-marks.ts; tree-1128
    Status: open (28 Nov)
    When: M22-beta, Instruments

  @OR-2447 @P3 @direction
  Scenario: None of the world's people is a mystic
    Wanted: None of the world's people is a mystic: a calling drawn for one whose calling is not given never draws it
      (classes.json's drawn: false, so that adding it moved no world's draws), and no teacher, hermitage or rival of
      the mind is met | OR-2440's remainder, 29 November
    Status: open (29 Nov)
    How: acceptance: mystics placed in the world where it says (a hermitage, a teacher who can train a power, a
      rival), drawn where the world draws callings, its gates' bands held
    When: M22-beta, Game

  @OR-2449 @P3 @requirement
  Scenario: A mystic has no portrait
    Wanted: A mystic has no portrait: data/paintings/pcs.json paints every other playable calling of each people and
      presentation, and a mystic's card shows a letter | OR-2440's remainder, 29 November
    Status: open (29 Nov)
    How: acceptance: a mystic's likeness for each people and presentation (the corpus first: the mystic painting the
      backgrounds use, or a commission for the calling), given by CompanyPortraits and held by test/company-portraits
    When: M22-beta, Game

  @OR-316 @P3 @direction
  Scenario: Ancestry told as a people
    Wanted: Ancestry told as a people: an entry's demographic, social, cultural and physical information, not combat
      figures only, and perhaps silhouettes or comparisons at the choice (cf. FH-19, AU-16) | the owner's playtests,
      23–24 Nov (doc/design/playtest-2026-11-24.md)
    Status: open (24 Nov)
    When: M22-beta, World

  @OR-2635 @P2 @requirement
  Scenario: Language communities: Draconic spoken where it lives, and mattering
    Wanted: Language communities: Draconic spoken where it lives, and mattering (the owner, 29 November, night: "it
      would be neat to see draconic spoken and ideally for that to matter"; lizardfolk-1129's slice 9, not built):
      where a tongue is spoken is world state, a settlement's or a ward's (a Draconic ward in a human town, a walled
      enclave), its signs, places and people named in Vyrmál and the town's history telling how it came (a migration,
      a treaty, a confinement); without the tongue talk there is curt, prices worse and rumours shut, and with it (a
      lizardfolk in the company, a lesson, an interpreter hired) a conversation opens with what the ward knows and the
      town does not, its grievance and its errand, the Atlas inferring that from what the talk then does; in the
      reference game, an enclave by the marsh within the hex, one person there with something only Draconic gets you,
      tied to the barrow | lizardfolk-1129's brief, 29 November
    Status: open (29 Nov)
    How: acceptance: a ward's tongue a fact of the world (speaks(place, tongue)), read with the company's tongues
      (Parley.tongues, OR-2632) by the talk's acts; a teacher, a book and an interpreter each giving tongue_draconic or
      its use; the pins: the same talk with and without the tongue differing in what it opens, the ward named in
      Vyrmál, an interpreter and a lesson each opening it
    When: M23, world

  Scenario: Every people comes from somewhere, as the world holds it
    Spec: test/features/world/peoples-come-from-somewhere.pin.test.ts
    In: World › Where the peoples come from
    Test: gives every people of the catalog (and every species that can take up a calling) a plane or a time it came from, and its legend framed as told

  Scenario: A company with one of a people recognises where its legend points
    Spec: test/features/world/peoples-come-from-somewhere.pin.test.ts
    In: World › Where the peoples come from
    Test: lets a company with a dwarf among it recognise the threshold of Earth from the old songs

  @OR-3400 @P2 @requirement
  Scenario: A people's legend can be followed up in play
    Wanted: A people's legend of its coming (data/imbar/origins.kyr: comings_<people>, a fact framed as told) can be
      learnt in play and followed up: a source that reveals it (a genealogy of the Bards' Hall, a library's book, a
      people's elder), set where an adventure builds it, one source to a legend as discovery has it; known, the legend
      leads toward where it points (legendPoints: the plane's threshold), so that "the dwarves came up out of the rock"
      is a thread a dwarf's company can pull. Today the world holds the legends (established) and recognises the place
      when a company of that people stands there; nothing tells a legend to a company before then
    Status: open (29 Nov)
    How: an author's source per legend where a library or the Bards' Hall is built (Entity … source, reveals, at); a
      pin over a tiny world with the canon and the source: read, the company knows the legend and the threshold is told
    When: M22-beta, World

  @OR-3401 @P3 @requirement
  Scenario: The peoples' feelings for one another are read in play
    Wanted: What the world holds of the peoples' feelings for one another (origins.kyr: loathes(fishfolk, catfolk),
      disregards(catfolk, fishfolk); fellFrom(catfolk, the Tethys continuity)) is read by the rules a meeting runs: a
      fishfolk band met with a catfolk in the company is hostile, a catfolk speaks of a fishfolk as of an animal. The
      bestiary builder (bestiary-1129) writes the hostility and the fragments of its why; the encyclopedia says the
      hatred as a fact, unexplained
    Status: open (29 Nov)
    When: M22-beta, World
