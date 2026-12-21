# I. Play › The company.
# A capability of the feature map (doc/architecture/feature-map.json): its words, then its proof. A met
# scenario names the spec that proves it (Spec, In, Test); a wanted one says what we add and how
# (doc/architecture/registers.md). Run: bun scripts/features.ts run <this file's name>.
Feature: Each calling with something of its own

  Scenario: as a warrior: down under the stones, sweeping and cleaving
    Spec: test/features/character/first-hour.pin.test.ts
    In: Character › Each calling's first hour
    Test: as a warrior: down under the stones, sweeping and cleaving

  Scenario: as a mage: down under the stones, with Light to see by
    Spec: test/features/character/first-hour.pin.test.ts
    In: Character › Each calling's first hour
    Test: as a mage: down under the stones, with Light to see by

  Scenario: as a thief: down under the stones, still standing, never led into words that could cost her life
    Spec: test/features/character/first-hour.pin.test.ts
    In: Character › Each calling's first hour
    Test: as a thief: down under the stones, still standing, never led into words that could cost her life

  Scenario: as a monk: down under the stones, in flurries and kicks
    Spec: test/features/character/first-hour.pin.test.ts
    In: Character › Each calling's first hour
    Test: as a monk: down under the stones, in flurries and kicks

  Scenario: as a ranger: down under the stones, still standing
    Spec: test/features/character/first-hour.pin.test.ts
    In: Character › Each calling's first hour
    Test: as a ranger: down under the stones, still standing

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

  Scenario: casts Light in the dark out of a fight, from a first-level slot, and the company sees
    Spec: test/features/character/the-mage-first-hour.pin.test.ts
    In: Character › The mage's first hour
    Test: casts Light in the dark out of a fight, from a first-level slot, and the company sees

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

  Scenario: Asymmetric capabilities: the drain is a way only for a company with a ranger to read the ground
    Spec: test/the-long-man-company.test.ts
    In: The Long Man, the ranger's drain
    Test: is not a way for a company that has no ranger: the ground is read by a ranger or not at all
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

  @OR-8120 @P3 @direction
  Scenario: The mind's arts as a feat track the monk may take
    Wanted: The monk and the mystic are one calling, the monk (the owner, 9 December: "the mystic actually isn't in our
      class list! I guess thinking the monk/mystic should maybe just be the same class. Unarmed fighter, with psychic
      augmentation eventually as a possible feat track"): the mystic's powers (the 3.5 SRD psion's, OR-2440, still
      installable) offered to a monk as a track of feats taken level by level, its power points with them; its first
      hour's reading at the second trader's table (ReferenceSettlement, retired with the-mystic-first-hour pin)
      returned to the monk who takes the track | the owner, 9 December
    Status: duplicate (10 Dec) of OR-8166: the Mystic a feat any calling takes from the third level, the SRD psion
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

  @OR-8646 @P3 @requirement
  Scenario: The mystic's and the monk's decisions reconciled into one record
    Wanted: The owner, 15 December: "Mystic was supposed to become a monk feat (Psion/Master, but also Arcane Monk... we
      had a whole cycle of subtypes …)", and "once you got all the _other_ subtypes, you unlocked the evolution of
      teacher, which is master (psion)". The record (10 December) holds the monk's five paths (OR-8168: Mystic, Guru,
      Hermit, Teacher, Seeker) and the Master as the Teacher's epic form after every path's build feats and the paragon
      quest (OR-8169), and also the Mystic as a feat open to every calling from the third level (OR-8166). Wanted: the
      two tensions (is the Master the psion; is the Mystic the monk's or everyone's) put to the owner once, then one
      design page as the record | the owner, 15 December (asks/2026-12-15-mystic-monk.md (archived: docs-decisions-2026-12-28))
    Status: closed (15 Dec, mystic-1215): reconciled by the owner the same hour, "the original mapping is fine": the
      record of 10 December stands (OR-8166, OR-8168, OR-8169), the Master's own casting added to OR-8169
    When: M22-beta, Game

  @OR-9720 @P2 @requirement
  Scenario: A calling's page carries its progression to level 20
    Wanted: A calling's page carries its progression to level 20: the experience for each level and the feats or perks
      taken at each, read from the rules' own tables, never written by hand | The owner, 24 December
      (asks/2026-12-24-encyclopedia-notes.md)
    Spec: test/features/character/calling-pages.pin.test.ts
    In: Character › Each calling's page, a page deep
    Test: gives every calling offered its statbox, levels, definition, place among folk and ways
    Status: closed (24 Dec, books-1224): every calling's page, in the book apart, the frame and creation's book alike,
      runs to the twentieth level (the mystic to its third, as far as its power points are built), each by the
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
