# I. Play › Character development, charms and the Book.
# A capability of the feature map (doc/architecture/feature-map.json): its words, then its proof. A met
# scenario names the spec that proves it (Spec, In, Test); a wanted one says what we add and how
# (doc/architecture/registers.md). Run: bun scripts/features.ts run <this file's name>.
Feature: Combinations of a life's properties that grant perks of their own

  @OR-6071 @P2 @requirement
  Scenario: The start terrain held as a fact of the life
    Wanted: The start terrain held as a fact of the life: creation's terrain (protocol begin.terrain) is the
      conjunction of every colour by terrain perk (Howdy, Sheriff: desert and a law profession), and must outlast
      creation as a fact the second list reads | the perk design, 1 December
      (doc/design/direction-2026-12-01-perks.md (archived: docs-prune-2026-12-28))
    Status: open (1 Dec)
    How: acceptance: a life's terrain readable from the campaign after creation, under a spec
    When: M22-beta, Game

  @OR-6072 @P2 @requirement
  Scenario: A second list of perks, unlocked by conjunctions
    Wanted: A second list of perks, unlocked by conjunctions: shown beneath the first only when the life qualifies,
      each row naming its conjunction; about one in fifty hidden, shown only when the company knows of it (a book
      read, a rumour heard); Howdy, Sheriff the first | the perk design, 1 December
      (doc/design/direction-2026-12-01-perks.md (archived: docs-prune-2026-12-28))
    Status: open (1 Dec)
    How: acceptance: a desert life with a reeve's profession offered Howdy, Sheriff on the second list and another
      life not; a hidden conjunction shown after its book is read
    When: M23, Game

  @OR-6085 @P3 @direction
  Scenario: Secret conjunctions with qualitative powers
    Wanted: Secret conjunctions with qualitative powers: about one build in fifty, some from apparently
      disadvantageous choices (the Winter Queen, the Sightless Astronomer, the Holy Fool, the Gentle Ogre, the Debtor
      Saint), each a sovereignty, a sense or a rule bent rather than a number; needs senses held per member, a book as
      a voice and the weather set by an act | the perk design, 1 December
      (doc/design/direction-2026-12-01-perks.md (archived: docs-prune-2026-12-28))
    Status: open (1 Dec)
    How: a direction, after OR-6072; each hinted by a thing that teaches
    When: gamma, Game

  Scenario: a perk offered only on a conjunction of the sheet and the country: Howdy, Sheriff
    Spec: test/small/perk-forms.test.ts
    In: a perk at every level
    Test: offers "Howdy, Sheriff" only to a life of the law begun in the desert, first among the rest

  @OR-8356 @P3 @direction
  Scenario: Alchemy in play: two reagents make a third by the objects and elements algebras
    Wanted: A bench as an activity; two found reagents combined by the algebra, a discovery a rule the character learns
      and keeps; the Arcane Chandler's reagents found this way. Waits on the reference game's fifth-expedition question.
      Acceptance: a discovery made at a bench and used again from what the character knows | the owner, 12 December
      (asks/2026-12-12-combination-algebra.md (archived: docs-decisions-2026-12-28);
      doc/design/combination-algebra-2026-12-12.md (archived: docs-prune-2026-12-28))
    Status: open (12 Dec)
    When: M25, Game
