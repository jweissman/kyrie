# IV. Experience › Beginning.
# A capability of the feature map (doc/architecture/feature-map.json): its words, then its proof. A met
# scenario names the spec that proves it (Spec, In, Test); a wanted one says what we add and how
# (doc/architecture/registers.md). Run: bun scripts/features.ts run <this file's name>.
Feature: Character creation

  Scenario: a human, a lizardfolk and a birdfolk learn a tenth more from the same deed; a dwarf does not
    Spec: test/features/character/lineage-gifts.pin.test.ts
    In: Character › Lineage gifts that do what they say
    Test: a human, a lizardfolk and a birdfolk learn a tenth more from the same deed; a dwarf does not

  Scenario: a catfolk throws a natural 1 again, once, and its odds of landing a blow say so
    Spec: test/features/character/lineage-gifts.pin.test.ts
    In: Character › Lineage gifts that do what they say
    Test: a catfolk throws a natural 1 again, once, and its odds of landing a blow say so

  Scenario: hints the emblems as the calling's instrument, on the folio, every calling by its picture, all at once
    Spec: test/features/character/calling-instrument.pin.test.ts
    In: Character › The calling as an instrument
    Test: hints the emblems as the calling's instrument, on the folio, every calling offered by its picture, all at once

  Scenario: makes a mage with a school and spells, and a warrior with neither, from the same flow
    Spec: test/features/character/creation-and-checks.pin.test.ts
    In: Character › Creation with meaningful differentiation
    Test: makes a mage with a school and spells, and a warrior with neither, from the same flow

  Scenario: a calling, a people and a past each open a way through one problem the others do not
    Wanted: a calling, a people and a past each open a way through one problem the others do not
    Toward: test/features/character/creation-and-checks.pin.test.ts (Character › Creation with meaningful
      differentiation: it.todo)

  Scenario: each see acts the others do not
    Spec: test/callings-differ.test.ts
    In: three callings in the laboratory
    Test: each see acts the others do not

  Scenario: is drawn by the frame on a flat dark, its stars and the title's sparks and no light, no painting behind it
    Spec: test/features/interface/creation-sky.pin.test.ts
    In: Interface › Creation under its sky
    Test: is drawn by the frame on a flat dark, its stars and the title's sparks and no light, no painting behind it

  Scenario: hints cards for the ancestry alone, one card to each of its rows, none of them a choice
    Spec: test/features/character/ancestry-cards.pin.test.ts
    In: Character › Ancestries as cards beside the menu, each a page of the book
    Test: hints cards for the ancestry alone, one card to each of its rows, none of them a choice

  Scenario: opens to the encyclopedia's page and the way back to the cards, taking nothing itself
    Spec: test/features/character/ancestry-cards.pin.test.ts
    In: Character › Ancestries as cards beside the menu, each a page of the book
    Test: opens to the encyclopedia's page and the way back to the cards, taking nothing itself

  Scenario: says first, on every people's page, what it gives in play, read from the rules, and its people after
    Spec: test/features/character/ancestry-cards.pin.test.ts
    In: Character › Ancestries as cards beside the menu, each a page of the book
    Test: says first, on every people's page, what it gives in play, read from the rules, and its people after

  Scenario: turns to the next and the last people while open, round again at the ends
    Spec: test/features/character/ancestry-cards.pin.test.ts
    In: Character › Ancestries as cards beside the menu, each a page of the book
    Test: turns to the next and the last people while open, round again at the ends

  Scenario: tells every people as one account, where it lives and how many among it, never under heads
    Spec: test/features/character/peoples-told.pin.test.ts
    In: Character › Each people told by where it lives, how it lives, and a life begun as one
    Test: tells every people as one account, where it lives and how many among it, never under heads

  Scenario: says it tersely, in plain words
    Spec: test/features/character/peoples-told.pin.test.ts
    In: Character › Each people told by where it lives, how it lives, and a life begun as one
    Test: says it tersely, in plain words

  Scenario: is the page creation turns a card over to
    Spec: test/features/character/peoples-told.pin.test.ts
    In: Character › Each people told by where it lives, how it lives, and a life begun as one
    Test: is the page creation turns a card over to

  Scenario: asks no ancestry, offers the callings, and asks the perk last
    Spec: test/features/character/the-core.pin.test.ts
    In: Character › The core's making
    Test: asks no ancestry, offers the callings, and asks the perk last

  Scenario: makes whoever it begins with one of the set: a human, of an offered calling, named as humans are, with a perk of its own
    Spec: test/features/character/the-core.pin.test.ts
    In: Character › The core's making
    Test: makes whoever it begins with one of the set: a human, of an offered calling, named as humans are, with a perk of its own

  Scenario: offers the same callings in every other country, its perks whole, to the peoples who have sat for a company
    Spec: test/features/character/the-core.pin.test.ts
    In: Character › The core's making
    Test: offers the same callings in every other country, its perks whole, to the peoples who have sat for a company

  Scenario: offers the whole catalog where the setting narrows nothing
    Spec: test/features/character/the-core.pin.test.ts
    In: Character › The core's making
    Test: offers the whole catalog where the setting narrows nothing

  Scenario: gives each calling offered its cell of the sheet, the mage first, the mystic's its fifth
    Spec: test/features/character/calling-figures.pin.test.ts
    In: Character › The callings' figures
    Test: gives each calling offered its cell of the sheet, the mage first, the mystic's its fifth

  Scenario: asks the calling as figures, each card its own, and the hold still takes it
    Spec: test/features/character/calling-figures.pin.test.ts
    In: Character › The callings' figures
    Test: asks the calling as figures, each card its own, and the hold still takes it

  Scenario: draws a calling's figure as the design system's, the sheet read as a mask
    Spec: test/features/character/calling-figures.pin.test.ts
    In: Character › The callings' figures
    Test: draws a calling's figure as the design system's, the sheet read as a mask

  Scenario: asks a press first, then holds, then the long hold that makes the life, never going back to a lighter
    Spec: test/features/interface/commit-grammar.pin.test.ts
    In: Interface › Creation teaches how a choice is committed
    Test: asks a press first, then holds, then the long hold that makes the life, never going back to a lighter

  Scenario: holds setting out three to five seconds, and says so
    Spec: test/features/interface/commit-grammar.pin.test.ts
    In: Interface › Creation teaches how a choice is committed
    Test: holds setting out three to five seconds, and says so

  Scenario: asks nowhere drawn what the life did before, nor its trade
    Spec: test/features/interface/commit-grammar.pin.test.ts
    In: Interface › Creation teaches how a choice is committed
    Test: asks nowhere drawn what the life did before, nor its trade

  Scenario: says the making's stages, setting out last, the done ones reached back to from the rail
    Spec: test/features/interface/creation-stages.pin.test.ts
    In: Interface › Creation's stages and the life made
    Test: says the making's stages, setting out last, the done ones reached back to from the rail

  Scenario: shows the life made as its own page will, ready at the step before setting out, and offers two acts there
    Spec: test/features/interface/creation-stages.pin.test.ts
    In: Interface › Creation's stages and the life made
    Test: shows the life made as its own page will, ready at the step before setting out, and offers two acts there

  Scenario: gathers the steps asked into phases, the steps not asked counted in none
    Spec: test/features/interface/creation-phases.pin.test.ts
    In: Interface › The phases of creation
    Test: gathers the steps asked into phases, the steps not asked counted in none

  Scenario: sets the calling's figure beside its phase once it is taken, and the rail draws it tiny
    Spec: test/features/interface/creation-phases.pin.test.ts
    In: Interface › The phases of creation
    Test: sets the calling's figure beside its phase once it is taken, and the rail draws it tiny

  Scenario: draws the rows as names alone and the wheel in their order, one card lit in both
    Spec: test/features/character/calling-instrument.pin.test.ts
    In: Character › The calling as an instrument
    Test: draws the rows as names alone and the wheel in their order, one card lit in both

  Scenario: once taken, stands for the life tiny in the rail
    Spec: test/features/character/calling-instrument.pin.test.ts
    In: Character › The calling as an instrument
    Test: once taken, stands for the life tiny in the rail

  Scenario: drifts for two seconds and more, eased in and out, never overshooting
    Spec: test/features/interface/sky-drift.pin.test.ts
    In: Interface › The sky floats
    Test: drifts for two seconds and more, eased in and out, never overshooting

  @OR-13366 @P2
  Scenario: draws a star as a star: a white-hot point and crisp fine points by its magnitude, no halo and no glow
    Spec: test/features/interface/sky-drift.pin.test.ts
    In: Interface › The sky floats
    Test: draws a star as a star: a white-hot point and crisp fine points by its magnitude, no halo and no glow
    Sources: OR-13366 (the owner, 28 December: "maybe you could improve the stars -- they're just orange circles,
      they could look much more like stars"; DR-534, asks/2026-12-28-the-star-passage.md)
    Status: closed (28 Dec): a star of the sky's instrument is a white-hot point with crisp fine points by its
      magnitude (none, four, or four and four shorter), its colour taken half way to white; no gradient, filter or
      halo in the instrument, as before

  Scenario: takes the one drift for every move of the sky: the lens, the ring's layers, the signs falling back
    Spec: test/features/interface/sky-drift.pin.test.ts
    In: Interface › The sky floats
    Test: takes the one drift for every move of the sky: the lens, the ring's layers, the signs falling back

  Scenario: drifts the canvas's far field and a turn settling by the same time and ease, from wherever they stand
    Spec: test/features/interface/sky-drift.pin.test.ts
    In: Interface › The sky floats
    Test: drifts the canvas's far field and a turn settling by the same time and ease, from wherever they stand

  Scenario: draws one night sky for every instrument that shows it: one catalogue, one projection, no glow
    Spec: test/features/interface/sky-drift.pin.test.ts
    In: Interface › The sky floats
    Test: draws one night sky for every instrument that shows it: one catalogue, one projection, no glow

  Scenario: cross-fades one who asks for less motion, the view going out and coming back changed, nothing sliding
    Spec: test/features/interface/sky-drift.pin.test.ts
    In: Interface › The sky floats
    Test: cross-fades one who asks for less motion, the view going out and coming back changed, nothing sliding

  Scenario: stands what is drawn of a sign at its anchor, not its field's middle
    Spec: test/features/interface/sky-drift.pin.test.ts
    In: Interface › The sky floats
    Test: stands what is drawn of a sign at its anchor, not its field's middle

  @OR-1211 @P1 @requirement
  Scenario: One path to a protagonist (the owner, 26 November
    Wanted: One path to a protagonist (the owner, 26 November: "the engine should be the only way to generate a
      character, and it always steps through the phases and steps (or else just hits 'random character' button, _but_
      notably that should produce a character the same way… and end up with a character who has eg perks")): the
      runner's and the CLI's `--as`, fixtures and specs that build a member by hand, and saved companies make
      protagonists outside CreationFlow, so they miss whatever the chain adds (a perk, today) | the owner, 26 November
    Status: open (26 Nov)
    How: acceptance: a census of the places that make a protagonist outside CreationFlow, held as a ratchet that only
      falls; `--as people/calling/Name` read as choices given to the flow, its defaults the rest
    When: M22-beta, Instruments

  @OR-123 @P1 @requirement
  Scenario: No Back in creation
    Wanted: No Back in creation: optional choices feel like an irreversible funnel (the owner, 19 November; OR-05's
      'creation's Back / Set out now words' was about their idiom, this about the way back itself)
    Status: met (30 Nov, play-1130): the engine's ways out (CreationPages.edges) drawn as rows, Back on every step past
      the first and on setting out's page, in every client; before: open (19 Nov)
    When: M22, lead
    Spec: test/features/interface/spectrum-making.pin.test.ts
    In: Interface › One More… on a step of the Spectrum's making
    Test: draws Back past the first step, from the engine's ways out, and none on the first

  @OR-153 @P1 @requirement
  Scenario: Perk selection as the last stage of character creation
    Wanted: Perk selection as the last stage of character creation: the owner, "I do think adding perk selection
      should be considered pretty important as a last stage in the character creation flow" (20 November); "Still no perks
      page during creation" (28 December, DR-383)
    Status: met (28 Dec, you-1228): asked last, after the name, in every country and the reference game too, which had
      asked none since the core of 28 November (OR-2090, "no perks": making.json offered an empty list); three rows and
      More… to a page, each with what it gives beside its name; what is taken stands on the character's page
    When: M22-beta, Game
    Spec: test/small/creation-perk.test.ts
    In: a perk chosen at creation
    Test: is asked in the reference game, four rows to a page, each saying what it changes, and is told on the page

  Scenario: The perk is asked of every life last of all, one of each of the five families, and the life's loadout beside them
    Spec: test/small/creation-perk.test.ts
    In: a perk chosen at creation
    Test: is asked of every life last of all, one of each of the five families, and the life's loadout beside them

  Scenario: A life's loadout is drawn by lot and asked beside the gifts, simple gear for a calling in cloth
    Spec: test/small/loadouts.test.ts
    In: a loadout at creation
    Test: is one row of the perk step beside the gifts, on its first page, the same for the same life
    Sources: DR-419 (the owner, 25 December). One of the nineteen is drawn for the life, by its country and its name;
      a mage, a monk or a mystic draws among the six with no armour heavier than cloth and no shield

  @OR-10995 @P3 @direction
  Scenario: The perks a life is offered follow from who it has been made
    Wanted: The perks offered at creation lead with those its calling, its life before and its sign bring (every life is
      offered the same five now, in one order), each family with more than one to choose, and each earning the lens it is
      named for (OR-1240) | the rest of OR-153, split 28 December
    Status: open (28 Dec)
    When: M23, Game

  @OR-1083 @P2 @direction
  Scenario: A feat or perk chosen at every level (the owner
    Wanted: A feat or perk chosen at every level (the owner: "you want to know feats and perks are chosen at every
      level as an incentive to level up"): a house rule over the SRD's cadence | the owner, 26 November (composition
      by contrast; doc/design/direction-2026-11-26-composition.md)
    Spec: test/features/character/a-perk-at-rest.pin.test.ts
    In: Character › A perk at rest
    Test: asks a perk again at the next level gained, one for every level
    Status: closed (24 Dec, triage-1224): every level gained gives a perk to choose (Advancement.train,
      src/rules/advancement.ts, which gives the owner's word of 1 December for it: "at least one perk per level"),
      asked as the place's four at the sheltered rest after it (OR-8123), and Orsino's feat at every fifth level
      beside it. The pin takes one member to the second level and the third: a perk is asked at each, the third
      level's from those not yet taken, and both are theirs after. No tabletop proof came first, as this row's How
      had it: the rule was asked for outright and built as a rules slice · before: open (26 Nov)
    How: a direction, proved on a tabletop first like the economy (OR-678), then as a rules slice the player meets at
      each level-up
    When: M22-beta, Game

  @OR-1273 @P2 @requirement
  Scenario: The sky instrument (the stars at birth) is jerky and not majestic
    Wanted: The sky instrument (the stars at birth) is jerky and not majestic: it wants slow, cool-blue movement of
      the suns in the background, and better handling of the constellations themselves (how they are drawn, picked and
      turned to) | The owner's playtest, 26 November, night
    Status: open (26 Nov)
    Note: 29 December, the owner again: "still seem jagged/slow/laggy. The sky should be a bit more impressive. The constellations still feel sub-par" (asks/2026-12-29-playtest.md, DR-546)
    When: M22-beta, Game

  @OR-2443 @P3 @direction
  Scenario: The mystic's other four disciplines, the 3.5 SRD psion's shaper (metacreativity), kineticist…
    Wanted: The mystic's other four disciplines, the 3.5 SRD psion's shaper (metacreativity), kineticist
      (psychokinesis), egoist (psychometabolism) and nomad (psychoportation): only the seer and the telepath are built
      | OR-2440's remainder, 29 November
    Status: open (29 Nov)
    How: acceptance: each a way at creation's specialty step with its power known and its skills, each power a catalog
      ability at a stated cost and a consequence later play reads, each pinned on a fragment
    When: M22-beta, Game

  @OR-2444 @P3 @direction
  Scenario: The psion's psicrystal, a feat that gives the mystic a crystal of its own mind (the 3.5 SRD's…
    Wanted: The psion's psicrystal, a feat that gives the mystic a crystal of its own mind (the 3.5 SRD's Psicrystal
      Affinity): not built | OR-2440's remainder, 29 November
    Status: open (29 Nov)
    How: acceptance: taken at a level's feat, a crystal carried that the rules read (a personality's bonus, a second
      pair of eyes), pinned on a fragment
    When: M22-beta, Game

  @OR-2445 @P3 @requirement
  Scenario: The mystic past the third level is not the SRD's
    Wanted: The mystic past the third level is not the SRD's: its points keep the third level's 11 (the SRD's table
      runs to 343), it knows no more powers than at the first, has no power of the second level or above, and the
      calling traits it takes at the fifth, ninth, thirteenth and seventeenth (fleet, diamond_body, slippery, veteran)
      only stand for the psion's higher powers | OR-2440's remainder, 29 November
    Status: open (29 Nov)
    How: acceptance: the SRD's power points and powers known by level to twenty in the game's rules, powers of the
      second level and above built as acts at their cost, the placeholder traits replaced, the handbook's progression
      and test/progression holding
    When: M22-beta, Game

  @OR-2446 @P3 @requirement
  Scenario: The telepath's Mindlink (a word with one who shares no tongue) has nothing to answer
    Wanted: The telepath's Mindlink (a word with one who shares no tongue) has nothing to answer: the world keeps no
      tongues, so everyone met shares the company's | OR-2440's remainder, 29 November
    Status: open (29 Nov)
    How: acceptance: tongues kept for the peoples and the beasts that have them, one who shares none met and spoken
      with through Mindlink for its point, pinned on a fragment; blocked on the world's tongues
    When: M22-beta, Game

  @OR-2448 @P3 @requirement
  Scenario: The character page's power points gauge (drawn where a member has points
    Wanted: The character page's power points gauge (drawn where a member has points: a mystic's) and the power rows'
      "1 power point" have not been looked at on a contact sheet: the worktree that built them had no assets/ |
      OR-2440's remainder, 29 November
    Status: open (29 Nov)
    How: acceptance: a contact sheet of a mystic's character page and a fight's hand at 1280 and 390, looked at page
      by page, its contrast held by the ratchet
    When: M22-beta, Game

  @OR-511 @P3 @direction
  Scenario: Creation's choices given weight
    Wanted: Creation's choices given weight: the painting shifting with the choice, portraits as framed cameos | the
      owner's second design opinion on the contact sheets, 24 Nov ("take with a grain of salt"), the coordinator's
      calls
    Status: open (24 Nov)
    When: M23, creation

  Scenario: is not offered to a warrior with no mystical life and no difficult choice
    Spec: test/features/character/a-card-to-begin.pin.test.ts
    In: Character › A card to begin with
    Test: is not offered to a warrior with no mystical life and no difficult choice

  Scenario: deals a mage three of the Major Arcana, face down, and Set the cards aside
    Spec: test/features/character/a-card-to-begin.pin.test.ts
    In: Character › A card to begin with
    Test: deals a mage three of the Major Arcana, face down, and Set the cards aside

  Scenario: deals the same life the same three
    Spec: test/features/character/a-card-to-begin.pin.test.ts
    In: Character › A card to begin with
    Test: deals the same life the same three

  Scenario: turns a card over at a press: its numeral, its painting and its gift and drawback, plainly
    Spec: test/features/character/a-card-to-begin.pin.test.ts
    In: Character › A card to begin with
    Test: turns a card over at a press: its numeral, its painting and its gift and drawback, plainly

  Scenario: deals a necromancer a darker card besides, and says which choice drew it
    Spec: test/features/character/a-card-to-begin.pin.test.ts
    In: Character › A card to begin with
    Test: deals a necromancer a darker card besides, and says which choice drew it

  Scenario: says a difficult choice on its entry before it is chosen
    Spec: test/features/character/a-card-to-begin.pin.test.ts
    In: Character › A card to begin with
    Test: says a difficult choice on its entry before it is chosen

  Scenario: takes a card by its hold, or sets them aside; and a card no longer dealt is let go
    Spec: test/features/character/a-card-to-begin.pin.test.ts
    In: Character › A card to begin with
    Test: takes a card by its hold, or sets them aside; and a card no longer dealt is let go

  Scenario: reads a magical trade where the life before is asked
    Spec: test/features/character/a-card-to-begin.pin.test.ts
    In: Character › A card to begin with
    Test: reads a magical trade where the life before is asked

  Scenario: is not asked where the setting deals no card
    Spec: test/features/character/a-card-to-begin.pin.test.ts
    In: Character › A card to begin with
    Test: is not asked where the setting deals no card

  Scenario: sets out carrying the card chosen, worn
    Spec: test/features/character/a-card-to-begin.pin.test.ts
    In: Character › A card to begin with
    Test: sets out carrying the card chosen, worn

  @OR-6233 @P2 @requirement
  Scenario: A constrained start is not yet a difficult choice at the making
    Wanted: A constrained start is not yet a difficult choice at the making: the design's fourth difficult choice
      (the perks' design, perkdesign-1201, the Major Arcana: the Condemned, the Accursed and the rest) has no
      catalog entry for CardDraw to read, as no constrained start is built (OR-6084). Wanted: each constrained
      start's entry carries `difficult`, read by CardDraw.difficult beside the people, the standing, the way, the
      kind of life, the trade and the perk | the tarot-1201 builder, 1 December
    Status: open (1 Dec)
    How: blocked by OR-6084; a field on the start's entry and one line of CardDraw.difficult
    When: M22-beta, Game

  @OR-6234 @P2 @requirement
  Scenario: The trade-off majors taken at creation are not yet difficult choices
    Wanted: The trade-off majors taken at creation are not yet difficult choices: the design's third (Lean Years,
      Heavy-Footed, Burning Bright, Unlettered Cunning, Reckless, Lone Wolf) are perkmap-1201's, not on main, and no
      creation perk on main is a trade-off. CardDraw reads a perk's `difficult` already (Creation.catalog's perks,
      from the trait). Wanted: once the trade-off majors land, each carries `difficult` and is offered at the making,
      and a spec proves its life is dealt a darker card | the tarot-1201 builder, 1 December
    Status: open (1 Dec)
    How: after perkmap-1201 lands: the field on each trade-off trait, and a case in test/features/character/a-card-to-begin
    When: M22-beta, Game

  @OR-2586 @P3 @direction
  Scenario: The book does not grow
    Wanted: The book does not grow: one slot to a tier, every tier open from the first, and only cards are charms; the
      owner's notes would have the book grow with station (commoner, yeoman, landholder, hero), columns unlocked,
      charms of every kind, micro-perks everywhere | the owner, 27 and 29 November (notes on the book and charms; the
      arcana)
    Status: open (29 Nov)
    How: a direction for the book after its first proof
    When: M22-beta, Game

  Scenario: is paged by the engine: four or fewer at once, else three and More…, the chosen card's page first
    Spec: test/small/creation-pages.test.ts
    In: a step of making a life
    Test: is paged by the engine: four or fewer at once, else three and More…, the chosen card's page first

  Scenario: turns its page as the engine holds it, and lets it go when the step changes
    Spec: test/small/creation-pages.test.ts
    In: a step of making a life
    Test: turns its page as the engine holds it, and lets it go when the step changes

  Scenario: says its ways out, each with its act
    Spec: test/small/creation-pages.test.ts
    In: a step of making a life
    Test: says its ways out, each with its act

  @OR-2841 @P3 @requirement
  Scenario: The terminal pages creation's cards its own way
    Wanted: The terminal shows a step's cards four at a time with the rest under more (TerminalCreation.asked), apart
      from the engine's page of them (CreationStep.page, CreationPages, OR-2411): the terminal to list the engine's page
      and turn it by the engine's page choice, as the page's clients do | split from OR-2411 (arch2-1129, 29 Nov)
    Status: open (29 Nov)
    When: M22-beta, Instruments

  Scenario: has three sizes, each a whole fraction of its cell, and its rules the same on the page and in the book
    Spec: test/features/character/calling-figure-mark.pin.test.ts
    In: Character › A calling's figure, the design system's
    Test: has three sizes, each a whole fraction of its cell, and its rules the same on the page and in the book

  Scenario: stands nowhere on the calling's own step, whose wheel is the owner's emblems
    Spec: test/features/character/calling-figure-mark.pin.test.ts
    In: Character › A calling's figure, the design system's
    Test: stands nowhere on the calling's own step, whose wheel is the owner's emblems

  Scenario: stands at its icon size by the calling's name on its page in the book and in the review
    Spec: test/features/character/calling-figure-mark.pin.test.ts
    In: Character › A calling's figure, the design system's
    Test: stands at its icon size by the calling's name on its page in the book and in the review

  Scenario: stands at its icon size by each offered calling's name in the encyclopedia, and in a row on its card
    Spec: test/features/character/calling-figure-mark.pin.test.ts
    In: Character › A calling's figure, the design system's
    Test: stands at its icon size by each offered calling's name in the encyclopedia, and in a row on its card

  Scenario: gives every calling offered its statbox, levels, definition, place among folk and ways
    Spec: test/features/character/calling-pages.pin.test.ts
    In: Character › Each calling's page, a page deep
    Test: gives every calling offered its statbox, levels, definition, place among folk and ways

  Scenario: opens in creation's book as its page, read from its figure: statbox, levels, account and ways
    Spec: test/features/character/calling-pages.pin.test.ts
    In: Character › Each calling's page, a page deep
    Test: opens in creation's book as its page, read from its figure: statbox, levels, account and ways

  Scenario: is the Callings chapter of the encyclopedia, each a page: its statbox, its levels, its account
    Spec: test/features/character/calling-pages.pin.test.ts
    In: Character › Each calling's page, a page deep
    Test: is the Callings chapter of the encyclopedia, each a page: its statbox, its levels, its account

  @OR-2900 @P3 @requirement
  Scenario: The Spectrum's making reads a calling's page as the painted page's book does
    Wanted: The Spectrum's making reads a calling's page as the painted page's book does: on mono a calling read at a
      press (its figure's tap) opens its page a page deep (its statbox, levels, account and ways), on spec the
      calling's step is rows alone and its page is reached only from the title's book link (BookPages); the calling
      read at the making as the engine's page (the step's card carries the same CreationEntry), drawn by both
    Status: open (29 Nov)
    How: the step's card entry drawn by ZxCreation as ZxPages.book draws a calling's leaf, once OR-2411 gives the
      step its question; or the making's read a page of BookPages, opened and closed by the engine
    Sources: callport-1129, porting OR-2513 onto main (29 Nov)
    When: M22-beta, Game

  @OR-3193 @P2 @requirement
  Scenario: The sky's drift measured for its frames in a browser
    Wanted: The sky's drift between constellations measured in a browser for its frames (dropped frames, the drift's
      time), so that a slow float is also a smooth one (split from OR-96, 29 November: its jaggedness, never measured)
    Status: open (29 Nov)
    How: a frame-timing probe on test/sky-drift-browser's drift, its dropped frames counted on the nightly's browser
      lane
    Sources: OR-96's remainder, 29 November (map-1129)
    When: M22-beta, Game

  @OR-4003 @P3 @direction
  Scenario: One unusual gift per sign, a global effect and not a stat bump
    Wanted: One unusual gift per sign, a global effect and not a stat bump (the owner's play, 18 November)
    Status: open (29 Nov)
    Sources: the owner (as cited); re-heard by the asks audit of 29 Nov from the bankrupt batch, where it was OR-118
      (doc/architecture/record.md)
    When: re-heard, 29 Nov

  Scenario: tells the one chosen in creation from the one considered, whether or not the keys are on it
    Spec: test/features/interface/type-and-affordance.pin.test.ts
    In: Interface › Type and affordance on the paper
    Test: tells the one chosen in creation from the one considered, whether or not the keys are on it

  Scenario: changes a companion by the engine's rows, each naming what it changes and to what, and no select
    Spec: test/features/interface/type-and-affordance.pin.test.ts
    In: Interface › Type and affordance on the paper
    Test: changes a companion by the engine's rows, each naming what it changes and to what, and no select

  @OR-6084 @P3 @direction
  Scenario: Constrained starts as perks taken at creation
    Wanted: Constrained starts as perks taken at creation: the Gladiator (the encounter laboratory's first fixture),
      Condemned, Anchorite, Royal Hostage, Accursed, Dreambound, Last Survivor and Unborn King, each a module in a
      standing's form with its acts refused or forced, its clock, its exceptional possibility and a way to change the
      constraint by an act; each paired with a standing as its own story | the perk design, 1 December
      (doc/design/direction-2026-12-01-perks.md (archived: docs-prune-2026-12-28))
    Status: open (1 Dec)
    How: a direction; the Gladiator first, after the encounter laboratory (the owner's order: content first);
      acceptance per start: a fragment where its constraint refuses an act and its way out lifts it
    When: M23, Game

  @OR-7708 @P2 @requirement
  Scenario: The callings' names fade in beneath their emblems, with no harsh black on parchment
    Spec: test/small/callings-fade.test.ts
    In: The callings fade
    Test: names the front emblem in the emblem's ink, fading in slowly from nothing, never the folio's black

  @OR-7766 @P2 @direction
  Scenario: The embers become the sky's stars, and embers again
    Wanted: On the sky instrument the embers cleanly become stars or dust, tilting all to blue, then become embers again
      on the next page or instrument | the owner, 6 December (asks/2026-12-06-studio-stab-embers.md (archived: docs-decisions-2026-12-28))
    Status: open (7 Dec, register-1207)
    How: after the sky's centring (5ff14316d)
    Note: 29 December, the owner again: "One idea was for the stars to form _from_ the embers" (asks/2026-12-29-playtest.md, DR-546)
    When: M22-beta, Game

  @OR-7938 @P1 @requirement
  Scenario: Aristocrats and princes have no calling
    Wanted: Nobility itself is their calling: an aristocrat or a prince does not choose a heroic class | the owner, 6
      December
    Status: open (7 Dec)
    When: M22-beta, Game

  @OR-7939 @P2 @requirement
  Scenario: The mystic's emblem reworked
    Spec: test/features/character/calling-emblems.pin.test.ts
    In: Character › The callings' emblems
    Test: gives each name its own cell of the owner's sheet: the monk the beads and lotus, the commoner the pack
    Status: closed (9 Dec, glint-1214): the sheet follows the class portraits for ancestries (the owner, 9 December:
      fighter, mage, priest; thief, bard, ranger; mystic, commoner, aristocrat), and its eighth cell, the commoner's
      pack, staff and lantern, had been cut as the mystic's. The owner, the same day: "the mystic actually isn't in our
      class list! ... the monk/mystic should maybe just be the same class"; the lead's call, one calling, the monk,
      drawn by the seventh cell (beads and lotus). Both registries (making.json, emblems.json) name the cells so, the
      eighth is commoner.webp (the cutter's --check holds it), and the mystic draws no emblem
    When: M22-beta, Game

  @OR-8121 @P3 @requirement
  Scenario: The standings' cards draw their emblems
    Wanted: The commoner's and the aristocrat's emblems (the callings' sheet, cells 8 and 9: commoner.webp, noble.webp)
      drawn on the standing step's cards, as the calling step draws its own; the standing step is rows and its catalog
      carries no art, so it is more than a line's wiring | the lead, 9 December
    Status: open (9 Dec)
    When: M22-beta, Game

  Scenario: are executable, as the catalog generates them
    Spec: test/features/character/lineage-gifts.pin.test.ts
    In: Character › Lineage gifts that do what they say
    Test: are executable, as the catalog generates them

  Scenario: is said plainly where its modifiers are told
    Spec: test/features/character/lineage-gifts.pin.test.ts
    In: Character › Lineage gifts that do what they say
    Test: is said plainly where its modifiers are told

  Scenario: hints the emblems as the calling's instrument, on the folio, every calling offered by its picture, all at once
    Spec: test/features/character/calling-instrument.pin.test.ts
    In: Character › The calling as an instrument
    Test: hints the emblems as the calling's instrument, on the folio, every calling offered by its picture, all at
      once

  Scenario: turns the shorter way round
    Spec: test/features/character/calling-instrument.pin.test.ts
    In: Character › The calling as an instrument
    Test: turns the shorter way round

  Scenario: notes the calling attended to, from the encyclopedia, and keeps the last where none is found
    Spec: test/features/character/calling-instrument.pin.test.ts
    In: Character › The calling as an instrument
    Test: notes the calling attended to, from the encyclopedia, and keeps the last where none is found

  Scenario: goes from one sign drawn up to another drawn back and in again, the one it goes to always nearer its place
    Spec: test/features/interface/sky-drift.pin.test.ts
    In: Interface › The sky floats
    Test: goes from one sign drawn up to another drawn back and in again, the one it goes to always nearer its place

  Scenario: lays each depth of the sky as a strip drawn once, drawn again only past its margin
    Spec: test/features/interface/sky-drift.pin.test.ts
    In: Interface › The sky floats
    Test: lays each depth of the sky as a strip drawn once, drawn again only past its margin

  @OR-8124 @P2 @requirement
  Scenario: The character's past told in play, asked by the people met
    Wanted: Very little of the character is defined in play; creation asks it all up front. The owner, 9 December: "the
      idea was we can skip a lot of character setup if there are situations where companions ask you questions about
      your past". Decided (the lead): what creation asks about the past (origin, reason for coming, standing, a bond) is
      asked by people in play at moments where it matters, and the answer is written to the world as the character's
      own fact; creation keeps only what the first fight needs (calling, ancestry, name). The oubliette is the first
      case: Wenna in the pit asks why you are there, and the answer is the reason ({reason}). Acceptance: a reference life
      made with no reason asked at creation is asked it by Wenna, and later play reads the answer | the owner,
      9 December (asks/2026-12-09-loose-not-a-game.md (archived: docs-decisions-2026-12-28))
    Status: open (9 Dec)

  Scenario: gives each name its own cell of the owner's sheet: the monk the beads and lotus, the commoner the pack
    Spec: test/features/character/calling-emblems.pin.test.ts
    In: Character › The callings' emblems
    Test: gives each name its own cell of the owner's sheet: the monk the beads and lotus, the commoner the pack

  @OR-8188 @P2 @requirement
  Scenario: The tarot cards drawn as cards: their image, a black rounded border, a slight motion
    Spec: test/small/card-faces.test.ts
    In: the cards' faces
    Test: are drawn by the one treatment wherever a card shows
    Wanted: A card treatment for the tarot cards (the arcana): the card's own image brought to the page where today none is; a black border with rounded corners; a slight three-dimensional motion on hover or tilt that moves no row and no words, and never flashes (test/small/no-flash); one treatment wherever a card is drawn (creation, the character page, an item's focus). Acceptance: a contact sheet at 1280 and 390 of a card in creation and on the character page, held by its contrast ratchet | the owner, 10 December (asks/2026-12-10-character-page.md (archived: docs-decisions-2026-12-28))
    Status: closed (12 Dec, cards-1219): every card's own face (the old master's, cropped as a card; the black cards' pixel art, crisp) in one card frame, a black border and rounded corners, a slight tilt that moves no row nor words and none under reduced motion; opened whole to its painting, full screen (CardWhole); the contact sheet at 1280 and 390 looked at
    When: M22-beta, Game

  @OR-8178 @P2 @requirement
  Scenario: Starting gear specific to calling and profession, each piece read by something
    Wanted: A scribe begins with quills and ink, a herb-wife with a knife and twine, each calling and profession with the tools its work names, and each tool read by an act or a check (a tool that helps nothing is a prop). Acceptance: a census of every starting kit, no piece unread | the owner, 10 December (asks/2026-12-10-character-page.md (archived: docs-decisions-2026-12-28))
    Status: open (10 Dec)
    When: M22-beta, Game

  @OR-8179 @P2 @requirement
  Scenario: The lesser arcana: seven cards from the old masters, a quality for carrying each
    Wanted: Spring, Summer and Autumn (with the black Winter, the four seasons), Faith, Hope and Time, each an old master's
      painting of the corpus cropped to a card; carried, a quality one higher, worn in the charm slot two (Spring charisma,
      Summer strength, Autumn dexterity, Faith wisdom, Hope constitution, Time intelligence); found, never bought, on the
      reference dungeon's and the woods' treasure tables (Deem). Acceptance: a fragment where carrying each raises its
      quality and wearing it raises it more, and the tables' census holds each card | the owner, 10 December
      (asks/2026-12-10-character-page.md (archived: docs-decisions-2026-12-28))
    Spec: test/small/lesser-arcana.test.ts
    In: the lesser arcana
    Test: raise their quality by two worn and by one carried
    Status: closed (28 Dec, sweep2-1228): test/small/lesser-arcana, each card raising its quality by one carried and
      two worn; the cards found as each is given (OR-10372). Was: open (11 Dec); 12 Dec, built and landed (arcana-1219,
      batch5: test/small/lesser-arcana; Hope given by Lambert's brother, Time by Garrick Thorne, Autumn in the grand
      tier); Spring, Summer and Faith wait for the quests that give them
    When: M22-beta, World

  @OR-10372 @P3 @requirement
  Scenario: Spring, Summer and Faith given by the quests that find them
    Wanted: Three of the lesser arcana are in no table and given by no one yet: Spring, Summer and Faith each found by a
      quest, as Hope is given by Lambert's brother and Time by Garrick Thorne (split from OR-8179, 28 December)
    Status: open (28 Dec)
    When: M22-beta, World

  @OR-8194 @P3 @requirement
  Scenario: A deck of multiplicity made by a mage from eleven cards of different names
    Wanted: A mage holding eleven cards of different names (the arcana, black, major or lesser) may make a deck of multiplicity from them, the cards spent; the deck's use (Orsino's item:deck_of_multiplicity, represented and not executable) made playable as a proof slice. Acceptance: a fragment where a mage with eleven named cards makes the deck and draws from it, and one with ten cannot | the owner, 11 December (asks/2026-12-10-character-page.md (archived: docs-decisions-2026-12-28))
    Status: open (11 Dec)
    When: M22-beta, Game

  @OR-8195 @P3 @requirement
  Scenario: The cartomancer perk: a build start that begins with a deck of multiplicity
    Wanted: Perks as fast-tracks to build starts, each testing a part of the game from the start, as the aristocrat begins with the coin to buy anything: the cartomancer (background:cartomancer exists) begins holding a deck of multiplicity (OR-8194). Acceptance: a life begun with the perk holds the deck and can draw from it on its first day | the owner, 11 December (asks/2026-12-10-character-page.md (archived: docs-decisions-2026-12-28))
    Status: open (11 Dec)
    When: M22-beta, Game

  @OR-8352 @P2 @requirement
  Scenario: A map through the professions: every profession placed in the occupation algebra
    Wanted: Each of the 383 professions a root of the occupation algebra or reached from the roots (116 named by its
      rules today, 267 unplaced), with depth and lineages; the unplaced census a ratchet that only falls; a generated
      page (doc/architecture/profession-map.md) drawing roots, generations and kinds; the 172 occupations Kyrie lacks
      listed as candidates for professions and backgrounds. Acceptance: the census at zero unplaced or each with its
      reason; the page generated by bootstrap | the owner, 12 December (asks/2026-12-12-combination-algebra.md (archived: docs-decisions-2026-12-28);
      doc/design/combination-algebra-2026-12-12.md (archived: docs-prune-2026-12-28))
    Status: open (12 Dec)
    When: M23, World

  @OR-8355 @P3 @direction
  Scenario: Character aspects by combination: a person as a point with neighbours
    Wanted: Origins, the graded features and the sixteen roles read as combinations (a counselor who is a mastermind is
      a spymaster), so a character's paths onward are the algebra's neighbours and growth follows its edges; the arcane
      ladder's "profession algebra carried to its end" made real. Acceptance: a drawn person's two aspects combined into
      a third that talk reads | the owner, 12 December (asks/2026-12-12-combination-algebra.md (archived: docs-decisions-2026-12-28);
      doc/design/combination-algebra-2026-12-12.md (archived: docs-prune-2026-12-28))
    Status: open (12 Dec)
    When: M24, World

  @OR-8361 @P1 @requirement
  Scenario: A caster's kit: a mage begins with one worn minor item
    Wanted: At creation a mage takes one worn minor item drawn by the life's seed from a short table of existing wonders
      (a ring of minor protection, a cloak of resistance and their like), the survivability the SRD's hit points take
      away (srd-b-1224: a first-level mage's median 4 hit points, felled by the woods' wolves 10 in 12 with a
      companion). A balance change to every mage's first hour, landed in its own round. Acceptance: the world gate read
      before and after (callings felled on careful play 0); the mage leaves depth 0 on her careful expeditions | the
      owner, 12 December (asks/2026-12-12-caster-sets.md (archived: docs-decisions-2026-12-28);
      doc/design/caster-sets-2026-12-12.md (archived: docs-prune-2026-12-28))
    Status: open (12 Dec)
    When: M22-beta, Game

  @OR-8365 @P3 @direction
  Scenario: The Heirlooms gift: two or three starting items rolled, generated by make
    Wanted: A perk (a build start testing the items part of the game) rolling two or three starting items on a richer
      table, one possibly a set's piece; minor items generated from Deem tables of bases × enchantments × makes (elven,
      dwarven, eastern, arcane), true uniques authored; the Pouch of Marvels as the procedural showcase (twelve kinds of
      six, 1d20+10 draws, then gone to another hoard the world places). Acceptance: a life with the gift begins with
      what it rolled; a census of generated items by make | the owner, 12 December (asks/2026-12-12-caster-sets.md (archived: docs-decisions-2026-12-28);
      doc/design/caster-sets-2026-12-12.md (archived: docs-prune-2026-12-28))
    Status: open (12 Dec)
    When: M24, Game

  @OR-8368 @P1 @requirement
  Scenario: Creation snappy: no instrument still moving when its page is left
    Wanted: The sky's turn and zoom and the callings' carousel settle before their hold completes (or the hold the ultra-long press where the instrument needs the time); every transition snappy, elegant and refined; the cosmos majestic, its motion designed, not defaulted. Acceptance: no animation of a step running when the next page draws (a browser spec at the commit); the sky and the carousel looked at on contact sheets in motion | the owner's playtest, 12 December, night (asks/2026-12-12-playtest-night.md (archived: docs-decisions-2026-12-28))
    Status: open (12 Dec)
    When: M22-beta, Game

  @OR-8369 @P1 @requirement
  Scenario: Creation's step marker apart from the page's title, without rules under it
    Wanted: The step (its pip and word) set apart from the title it overlaps, with its own space above the hero; the horizontal lines under the current step removed (the pip and the word already say it). Acceptance: the geometry census reads no overlap between the step and the title at 1280, 820 and 390 | the owner's playtest, 12 December, night (asks/2026-12-12-playtest-night.md (archived: docs-decisions-2026-12-28))
    Spec: test/small/creation-step-apart.test.ts
    In: creation's step marker
    Test: stands at the safe top, the pages begun lower by its room
    Status: closed (13 Dec): the marker at the safe zone's top and creation's pages begun 18 px lower (.composed's
      --page-top), its rule under the step gone; the make walk at 1280, 820 and 390: the marker on its own line over
      the title, no breach of the frame (the 820 ancestry cards, which had grown a second line up over how a choice is
      made, now one line)
    When: M22-beta, Game

  @OR-8370 @P1 @requirement
  Scenario: The standing's page says what is being chosen: its levels, and the sociology behind them
    Wanted: The page lays out what a standing is and what its levels mean (commoner, yeoman, landholder and so on: what each owns, owes and may do), with the country's demographics and sociology (how many are born to each, who rules whom), chosen by a held row among the four, never a confirming row beside them (OR-8367). Acceptance: a cold reader can say what they picked and what it changes | the owner's playtest, 12 December, night (asks/2026-12-12-playtest-night.md (archived: docs-decisions-2026-12-28))
    Status: open (12 Dec)
    When: M22-beta, Game

  @OR-8371 @P1 @requirement
  Scenario: The calling's note one paragraph, no page in creation scrolled
    Wanted: The calling's encyclopedia note without its little headers ("who becomes one", "where they gather"), its content one compact paragraph; no page of creation (or any page, on any client) needing a scroll at 1280, 820 or 390. Acceptance: a census of pages whose content exceeds the frame, held to zero for creation | the owner's playtest, 12 December, night (asks/2026-12-12-playtest-night.md (archived: docs-decisions-2026-12-28))
    Spec: test/features/character/calling-instrument.pin.test.ts
    In: Character › The calling as an instrument
    Test: notes the calling attended to, from the encyclopedia, and keeps the last where none is found
    Status: closed (13 Dec): creation's calling note its six and its account's first paragraph, without heads, lines
      or levels (the encyclopedia's own page keeps them all); the make walk at 1280, 820 and 390: the note whole in
      the frame, on a phone two lines ended; the census of pages past the frame split to OR-8426
    When: M22-beta, Game

  @OR-8378 @P1 @requirement
  Scenario: Creation measured by its presses, and a proposed character to begin from
    Wanted: The presses creation takes (taps, holds, long holds) counted on the reference walk and held by a ratchet that only falls; creation able to begin by proposing a whole character, its details shown and each changeable, unlike a cold start which shows none. Acceptance: the census in test/small; the proposed character taken in one press | the owner's playtest, 12 December, night, second (asks/2026-12-12-playtest-night-2.md (archived: docs-decisions-2026-12-28))
    Spec: test/small/creation-presses.test.ts
    In: the presses creation takes
    Test: are no more than the count kept, each step taken by its own press
    Status: closed (13 Dec): the reference walk's presses counted (CreationPresses) and held by ratchets.json's
      creation.presses: nine, a tap, seven holds and the long hold that makes the life; the proposed character to
      begin from split to OR-8427
    When: M22-beta, Game

  @OR-13511 @P2 @requirement
  Scenario: Setting out shows the whole likeness, cut out on the page's own dark, and explains itself
    Wanted: The last page of the making has the portrait in a black field of its own, and a line of hints that
      changes with what the hand is over. The likeness stands at the page's full height, cut out, on the cosmic
      ground, there and on the character's page (one composition, HeroPage); the line of hints is gone, and each
      figure says what it is in its own words. At 1280 and at 390, nothing on the page is told by hovering alone |
      the owner, 29 December (asks/2026-12-29-playtest.md, DR-546)
    Spec: test/small/hero-page.test.ts
    In: the hero page
    Test: explains itself at rest: every figure with its own words under it, and nothing kept for a hand
    Status: closed (29 Dec, talk-figure-1229 and hero-pages-1229): the likeness stands cut out at the page's full height
      by the measure a talk sets it by. The line of hints is gone. Under the hit points, the armour class and what is in
      hand stand a few words of what each means; a sentence says what their best and their least attributes are for;
      and what they are at heart is followed by what it lets them do. The perk their life began with is told on the
      sheet, where it had been told nowhere. Looked at in photographs at 1280, 820 and 390
    When: M22-beta, Game

  @OR-13513 @P2 @requirement
  Scenario: What somebody is like is said in words worth reading, of a list long enough not to repeat
    Wanted: The little descriptions of a new character read strangely. The list is read whole, what is odd or empty
      in it goes, and it is widened by several kinds: what they do with their hands, keep, fear, will not do, and
      are known for. Acceptance: of a hundred characters drawn, no line is met more than three times, and a reader
      who is shown twenty finds none strange | the owner, 29 December (asks/2026-12-29-playtest.md, DR-546)
    Status: open (29 Dec)
    When: M22-beta, Game

  @OR-8424 @P1 @requirement
  Scenario: The sky and the carousel precise in their interaction
    Wanted: The sky (birth signs) and the callings' carousel do not yet feel precision engineered: what a press, a drag, a key and a hold each do on them, what answers under the hand, and how a choice is read and taken, designed as an instrument's controls are, not defaulted. Beside OR-8368 (their motion settled before their page is left). Acceptance: each instrument's interactions written down (press, drag, keys, hold, the answer each gets), built to it, and looked at in motion on contact sheets at 1280 and 390 | the owner's playtest, 13 December, morning (asks/2026-12-13-playtest-morning.md (archived: docs-decisions-2026-12-28))
    Status: open (13 Dec)
    When: M22-beta, Game

  @OR-8426 @P1 @requirement
  Scenario: No page of creation needs a scroll, by a census that only falls
    Wanted: A census of pages whose content runs past the frame (a slot's scrollHeight over its clientHeight, or content cut by its box), read on the contact sheets' walks at 1280, 820 and 390, held by a ratchet that only falls and at zero for creation. Split from OR-8371 (its calling note closed 13 December) | the owner's playtest, 12 December, night (asks/2026-12-12-playtest-night.md (archived: docs-decisions-2026-12-28))
    Status: open (13 Dec)
    When: M22-beta, Instruments

  @OR-8427 @P1 @requirement
  Scenario: Creation begins by proposing a whole character, each detail shown and changeable
    Wanted: Creation able to begin from a proposed character: the life drawn whole (people, sign, calling, before, trade, perk, name), its details shown and each changeable by going to its step, taken by the long hold alone, unlike a cold start which shows none. Its fall is held by creation.presses (OR-8378: nine on the reference walk). Acceptance: the proposed life set out in two presses or fewer; the census's count falls | the owner's playtest, 12 December, night (asks/2026-12-12-playtest-night-2.md (archived: docs-decisions-2026-12-28))
    Status: open (13 Dec): the external design review of 24 December asks to go back to any step from the
      phases (asks/2026-12-17-design-review.md), which this row's changeable details give
    When: M22-beta, Game

  @OR-9800 @P2 @requirement
  Scenario: Every page of creation has an instrument of its own
    Wanted: "Aim for an instrument on EVERY creation page" (the owner, 2 December): the sign has its sky, the calling
      its wheel and the card its spread, while standing, specialty, learning, the perk, the name and setting out are a
      title, a list and a note on black, alike at a glance (the external design review of 24 December: "05–18 are
      nearly indistinguishable at thumbnail scale"). Each step drawn by an instrument the engine hints, mundane first
      (the standings' emblems, OR-8121; the schools' figures; the perk's glyph large; a name written), on the dark glass,
      no parchment, no words in a hue, no light behind. Acceptance: the make walk at 1920x1440 and 390x844, each step a
      silhouette of its own at thumbnail size, looked at page by page | the external design review of 24 December
      (asks/2026-12-17-design-review.md), on the owner's direction of 2 December
    Status: open (24 Dec)
    When: M22-beta, Game

  @OR-8633 @P2 @requirement
  Scenario: Setting out shows the character sheet as it will be
    Wanted: Creation's last page, setting out, has for its instrument a replica of the character's sheet as play will
      show it (calling, qualities, kit, purse, sign), read before the life is begun | the owner, 15 December (asks/2026-12-15-tethys-company-rail.md (archived: docs-decisions-2026-12-28))
    Note: asked again, 28 December: "make the 'commit' a bit clearer on the character … the character sheet as a
      component render most of its elements here …, as the 'commit to character' instrument"; and before it "a few more
      pages of discussion about your character; maybe there's one with an instrument that tells more about who you are,
      where you're from", at a cost in clicks the owner names | the owner (asks/2026-12-23-first-hex.md). After m22:
      BRIEF.md §11.4 asks that a custom character can be made and played, which it can
    Spec: test/set-out-ready.test.ts
    In: a life made by the engine, set out on
    Test: shows the life whole before setting out, the one the country then begins with
    Status: closed (28 Dec): the life made, on the page play shows it on (DR-377): its likeness, its six attributes, its
      hit points, armour and weapon, its sign, its trade and its perk, the very life that sets out, held by
      test/set-out-ready.test.ts; its purse and its pack stay on the sheet, by the owner's word that they do not belong
      on the display page. The pages of discussion before it are OR-10933
    When: M22-beta, Game

  @OR-10933 @P3 @direction
  Scenario: A page or two of creation about who you are and where you are from
    Wanted: "a few more pages of discussion about your character; maybe there's one with an instrument that tells more
      about who you are, where you're from", at a cost in clicks the owner names; split from OR-8633 as the last page
      became the hero's own | the owner (asks/2026-12-23-first-hex.md)
    Status: open (28 Dec)
    When: M22-gamma, Game

  @OR-8674 @P2 @requirement
  Scenario: A world without a names table names an unnamed protagonist of its own
    Wanted: a protagonist set out with no name in a world that has no names table (an authored world such as Tethys;
      only a generated country's setting carries names) is named Wenna, a Westernesse name, by the generic player
      (CreationDefaults.named's last resort). The setting names its own last resort, or creation asks again for a name
      | the lead, 16 December, reading the owner's question of what else is hard-coded
    Status: open (16 Dec)
    When: M22-beta, Game

  @OR-10100 @P2 @requirement
  Scenario: Professions differ from one another
    Wanted: A background (a profession: a trade of a kind of life) is more than its kind's skill and its qualities:
      professions specialised and told apart from one another, each with something its own ("professions need a lot
      more specialization/differentiation") | the owner, 24 December (asks/2026-12-17-encyclopedia-design.md; split
      from OR-9991)
    Status: open (25 Dec)
    When: M22-beta, Game

  @OR-11090 @P3 @direction
  Scenario: A commoner begins with ordinary scores, so that a standing means something
    Wanted: A commoner's and an aristocrat's scores come out at the elite array's total as a hero's do (71 and 69 against
      71; the SRD's standard array 63): a people's and a past trade's additions lift 3d6 to it. Acceptance: the standard
      array's total for a life that is not a hero's, its fights and its first hour read for each calling before it is
      kept | the owner, 28 December: "Maybe starting bonuses shouldn't be so strong? (They all come out looking like
      elite stats now?)" (asks/2026-12-24-playtest-fights-pages.md)
    Status: open (28 Dec): after OR-11016 and the first dungeons' foes, which move a warrior more
    When: M22-beta, Game

  @OR-11091 @P2 @requirement
  Scenario: The character's pages are parted by what each is for
    Wanted: "each backstage page one function": the character to be read, gear, growth, and cards (each card in its
      place, laid there by an act the engine offers, dragging only a second way to it); no page with two of these, and
      "Your character" and "Yourself" never side by side | the owner, 28 December
      (asks/2026-12-24-playtest-fights-pages.md; DR-389)
    Status: open (28 Dec)
    How: the gear page is proved in test/small/sheet-menu.test.ts. It opens the pack, reads a thing, turns to
      another member's pack and recovers after a thing goes. Growth opens its own development page. Card placement remains open.
    When: M22-beta, Game

  @OR-10937 @P1 @requirement
  Scenario: A mage sets out with a good set of spells, and choosing them is only for whoever asks to
    Wanted: Creation stops at no page of spells: a set that serves the first day is given and seen on the character's page,
      and a row there opens the choice in the frame's own rows, never a modal nor a page all must pass | the owner's play,
      28 December ("largely miserable … only an option if you want to customize"; asks/2026-12-23-playtest-you-and-aside.md, DR-383)
    Status: met (28 Dec, you-1228): creation asks no step of them; each of the eight schools and the twelve gods sets out
      with a blow to strike, a guard and a spell of use outside a fight, one at least of its own art (FirstHand; an
      abjurer had had three wards and no attack, an evoker three attacks); the character's page names them and says what
      each does, and Choose other spells there asks which to change and what in its place, four rows to a page
    When: M22-beta, Game
    Spec: test/small/first-spells-chosen.test.ts
    In: a caster's first spells
    Test: are changed one for another, the hand whole at every step, and known by the life set out with

  Scenario: Every school and every god sets out able to attack, to defend and to do something outside a fight
    Spec: test/small/first-spells-chosen.test.ts
    In: a caster's first spells
    Test: let every school and every god attack, defend and do something outside a fight, by its own art too

  @OR-9210 @P2 @direction
  Scenario: Tethys has callings and perks of its own, conceived top down
    Wanted: Tethys's callings and perks designed top down, six or seven (a combat telepath, a mechatronist, a programmer-at-arms…), conceived in their own right, then portraits commissioned by the owner; its peoples panhuman, with uplifted animal-folk and the Quen (proto-elves, engineered for biological immortality) | the owner, 21 December (asks/2026-12-16-tethys-counterpoint.md)
    Status: open (21 Dec): direction, with OR-9207's design
    When: M22-beta, World

  @OR-12769 @P3 @defect
  Scenario: A perk's page at creation says what it changes once
    Wanted: Every perk's page said its effects twice, once in its sentence and once after it | careful-reader-v3-13, P23 to
      P28, 27 December
    Spec: test/small/creation-perk.test.ts
    In: a perk chosen at creation
    Test: is said once in the Spectrum's line for it, what it changes told in its sentence alone
    Status: closed (27 Dec, cold13-1227): "Tactician: Sees the shape of a fight before it begins. +2 initiative: you act
      sooner when a fight begins.", and nothing after it; the full page keeps its short list beside the row
    When: M22-beta, Game

  @OR-13303 @P2 @requirement
  Scenario: The sky stands behind every page of the painted creation
    Wanted: "Maybe the 'cosmic' background should be for _every_ page in the painted creation flow." Acceptance: every
      page of it at 1280 and 390 has the one sky, its words' contrast held, and nothing of it is a light behind words
      (DR-047) | the owner, 28 December (asks/2026-12-28-the-push-in-a-minute.md, DR-521)
    Spec: test/features/interface/creation-sky.pin.test.ts
    In: Interface › Creation under its sky
    Test: hints the one sky for every page of the making, and the stars to read where the sky is asked
    Status: closed (28 Dec): one sky behind New Game's page and every page of the making, setting out's too, in place
      of the curtain and its embers. The title's fire is let go into it (OR-535, DR-533): its sparks come to rest among
      the night's own stars and turn with them, one sky and not two (SkyStand). It stands where the signs' ring was left turned, whole on the first page and the sky's own, and at three fifths of
      its strength where there is much to read. Looked at page by page at 1280x800, 390x844 and 844x390
    When: M22-beta, Game

  @OR-13304 @P2 @requirement
  Scenario: Man, woman or other is asked by three large cards and little else
    Wanted: "Gender select (man/woman/other) should be a very simple screen -- basically just those three as large
      cards? I was imagining that even the menu action item could 'hide' beneath a little folding arrow." Acceptance:
      three large cards and the question, the rest of the menu folded under one small arrow, at 1280 and 390, by touch,
      pointer and keys | the owner, 28 December (asks/2026-12-28-the-push-in-a-minute.md, DR-521)
    Spec: test/features/interface/creation-sky.pin.test.ts
    In: Interface › How one presents, by three large cards
    Test: shows the question and one small arrow; unfolded, the stages, the sentence, how it is made and the ways out
    Status: closed (28 Dec): the question and three cards, and the rest under one arrow, Set out now among it, on this
      page alone. By touch, pointer and keys at both sizes: test/presenting-cards-browser.test.ts
    When: M22-beta, Game

  Scenario: hints the one sky for every page of the making, and the stars to read where the sky is asked
    Spec: test/features/interface/creation-sky.pin.test.ts
    In: Interface › Creation under its sky
    Test: hints the one sky for every page of the making, and the stars to read where the sky is asked

  Scenario: stands where the instrument read through it left it, until it is turned again
    Spec: test/features/interface/creation-sky.pin.test.ts
    In: Interface › Creation under its sky
    Test: stands where the instrument read through it left it, until it is turned again

  Scenario: asks for three large cards, each with its emblem, and the rest folded, on that page alone
    Spec: test/features/interface/creation-sky.pin.test.ts
    In: Interface › How one presents, by three large cards
    Test: asks for three large cards, each with its emblem, and the rest folded, on that page alone

  Scenario: shows the question and one small arrow; unfolded, the stages, the sentence, how it is made and the ways out
    Spec: test/features/interface/creation-sky.pin.test.ts
    In: Interface › How one presents, by three large cards
    Test: shows the question and one small arrow; unfolded, the stages, the sentence, how it is made and the ways out
