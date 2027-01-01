# I. Play › The company.
# A capability of the feature map (doc/architecture/feature-map.json): its words, then its proof. A met
# scenario names the spec that proves it (Spec, In, Test); a wanted one says what we add and how
# (doc/architecture/registers.md). Run: bun scripts/features.ts run <this file's name>.
Feature: Each calling with something of its own

  Scenario: as a warrior: by his own aim to the second level under the stones, in three countries of four
    Spec: test/features/character/first-hour.pin.test.ts
    In: Character › Each calling's first hour
    Test: as a warrior: by his own aim to the second level under the stones, in three countries of four

  Scenario: as a mage: down under the stones, with Light to see by
    Spec: test/features/character/first-hour.pin.test.ts
    In: Character › Each calling's first hour
    Test: as a mage: down under the stones, with Light to see by

  Scenario: as a thief: down under the stones, never led into words that could cost her life, three of four standing
    Spec: test/features/character/first-hour.pin.test.ts
    In: Character › Each calling's first hour
    Test: as a thief: down under the stones, never led into words that could cost her life, three of four standing

  Scenario: as a monk: down under the stones, in flurries and kicks, three of four standing
    Spec: test/features/character/first-hour.pin.test.ts
    In: Character › Each calling's first hour
    Test: as a monk: down under the stones, in flurries and kicks, three of four standing

  Scenario: as a ranger: down under the stones, two of four standing
    Spec: test/features/character/first-hour.pin.test.ts
    In: Character › Each calling's first hour
    Test: as a ranger: down under the stones, two of four standing

  Scenario: opens the barrow's riddle casket by its catch, a thief's one try, without the answer
    Spec: test/features/character/the-thief-first-hour.pin.test.ts
    In: Character › The thief's first hour
    Test: opens the barrow's riddle casket by its catch, a thief's one try, without the answer

  Scenario: is breathed on and may not try again when the catch will not turn; a warrior has no such try
    Spec: test/features/character/the-thief-first-hour.pin.test.ts
    In: Character › The thief's first hour
    Test: is breathed on and may not try again when the catch will not turn; a warrior has no such try

  Scenario: goes over the barrow's wire in one clean tumble, and the way is safe
    Spec: test/features/character/the-monk-first-hour.pin.test.ts
    In: Character › The monk's first hour
    Test: goes over the barrow's wire in one clean tumble, and the way is safe

  Scenario: offers a warrior no tumble over it
    Spec: test/features/character/the-monk-first-hour.pin.test.ts
    In: Character › The monk's first hour
    Test: offers a warrior no tumble over it

  Scenario: casts Light as a cantrip in the dark and keeps a first-level slot ready
    Spec: test/features/character/the-mage-first-hour.pin.test.ts
    In: Character › The mage's first hour
    Test: casts Light as a cantrip in the dark and keeps a first-level slot ready

  Scenario: offers a warrior no spell to see by
    Spec: test/features/character/the-mage-first-hour.pin.test.ts
    In: Character › The mage's first hour
    Test: offers a warrior no spell to see by

  Scenario: breaks the chest's lid off by main force, and what it held is crushed
    Spec: test/features/character/the-warrior-first-hour.pin.test.ts
    In: Character › The warrior's first hour
    Test: breaks the chest's lid off by main force, and what it held is crushed

  Scenario: offers a mage neither the force nor the catch, and a thief the catch
    Spec: test/features/character/the-warrior-first-hour.pin.test.ts
    In: Character › The warrior's first hour
    Test: offers a mage neither the force nor the catch, and a thief the catch

  Scenario: is made with power points, spends one on an act, and has them all back after a long rest
    Spec: test/features/character/the-mystic.pin.test.ts
    In: Character › The mystic
    Test: is made with power points, spends one on an act, and has them all back after a long rest

  Scenario: has the points of its level, to the third
    Spec: test/features/character/the-mystic.pin.test.ts
    In: Character › The mystic
    Test: has the points of its level, to the third

  Scenario: leads a seer's ward before the way down into a level not seen, and the way once it is raised
    Spec: test/features/character/ward-before.pin.test.ts
    In: Character › A ward raised before going on
    Test: leads a seer's ward before the way down into a level not seen, and the way once it is raised

  Scenario: leads no ward where nothing new lies on the way, nor for a calling without one
    Spec: test/features/character/ward-before.pin.test.ts
    In: Character › A ward raised before going on
    Test: leads no ward where nothing new lies on the way, nor for a calling without one

  @OR-2519 @P3 @requirement
  Scenario: The mage's ways read as the catalog's second-person blurbs on its page
    Wanted: The mage's ways read as the catalog's second-person blurbs on its page ("You are skilled in protective
      magics and wards"), the eight schools alike in shape; the other callings' ways read by their rules
    Status: open (29 Nov)
    How: say each school by what it opens and a line of what it is for, in the setting's voice
    Sources: OR-2513's remainder, 29 November
    When: M22-beta, World

  Scenario: Only a ranger can read the grass for signs of the drain
    Spec: test/the-long-man-company.test.ts
    In: The Long Man, the ranger's drain
    Test: keeps reading the grass exclusive to a ranger even when a pole can sound the stone
    Sources: the owner, 29 Nov (doc/design/direction-2026-11-29-negative-space.md (archived: docs-prune-2026-12-28)),
      Platform › Role & Perspective
      Shifts on the Same World: "Asymmetric capabilities and limits"
    Note: crosses IV vantage

  @OR-7481 @P3 @requirement
  Scenario: The mystic's emblem as strong as the other callings'
    Wanted: The mystic's emblem is weak beside the other callings'; find or draw a nicer one in the emblem language
      (the encyclopedia's, the class page's) | the owner's play, 4 December
    Status: open (4 Dec)
    How: acceptance: the class page's contact sheet with the new emblem, looked at beside the other five
    When: M22-beta, Game

  @OR-7948 @P2 @direction
  Scenario: Build as role, apart from archetype
    Wanted: A build's role (tank, healer, skirmisher, controller) distinct from the archetype of temperament; birth
      signs nudge toward a role, and for mystics the tarot cards are schools of fighting with their perks, so not
      every elf warrior is the same | the owner, 7 December
    Status: open (7 Dec)
    When: M22-beta, Game

  @OR-8167 @P3 @direction
  Scenario: A mage's path at the second level: the Scholar or the Elementalist; then the SRD's arcane prestige classes
    Wanted: A choice early, separate from school, that changes how magic is used: the Scholar (today's wizard), the
      Elementalist (prepared slots shaping an element's family of effects in place of learned spells, better with
      weapons, an element's physical bonus, mastery packages with at-will gifts); then from about the fifth
      level the SRD's arcane prestige classes as each path's next step (Eldritch Knight, Archmage, Loremaster, Arcane
      Trickster, Mystic Theurge, Dragon Disciple, Thaumaturgist, Arcane Archer), by proof slices | the owner, 10 December (asks/2026-12-10-wizard-paths.md (archived: docs-decisions-2026-12-28))
    Status: open (10 Dec)

  @OR-8168 @P3 @direction
  Scenario: The monk's path at the second level: the Mystic, the Guru, the Hermit, the Teacher or the Seeker
    Wanted: An unusually broad early choice for the monk (the owner, 10 December): the Mystic (psionic, the SRD psion),
      the Guru (arcane ki, a short list cast spontaneously, no thermal shaping, spells that feed the body and the
      fist), the Hermit (divine, prayers of its own: healing, warding, sanctuary), the Teacher (the SRD monk's unarmed
      fighting at its fullest) and the Seeker (perception, the senses, skills and lore); each changing the build from
      the second level, proved by a player who takes it and meets its first gift | the owner, 10 December (asks/2026-12-10-wizard-paths.md (archived: docs-decisions-2026-12-28))
    Status: open (10 Dec)

  @OR-13792 @P2 @direction
  Scenario: Three monks of three traditions fight in ways that can be told apart
    Wanted: Tiger, Serpent and Crane, each opened by the virtue its monk bears, each with an opening, a move that wants what
      the opening left and one that is a risk; told apart by when their harm falls and by whom they mend; none winning more
      than 60 or fewer than 40 in 100 against the other two or a warrior, at levels 1, 5 and 9 | the owner, 30 December
      (asks/2026-12-30-monk-traditions.md; DR-629)
    How: in the laboratory of virtues (scripts/balance), as data; doc/design/2026-12-30-monk-traditions.md
    Status: open (30 Dec)
    When: M22-gamma, Game

  @OR-13793 @P3 @direction
  Scenario: Two virtues borne together give a monk a move neither gives alone
    Wanted: The Singing-Bell Spinning-Strike first, of Sword and Moon: every foe it touches rings, takes a little from each
      blow whoever strikes, and a heavy blow stops the note and takes what is left at once | the owner, 30 December
      (asks/2026-12-30-monk-traditions.md; DR-629)
    How: after OR-13792
    Status: open (30 Dec)
    When: M22-gamma, Game

  @OR-13794 @P3 @direction
  Scenario: A tradition is learned from somebody who keeps it
    Wanted: A life meets a teacher of a tradition, sees what it is before choosing it, and leaves with its moves; one beast
      first, once it has held in the laboratory and by hand | the owner, 30 December
      (asks/2026-12-30-monk-traditions.md; DR-629)
    How: after OR-13792; a teacher as the dancer's is (OR-13402)
    Status: open (30 Dec)
    When: M22-gamma, World

  @OR-8169 @P3 @direction
  Scenario: The Master, the Teacher's epic form, after every path's build feats and the monk's paragon quest
    Wanted: An epic monk's form (the owner, 10 December): open to a monk who has gathered all the monk's paths' build
      feats and completed the monk's paragon quest; the Teacher's discipline at its height; and its own casting, unique in the game, close to casting at will most
      spells it knows (the owner, 15 December: "some 'new' form of spellcasting, maybe even unique in the game (possibly
      close to at-willing most spells they know?)") | the owner, 10 and 15 December (asks/2026-12-10-wizard-paths.md (archived: docs-decisions-2026-12-28),
      asks/2026-12-15-mystic-monk.md (archived: docs-decisions-2026-12-28))
    Status: open (10 Dec)

  @OR-8637 @P2 @requirement
  Scenario: Feats modelled as what they are and what they grant
    Wanted: "(ie merge with the feats table, which also suggests that we haven't really modelled feats very
      effectively)": a feat a thing of its own (what it is, what it grants, its prerequisites), read by the calling's
      page and by play alike, in place of a table's lines | the owner, 15 December (asks/2026-12-15-encyclopedia-browse.md (archived: docs-decisions-2026-12-28)); found unticketed by the lead's sweep of the encyclopedia asks
    Status: open (15 Dec)
    When: M22-beta, Game

  Scenario: Training grants the same class features as beginning at the final level
    Spec: test/progression.test.ts
    In: the ten advancement paths
    Test: offers a real choice at all three milestones and keeps every automatic grant

  Scenario: A bard can sing a new song on the day the slot opens
    Spec: test/progression.test.ts
    In: the ten advancement paths
    Test: readies a bard’s new song when its spell tier opens

  @OR-9720 @P2 @requirement
  Scenario: A calling's page carries its progression to level 20
    Wanted: A calling's page carries its progression to level 20: the experience for each level and the feats or perks
      taken at each, read from the rules' own tables, never written by hand | The owner, 24 December
      (asks/2026-12-17-encyclopedia-notes.md)
    Spec: test/features/character/calling-pages.pin.test.ts
    In: Character › Each calling's page, a page deep
    Test: gives every calling offered its statbox, levels, definition, place among folk and ways
    Status: closed (24 Dec, books-1224): every calling's page, in the book apart, the frame and creation's book alike,
      runs to the twentieth level (including the mystic, DR-567), each by the
      experience the rules' table reaches it at (Advancement.threshold), its slots as a table sets them (2/2/1), what
      it brings in kind (Progression) and what is taken at it (CallingPage.takes): a perk at every level after the
      first, a spell for a calling whose ways open a tradition, and a feat at the fifths while the rules offer one
      (Advancement.offered), with the feats it may be. Read, not written: the mage's Focused Casting is inert, so the
      mage is offered no feat; OR-9730 files the thin progressions the page shows
    When: M22-beta, World

  @OR-9730 @P2 @direction
  Scenario: Every calling has something to take at its fifths and something new in its late levels
    Wanted: The callings' pages to the twentieth level (OR-9720) show the progression thin: the mage, the monk and the
      ranger are offered no feat at any level (the mage's one, Focused Casting, does nothing the game runs, and the
      ranger's Animal Companion is unsupported), the thief and the cleric one at the fifth and none after; the mage and
      the cleric gain nothing in kind after their first level but new spell levels; no calling gains anything in kind
      from the eighteenth to the twentieth. Wanted: a feat at each of 5, 10 and 15 for every calling, and a capstone,
      SRD-accurate where the reference has one | books-1224, read from the callings' pages (24 December)
    Status: open (24 Dec)
    When: M22-beta, World

  @OR-13401 @P3 @direction
  Scenario: A prestige class is taken early and gone on in, a level at a time
    Wanted: From the third level, a level gained may be put into a prestige class that somebody has taught the life, each
      of its levels giving something of its own; many of them, found in the big town and out in the world. Today there are
      four (the bandit, the beaststalker, the scavenger, the scavengermaster), each one trait had whole, carried by foes
      and offered to no life | the owner, 28 December (asks/2026-12-28-dancing-and-prestige.md)
    How: acceptance: a life at its third level is taught one by somebody in the big town, takes two levels of it, and has
      what each gives in its next fight; its sheet says how many levels it has of each
    Status: open (28 Dec)
    When: M23, Game

  @OR-13402 @P3 @direction
  Scenario: The sword-dancer: the bard's own way of fighting, by figures
    Wanted: A martial tradition of dancing, as a prestige class for the bard. Each act in a fight is a step; one unlike the
      last goes on with the figure, the same one twice breaks it, and three finish it, to an effect of the three. Its
      steps are learnt from people who dance them, and a figure danced in company hides what it is. Tried first, as one
      Friday's slice, in the fight as it stands | the owner, 28 December (asks/2026-12-28-dancing-and-prestige.md)
    How: acceptance: over the same fights a dancer who follows the figure does better than one who repeats the best single
      step, and no more than level with a warrior of the same level; the fight's page shows the figure so far
    Status: open (28 Dec): the slice is made (30 Dec, dancer-1230) and is fought from the encyclopedia (OR-13702). The page,
      the runner and the terminal say the figure so far and what each act would do to it (src/figures.ts,
      test/dancer.test.ts). On the clock, as play is fought, the dancer alone wins 69 in 100 at level 5, where the best
      single step wins 37, a bard with no dance 45 and a warrior 72; at level 1, 69, where Inspire and then blows wins 65
      and a warrior 89 (give or take 2). In a company of three its figures win nothing (OR-13703). Not yet: the class
      taken by a life (OR-13401), its steps learnt from people, and a figure hidden in company
    How: scripts/balance/dancer-read.ts --clock reads it, scripts/balance/dancer-page.ts prints a fight's page step by step
    When: M23, Game

  @OR-13702 @P3 @direction
  Scenario: A sword-dancer's fight can be fought from the encyclopedia
    Wanted: A way for a player to try the dance (OR-13402) before any life can learn it, with no hidden switch (DR-234). The
      encyclopedia has the door already: an entry's trial, "Four heroes of level N face X: watch it fought, or fight it
      yourself" (src/handbook/encyclopedia-trials.ts, web/engine/trial-bill.ts). An entry for the sword-dancer would say
      what a figure is, and its trial would be fought as one | dancer-1230, 30 December
    How: acceptance: from the encyclopedia's own list, with nothing typed, the entry is opened, its trial is fought by hand
      as the dancer, and the page says the figure so far; no life in the game has the dance
    Spec: test/dancer.test.ts
    In: the encyclopedia's trial of the dance (OR-13702)
    Test: is a sword-dancer alone against the bear, in the reader's own hands, her dance on her own card from the first turn
    Status: closed (30 Dec, dancer-1230): the Sword-dancer's entry, under Callings, ends with its trial: one alone, since
      among four its figures are hardly seen, against a bear that beats one who only strikes: over 200 fights blows won
      33 in 100, the same steps with nothing in them 49, and the figures 70. It is fought and not watched (OR-13704).
      The figure so far stands with the dancer, under her name or on her mark, and the line under a row says first where
      its step leads
    When: M23, Game

  @OR-13705 @P3 @requirement
  Scenario: The first row of a painted phone's fight says what its blow would do to the figure
    Wanted: At 390 in the painted dress "Strike with the shortsword: the bear" fills its row, and what the step would do
      ("breaks the figure", "makes the Reaping") has no room and is not drawn; every other row says its own, and the
      Spectrum says it on all of them (FightMoves.stake). The figure so far stands on the dancer's mark, by which a player
      can tell it | dancer-1230, 30 December
    How: acceptance: at 390, painted, the first row of the dancer's trial says what its step would do, no row grown taller
      nor its words cut; its spec a case of the fight's rows at that size
    Status: open (30 Dec): found as the trial was played at 390 (OR-13702)
    When: M23, Game

  @OR-13703 @P3 @direction
  Scenario: A figure is worth finishing in company
    Wanted: Beside a warrior, a cleric and a mage's like, the dancer wins as often with figures that give nothing (55 and 53
      in 100 at level 5, give or take 3; 66 and 64 at level 1, in rounds, give or take 1): what wins there is Inspire, danced early.
      A figure that falls on the whole side, or on whom a companion strikes next, is the thing to try | dancer-1230, 30
      December
    How: acceptance: over the same fights of three against three, the figures win at least five more in a hundred than the
      same steps hollow (scripts/balance/dancer-read.ts, follows against hollow)
    Status: open (30 Dec)
    When: M23, Game

  @OR-13704 @P3 @requirement
  Scenario: Whoever fights by figures fights by them unasked too
    Wanted: Fighting on, a companion's own turns and the reckoning of how a fight would go (DangerSense) choose by the
      game's tactics, which know nothing of figures: a dancer left to them finishes a figure only by chance, and the danger
      told is that of a bard with no dance. Wanted before any life has the dance (OR-13402) | dancer-1230, 30 December
    How: acceptance: a dancer whose turns are pressed on finishes as many figures, within a tenth, as the laboratory's hand
      does over the same fights (Dancers.next)
    Status: open (30 Dec)
    When: M23, Game

  @OR-13403 @P3 @direction
  Scenario: Two prestige classes make a third
    Wanted: Levels enough in two of them have a fair chance of opening another that neither opens alone, by what the two can
      do and not by a list of pairs; what is wanted for it is seen beforehand. The profession algebra (OR-8351) is the
      like of it for callings | the owner, 28 December (asks/2026-12-28-dancing-and-prestige.md)
    How: acceptance: over every pair of the classes there are, a count of those that open something, held between a third
      and all; one crossing played through, from its two parents to its first level
    Status: open (28 Dec)
    When: M23, Game

  @OR-10792 @P3 @direction
  Scenario: A background has a chain of its own
    Wanted: Each background or profession has a perk of its own, a chain of quests that brings two or three
      more, and at its end an ability found nowhere else; and its trade is work without end. The profession's
      small perks and acts are OR-6097's | the owner, 29 November; found in the transcripts and never filed
      (asks/2026-12-23-found-in-transcripts.md)
    Status: open (28 Dec)
    When: M23, Game

  Scenario: sweeps and cleaves in the barrow's fight
    Spec: test/features/character/the-warrior-first-hour.pin.test.ts
    In: Character › The warrior's first hour
    Test: sweeps and cleaves in the barrow's fight

  Scenario: is walked with nobody else at work on it
    Spec: test/features/character/first-hour.pin.test.ts
    In: Character › Each calling's first hour
    Test: is walked with nobody else at work on it
