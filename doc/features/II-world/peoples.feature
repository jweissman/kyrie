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
  Scenario: tells every playable ancestry as a people and as a life begun
    Spec: test/small/encyclopedia-depth.test.ts
    In: the encyclopedia gives every part of Imbar a useful account
    Test: shows each kind through the information that makes it useful
    Status: closed (9 Dec, codex/2026-12-09-srd-encyclopedia): every playable ancestry has its appearance,
      demography, society, regard and the life begun as one beside its traits, qualities and available callings
    When: M22, lead

  @OR-2063 @P3 @requirement
  Scenario: Creation's likeness is the engine's
    Spec: test/features/character/a-portrait-drawn-by-who-you-are.pin.test.ts
    In: a portrait drawn by who you are
    Test: sets out in the face creation showed
    Status: closed (29 Nov, maturity-1129, on 054da1117's proof): the creation page's likeness is the engine's
      (CreationPortrait.face, drawn as it is by web/reader/creation/signature.tsx); scripts/frame-marks.ts counts
      nothing on the page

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
      23–24 Nov (doc/design/playtest-2026-11-24.md (archived: docs-prune-2026-12-28))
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

  @OR-9721 @P2 @requirement
  Scenario: An ancestry's page has more to say
    Wanted: An ancestry's page has more to say: a few more sections (homeland, society, bearing, relations, names),
      each read from the people's records, so that the page is the design view of the people | The owner, 24 December
      (asks/2026-12-17-encyclopedia-notes.md)
    Spec: test/features/character/peoples-told.pin.test.ts
    In: Character › Each people told by where it lives, how it lives, and a life begun as one
    Test: tells every people as one account, where it lives and how many among it, never under heads
    Status: closed (24 Dec, books-1224): after its one account (never split: OR-8552), an ancestry's page tells what
      more its records hold under heads of their own (PeopleFacts.parts), each read from a record the world is made
      from: Their country (the strategic atlas's countries it is the folk of: Iscoed and Rìerdan, Brynach), Neighbours
      (the region tables' peoples it shares a country with, by terrain) and As the towns tell it (the tables a town says
      how its folk came from, framed as told); the same page in creation's book. Thirteen peoples have them; the nine
      no record settles have none (OR-9728)
    When: M22-beta, World

  @OR-9728 @P2 @requirement
  Scenario: Every people has the records its page reads
    Wanted: Nine peoples have no record of where they settle, beside whom, or how the towns say they came (the goblin,
      glimmerkin, gnoll, minotaur, ogre, merfolk, fishfolk, kobold and troll: catalogued before they are placed,
      direction-2026-11-28-peoples.md), so their pages end with their account (OR-9721). Wanted, as their placement
      lands: each in the region tables, with its two tellings of how it came; a country of the strategic atlas for
      the peoples that have one. No people has a record of its faith or its gods yet: one would give each page its
      gods | books-1224, read from the peoples' pages (24 December)
    Status: open (24 Dec)
    When: M22-beta, World

  @OR-9722 @P2 @requirement
  Scenario: The xill are listed as an intelligent people, not only as a creature
    Wanted: The xill, an intelligent people with extraplanar traits, are listed among the peoples of the encyclopedia,
      not purely as monsters; the same for every intelligent kind filed only as a creature. No start as one: every
      start is human for now | The owner, 24 December (asks/2026-12-17-encyclopedia-notes.md)
    Spec: test/small/encyclopedia-kinds.test.ts
    In: the encyclopedia files each thing by its kind
    Test: files the bestiary's peoples with the peoples, never the beasts (OR-7784)
    Status: closed (31 Dec, register-1231): the xill and the yuan-ti are among the Peoples met abroad, as the scenario
      below says; the spec was run

  Scenario: The xill are an intelligent people a life can set out as
    Wanted: The xill are an intelligent people with extraplanar traits, filed among the peoples, not only as a
      monster; and so is any other intelligent kind filed only as a monster. Not a people a life sets out as (the
      owner's correction the same day: "I didn't mean you should be able to start as the Xill, just that they
      shouldn't be listed purely as monsters but as intelligent species") | The owner, 24 December
      (asks/2026-12-17-encyclopedia-notes.md)
    Spec: test/small/encyclopedia-kinds.test.ts
    In: the encyclopedia files each thing by its kind
    Test: files the bestiary's peoples with the peoples, never the beasts (OR-7784)
    Status: closed (24 Dec, books-1224): filed in data (data/rules/encyclopedia-kinds.json, the bestiary's peoples):
      the xill as an extraplanar people and the yuan-ti (the catalog's one humanoid kind) as a people of serpent blood,
      both among the Peoples met abroad beside the locathah, said in their own words where no ancestry is theirs; their
      stat blocks kept (the xill's spell resistance 21). Creation untouched. Not moved: the fey (dryad, nymph, satyr,
      pixie, sprite, lillend), the celestials, demons, dragons and the mind destroyer, intelligent but kinds met one by
      one rather than folk with ways of their own. The xill's other SRD powers are OR-9729
    When: M22-beta, World
