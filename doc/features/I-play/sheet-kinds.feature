# I. Play › Character development, charms and the Book.
# A capability of the feature map (doc/architecture/feature-map.json): its words, then its proof. A met
# scenario names the spec that proves it (Spec, In, Test); a wanted one says what we add and how
# (doc/architecture/registers.md). Run: bun scripts/features.ts run <this file's name>.
Feature: Skills as competence, abilities as interventions, perks as exceptional openings

  Scenario: The printable character record follows the same character through a change of shape
    Spec: test/play-service.test.ts
    In: the common play service
    Test: prints a live sheet with one rule per action, extra field spells and the actual resources

  Scenario: the sheet census holds its counts: differences the rules make that the sheet hides, and rows nothing reads
    Spec: test/small/sheet-census.test.ts
    In: the sheet census
    Test: hides no more differences the rules make than it did (a), nor shows more that nothing reads (b)

  Scenario: the sheet shows a perk's initiative, a save of one kind, a blow's bonus and the armour class itself
    Spec: test/small/sheet-census.test.ts
    In: the sheet census
    Test: shows on the sheet a perk's initiative, a save of one kind, a blow's bonus and the armour class itself

  Scenario: a quality a perk raises is read by a field check as by a fight, and counted once (OR-6099)
    Spec: test/small/sheet-census.test.ts
    In: a quality a perk raises (OR-6099)
    Test: is read by a field check as by a fight, and counted once

  Scenario: the hero page leads to the sheet they are changed on, to a rehearsal, and back
    Spec: test/small/hero-page.test.ts
    In: the hero page
    Test: leads to the sheet they are changed on, to a rehearsal, and back, and to nothing else

  Scenario: the hero page says the core alone: six attributes, three figures, and what made them in a line
    Spec: test/small/hero-page.test.ts
    In: the hero page
    Test: says the core alone: six attributes, three figures, and what made them in a line

  Scenario: the hero page marks what a score was born at only where it is changed now
    Spec: test/small/hero-page.test.ts
    In: the hero page
    Test: marks what a score was born at only where it is changed now

  Scenario: the hero page holds every place before the life is worked out, so that nothing moves when it is
    Spec: test/small/hero-page.test.ts
    In: the hero page
    Test: holds every place of the page before the life is worked out, so that nothing moves when it is

  @OR-6300 @P2 @requirement
  Scenario: Every difference the rules make shows on the character sheet: the census's hidden count at zero
    Wanted: Every difference in the engine that makes a difference also makes one on the character sheet (the owner,
      1 December: "character sheets out"): the 124 still hidden of scripts/sheet-census.ts, chiefly what a condition
      held does (evasion, all rolls, lost turns, harm at a turn's end, extra and lost attacks, reflection: about 90), a
      perk's bonus to a check its holder is untrained in (12), resistances a coat gives (7), a save of a kind outside
      the six rows (will, 6), and the search (3) | the sheet census, 1 Dec (yard-1201)
    Status: open (1 Dec); advanced 20 Dec (sheet2-1220): 129 → 124, the abilities a card worn gives now shown as acts
      (CharacterSheet.does, test/features/interface/character-does.pin.test.ts); a caster's spell difficulty and what can
      be carried were already off the hidden count (the sheet's "Their spells" and "Can carry"), and the spells'
      difficulty is now said under their heading and on each act whose own differs
    How: a Bearing per reading (Under: what each condition held does, said as MechanicsText says it; Spells: their
      difficulty; Carries: up to N), and a skill row for a check a trait moves though untrained; the ratchet
      (ratchets.json) lowered with each
    When: M22-beta, Game

  @OR-6301 @P3 @requirement
  Scenario: Everything on the character sheet is read by something: no dead row, no difference shown and unread
    Wanted: Everything that makes a difference on the sheet is carried into the stories and the simulation (the owner,
      1 December): the specialty row, which no variation of the census moves together with anything the rules read
      (its spells are given at creation), and the 14 differences shown and unread (a weapon or a coat that differs
      from another only by its name, a skill's source) | the sheet census, 1 Dec (yard-1201)
    Status: open (1 Dec)
    How: the census reads what a specialty governs (the spells an advance offers: Advancement), and a weapon's or a
      coat's name differs in play only where something reads it (a buyer, a story's condition) or is said as the same
    When: M22-beta, Game

  Scenario: a person's persona is drawn by the person template, keyed by who they are, beside the qualities and name drawn as before
    Spec: test/small/persona-kept.test.ts
    In: a person's persona
    Test: is drawn by the person template, keyed by who they are, beside the qualities and name drawn as before

  Scenario: a member's persona is held by the world and told, every word of theirs on the page once by its quarter
    Spec: test/small/persona-kept.test.ts
    In: a person's persona
    Test: is held by the world and told, every word of theirs on the page once by its quarter, none with a figure

  @OR-10495 @P2 @requirement
  Scenario: what is told of a member joins what is well said of them to what is ill by a turn, once at most
    Spec: test/small/persona-story.test.ts
    In: somebody told by what stands out in them
    Test: turns once at most, and only where one thing is well said of them and the next ill
    Wanted: The sheet's graded words told as a little story in place of four lists, each word judged well or ill so that
      the sentences can turn on it | the owner, 28 December (asks/2026-12-22-sheet-encyclopedia-loops.md)
    Status: closed (28 Dec): PersonaStory, from personaFeeling beside the words; every word said once, the pronouns the
      world's; "manner" said where the owner's example says "form", since a transparent form is see-through. Told
      otherwise since 25 Dec (DR-415): three things that stand out in place of every word, the words under them
    When: M22-beta, Game

  @OR-12761 @P3 @defect
  Scenario: Two of a company are not told by one line where another fits
    Wanted: Edwy "has not been ill a day in his life" beside Tilda "has not been ill a day in her life": each word at each of
      its grades has its lines, the farthest grade often one, and each member was told with no thought of the others |
      careful-reader-v3-13, P108, 27 December
    Spec: test/small/persona-kept.test.ts
    In: a person's persona
    Test: is told of each of the company in lines of their own (OR-12761)
    Status: closed (27 Dec, cold13-1227): each is told apart from those before them in the company, and one who would join
      apart from all of it: another line of the same word, else the next word that stands out in them, else (nothing else
      stands out) the line they share
    When: M22-beta, Game

  Scenario: somebody is told by the three words farthest from the middle, each by a thing they do, and no word at the middle
    Spec: test/small/persona-story.test.ts
    In: somebody told by what stands out in them
    Test: tells the three words farthest from the middle by a thing they do, an end before the rest, and no other

  Scenario: something seen of somebody (what they were, wear or carry) is told before anything judged
    Spec: test/small/persona-story.test.ts
    In: somebody told by what stands out in them
    Test: says something seen of them first, and only what can be seen

  Scenario: two people of one life are told unlike each other
    Spec: test/small/persona-story.test.ts
    In: somebody told by what stands out in them
    Test: is told unlike the others of one life

  Scenario: a member's persona is the same on replay, and kept and opened again
    Spec: test/small/persona-kept.test.ts
    In: a person's persona
    Test: is the same on replay, and kept and opened again

  Scenario: a member's persona says the company's wealth by its coin, and its sway by its station
    Spec: test/small/persona-kept.test.ts
    In: a person's persona
    Test: says the company's wealth by its coin, and its sway by its station

  @OR-7420 @P2 @direction
  Scenario: The six qualities are the persona's projection, not a separate draw
    Wanted: The SRD six derived from the persona (the owner, 3 December; memory reference-eco-person): STR
      brawn+valor+integrity; DEX agility+sophistication+guile; CON vigor+verve+resolve; INT acuity+education+
      max(gravity,cunning); WIS worldliness+philosophy+empathy; CHA floor((verve+cunning)/2)+min(presence,warmth)+
      max(beauty,sway) (the person template's `srd`, already drawn) | the persona slice, 4 Dec (persona2-1204)
    Status: open (4 Dec)
    How: a deliberate slice: Content.created takes the person template's `srd` in place of `attributes`' 3d6 where
      no roll was placed at creation; creation's dice become the persona's; every kept trace re-pinned
      (scripts/trace-repin.ts) and each said to come where it came; the quantity gate's combat fairness read again
    When: M22-beta, Game

  @OR-7421 @P2 @requirement
  Scenario: Every person is made one way, by the person template, and the world holds each one's persona
    Wanted: One way to get a person (the owner, 4 December: "there should be one way to get a person, and it should be
      through a Deem template"): the paths that still draw a person's parts beside it routed through `person` with
      their overrides: the town's three's nature, role and chancery grades (src/world/town-natures.ts:14, from
      src/world/town-standing.ts:32), the townsfolk's names (src/world/region-peoples.ts:83) and the travellers'
      callings (src/world/region-recruits.ts:31); and the persona held as world facts for the world's people as for
      the company (PersonaFacts writes the company's alone), the chancery's five grades (bonds.kyr's grade) read from
      the persona's empathy, integrity, faith, wit and demeanor | the persona slice, 4 Dec (persona2-1204)
    Status: open (4 Dec)
    How: TownNatures draws `person` with the occupation's nature weighting as an override; PersonaFacts for every
      actor's people, its heap measured against the quality gate's (the heap a turn keeps); BondsShown reads persona
      in place of grade; the persona's temperament and role kept as natureOf and roleOf
    When: M22-beta, World

  @OR-7423 @P3 @direction
  Scenario: The character sheet carries an epigraph suited to the character's calling or background
    Wanted: An epigraph on the character sheet, drawn by the character's background, else their calling, from
      data/generation/tables/epigraphs.json (41 lines: Butler's Odyssey, Shakespeare, Melville, the King James Version,
      Spinoza, Pliny, Darwin, Rousseau, the Arabian Nights; epigraphFor fits 115 callings and backgrounds, every
      calling at least once). Keyed by the character's identity, so the same character always has the same line; the
      line said with its source, in small type, never in a hue | the owner, 4 December ("more flavor text on the
      character sheet if you have a certain profession", rather than a screen to wait on)
    Status: open (4 Dec): the table is in; two lines are held until their translations' licences are checked (the
      Amarna letter, read as Moran's 1992; Newton's Principia, read as Cohen and Whitman's 1999). Which line, or none,
      when nothing fits is the sheet's call (doc/design/character-page.md (archived: docs-prune-2026-12-28))
    How: a direction; the engine's sheet model gains the line (CharacterSheets), the page draws it in the head band
      under the name; contact sheets at 1280 and 390
    When: after persona2-1204 lands, Game

  @OR-7717 @P2 @direction
  Scenario: A constellation glyph and a mini character card
    Wanted: Glyphs for the constellations (points of connected light), so a character's typed values show as a set: the
      calling's hand-drawn icon, the constellation's glyph, the ancestry's glyph and emblem; drawn as a mini character
      card | the owner, 6 December
    Status: open (7 Dec, register-1207)
    How: with the encyclopedia's work; held for the next sprint
    When: M23, Game

  @OR-7745 @P2 @direction
  Scenario: One ontology on the sheet: skills, perks, abilities, legends and senses
    Wanted: Skills as ratings; perks as small distinctions, mostly not stat boosts; abilities and spells usable outside
      combat; legends from achievements; senses on the sheet and in the top rail | the owner, 2 December
    Status: open (7 Dec, register-1207)
    How: a design note first, against scripts/sheet-census.ts
    When: M23, Game

  @OR-8141 @P1 @requirement
  Scenario: A build's change shown in figures, before and after
    Wanted: Wielding, wearing or taking off a thing says what it changes in the battle line's figures (CharacterSheets.compare,
      BattleLines): on the row before it is pressed ("Wield the battleaxe: blow 1d8+2, +1.5 avg; armour unchanged") and in
      the battle band after | the lead's proposal, taken by the owner, 9 December (asks/2026-12-09-low-hanging.md (archived: docs-decisions-2026-12-28))
    How: asked for again, 30 December: "you should really clearly see how different loadouts impact your stats"
      (asks/2026-12-30-hands-and-helpers.md; DR-674). Acceptance: every row that wields, wears or takes off says each
      figure it moves, old and new, and no other; the loadouts of creation the same; at 1280 and 390
    Status: open (9 Dec)

  Scenario: says a member's fight in figures at the head of their page, each the one a fight reads
    Spec: test/small/battle-line.test.ts
    In: the battle line
    Test: says the figures a fight reads: the die to land a blow, the armour class, the hit points, who goes first
    Sources: the owner, 9 December ("The character page is still a mess … We need to frontload some clear battle damage
      stats; representative magical attacks/special abilities and _their_ battle stats", asks/2026-12-09-campaign-structure.md (archived: docs-decisions-2026-12-28));
      the blow with its average, the die, the armour and who goes first under the head, then up to two harms the member
      can use, strongest first, each by its line and average (BattleLines); contact sheets of the character walk at
      1280x800 and 390x844, looked at, none below AA

  @OR-8373 @P1 @requirement
  Scenario: The character page as a game's hero screen, not an administrative sheet
    Wanted: A huge image of the hero intruding from beyond the viewport, their name as the huge title, quick vitals; clear sections for each kind of thing that belongs there (perks, gear, bonds, knowledge…), compact, never scrolled; a lookbook entry of several heroes at different levels to judge it by. Acceptance: the lookbook entry looked at; a cold aesthetic evaluation | the owner's playtest, 12 December, night (asks/2026-12-12-playtest-night.md (archived: docs-decisions-2026-12-28))
    Status: open (12 Dec): the external design review of 24 December asks the same of the pack and the sheet:
      firmer sections and larger type, so the rows do not blur (asks/2026-12-17-design-review.md)
    When: M22-beta, Game

  @OR-8540 @P1 @direction
  Scenario: The character sheet, a surgical strike: columns that each develop an aspect
    Wanted: The character page is still a mess. After the encyclopedia's first iterations, a slice: the sheet as columns that each develop one aspect of the character: inventory; stats (the SRD's six and the supporting ones, HP, AC, XP and saves); skills; abilities and spells; feats, perks and flaws; legends and myths; distinctions (achievements, faction status). Each standing has its own: a commoner only inventory, stats, skills and abilities. The register's historical sheet asks and rows reviewed and gathered into it | the owner, 13 December, night (asks/2026-12-13-rail-and-sheet.md (archived: docs-decisions-2026-12-28))
    Status: open (13 Dec)
    How: after OR-8503 to OR-8508's first rounds; a review of the register's sheet rows first, then one slice through the reference life; contact sheets at 1280, 390 and 1920
    When: M22-beta, Game

  @OR-8541 @P1 @requirement
  Scenario: The inventory is a body plan, by drag and drop, its slots by who you are
    Wanted: The inventory is still not a body plan. Not every life has every slot: nobles a cloak and a charm, and a second ring in place of the tool; a book only for the literate, books for mystics; a focus object for divine casters, for the most part; more slots overall, the psion's orbit of buff stones circling the head. Arranged by drag and drop | the owner, 13 December, night (asks/2026-12-13-rail-and-sheet.md (archived: docs-decisions-2026-12-28))
    Status: open (13 Dec)
    How: slots as data of standing and calling (the engine's), the body plan drawn from them; drag and drop as the page's gesture for the engine's own moves
    When: M22-beta, Game

  @OR-8572 @P1 @requirement
  Scenario: The inventory alone, as a working example cheap to test
    Wanted: "The character page but perhaps with a special focus on the inventory system, which it would be nice to be
      able to test extensively in isolation as well … I really would like us to nail the inventory!" The character
      page's inventory drawn alone on a fixture company (a noble, a mystic, a warrior: their body plans differ, OR-8541),
      every move a player makes there (equip, take off, move between slots, give to another, drop, read a thing) a
      press or a drag through the engine's own moves, and its interaction specs cheap enough for the push lane. The
      body plan is designed and proven here | the owner, 14 December (asks/2026-12-14-lookbook-mwes.md (archived: docs-decisions-2026-12-28))
    Status: open (14 Dec)
    How: an inventory specimen in the lookbook played live on a fixture company (as OR-8571); page-object specs of the
      engine's moves headless, under a second each; one browser spec for drag and drop and touch
    Note: first slice, 14 December (pack-1214): the working example headless, test/support/inventory-mwe (a warrior with
      two rings, a light and rope; a mage with an amulet, a cloak and her book; a yard with only the rules of
      belongings), each move the page offers on a thing pressed made as the page makes it (its row's acts) and the body
      plan and pack read back as the character page reads them, about 45 ms a move; test/small/inventory-alone holds
      wearing a second ring in the second ring's cell, giving, setting down and offering to wear only what is not
      worn. It found that nothing worn can be taken off (OR-8578). Left: the noble's and the mystic's body plans
      (OR-8541), the lookbook specimen played live, drag and drop
    When: M22-beta, Game

  @OR-8728 @P1 @requirement
  Scenario: The character page rebuilt around the build
    Wanted: "The character page desperately needs a focused reconstruction based on the notion of your 'build' and
      clearly/cleanly differentiating what makes different kinds of fighters distinct from each other. It's all splayed
      over two pages and candidly a mess right now." Information architecture and a story told by the data's flow; the
      main sheet the build (a large hero image to the left of the profile to be tried), inventory a sheet of its own,
      spells and abilities another; less a web app, more a game; any difference the engine makes about a character shown
      on the sheet. Not before the core experience is great, but a great sheet is part of it (r4 §15) | the owner's playtest, 18 December, night (asks/2026-12-18-playtest-night.md (archived: docs-decisions-2026-12-28))
    Status: open (18 Dec)
    When: M22-beta, Game

  @OR-8729 @P2 @requirement
  Scenario: Everything on the sheet matters in the world, in tens of situations, ratcheted
    Wanted: "anything in the character sheet should be impactful in the world: there should be at least tens of
      scenarios where a given skill or ability is relevant (this is maybe a very sharp constraint that we could
      ratchet?)". A census of each skill's and ability's uses in the world's acts, checks and situations, every one on
      the sheet held to a floor that only rises | the owner's playtest, 18 December, night (asks/2026-12-18-playtest-night.md (archived: docs-decisions-2026-12-28))
    Status: open (18 Dec)
    When: M22-beta, World

  @OR-9686 @P2 @direction
  Scenario: The heroic attributes as a compact, coloured histogram of six
    Wanted: "Restore the compact, colorized six-attribute histogram from the original Orsino design as a shared
      presentation of character capabilities. Make the characteristic distribution of each character's attributes
      immediately recognizable. Explore its use in creation, the character sheet and party comparisons through the
      lookbook. Do not merely recolor the existing excessive numerical displays. Compress repeated information. Preserve
      actual values and meaningful changes." Acceptance: one presentation of the six, drawn from one derivation, in
      creation, the sheet and a company of three side by side, compared in the lookbook at 1280 and 390; the repeated
      numbers it replaces counted and removed; a change of a value (a level, a drain) seen on it | the owner, 23
      December (asks/2026-12-17-design-threads.md)
    Status: open (23 Dec); advanced 28 Dec (DR-377): one histogram from one derivation (Heroes) on the last page of
      creation and on Your character, its six lights its own, a score changed now marked against what it was born at.
      Left: the sheet's own numbers replaced by it, three of a company side by side, and the lookbook's comparison
    How: the colours tried against OR-8651's (each colour a challenge to a heroic attribute) before any operational
      meaning moves; the attributes' colours a palette of their own beside the Atlas's, never on words
    When: M22-gamma, Game
