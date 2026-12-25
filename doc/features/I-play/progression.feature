# I. Play › The company.
# A capability of the feature map (doc/architecture/feature-map.json): its words, then its proof. A met
# scenario names the spec that proves it (Spec, In, Test); a wanted one says what we add and how
# (doc/architecture/registers.md). Run: bun scripts/features.ts run <this file's name>.
Feature: Levels and growth

  Scenario: A level rolls its hit die and moves the slot table on
    Spec: test/advancement.test.ts
    In: advancement
    Test: a level rolls the hit die, adds Constitution, and moves a caster's slot table on, the same way every time

  Scenario: asks no perk before the level is taken, and asks it as the four at the sheltered rest past the threshold
    Spec: test/features/character/a-perk-at-rest.pin.test.ts
    In: Character › A perk at rest
    Test: asks no perk before the level is taken, and asks it as the four at the sheltered rest past the threshold
    Sources: OR-8123

  Scenario: takes the perk chosen, the four the place's own again, and the next fight reads it
    Spec: test/features/character/a-perk-at-rest.pin.test.ts
    In: Character › A perk at rest
    Test: takes the perk chosen, the four the place's own again, and the next fight reads it
    Sources: OR-8123

  Scenario: asks a perk again at the next level gained, one for every level
    Spec: test/features/character/a-perk-at-rest.pin.test.ts
    In: Character › A perk at rest
    Test: asks a perk again at the next level gained, one for every level
    Sources: OR-1083

  Scenario: reckons a won fight by the SRD's table, from each creature's challenge and the company's level
    Spec: test/advancement.test.ts
    In: advancement
    Test: reckons a won fight by the SRD's table, from each creature's challenge and the company's level
    Sources: OR-8123 (the DMG's experience table)

  Scenario: shares a won fight's award among those who stood
    Spec: test/advancement.test.ts
    In: advancement
    Test: shares a won fight's award among those who stood
    Sources: OR-8123

  Scenario: a level gained opens a way to talk, climb, decipher or slip past that was shut before
    Spec: test/features/character/a-perk-at-rest.pin.test.ts
    In: Character › A trait's perk
    Test: is theirs once taken: what it lets them do is the company's to do, and no more is asked

  @OR-1246 @P2 @requirement
  Scenario: Perks of the Atlas's tones earn lenses (a perception perk the look lens, a trade perk a trade…
    Wanted: Perks of the Atlas's tones earn lenses (a perception perk the look lens, a trade perk a trade lens): a
      perk trait naming the surfaces it earns (earns: ['lens_look']), folded into Earned.now beside the level | the
      owner, 26 November
    Status: open (26 Nov)
    How: blocked on the perks (branch perk-1126) landing; the hook is documented in src/lang/earned.ts
    When: M22-beta, Game

  @OR-347 @P2 @requirement
  Scenario: Levels and growth
    Wanted: Levels and growth: the capability as its pins hold it (a level gained opens a way to talk, climb, decipher
      or slip past that was shut before) | the feature map, 24 Nov (doc/architecture/feature-map.md: a capability
      pinned that no request asked for)
    Spec: test/features/character/a-perk-at-rest.pin.test.ts
    In: Character › A trait's perk
    Test: is theirs once taken: what it lets them do is the company's to do, and no more is asked
    Status: closed (25 Dec, triage-1225): the capability's one pin is met, as the scenario above this one names it. A
      level gained at a rest asks a perk; Back Way taken, a way to slip past to the loft is offered where none stood
      before, and is walked · before: open (24 Nov)
    How: as it stood on 24 November: 0 of 1 pins met; open: a level gained opens a way to talk, climb, decipher or
      slip past that was shut before
    When: M22-beta, feature map

  @OR-6079 @P3 @direction
  Scenario: Story points: the near-wish at the top of the points ladder
    Wanted: Story points: the near-wish at the top of the points ladder (story, command, action, fatigue): earned by
      an undertaking seen through or a legend, spent to replay a battle (never to undo a death), raise an attribute,
      learn an ability seen, add a sheet slot or write one fact to the world; a story point breaks into three command
      points, never the reverse | the perk design, 1 December
      (doc/design/direction-2026-12-01-perks.md (archived: docs-prune-2026-12-28))
    Status: open (1 Dec)
    How: a direction, after OR-1200 and OR-1202 (the same kernel budgets)
    When: gamma, Game

  Scenario: a level gained offers a perk, for every calling, at every level
    Spec: test/small/perk-forms.test.ts
    In: a perk at every level
    Test: offers at least one perk at every level gained, for every calling, and takes it

  @OR-8294 @P2 @requirement
  Scenario: Every Orsino trait moved over whole: the eight that do not run, and a life able to take each
    Wanted: Orsino's 100 traits: 92 run; the 8 that do not (automatic_fire, counter_arcane, illusory, inanimate,
      inventive, natural_bond, skald, wildfolk) need five effects Kyr lacks (hooked statuses, a summoned animal's bonus,
      a reflected spell, a consumable's multiplier, a body that cannot be raised), each made to run by a fragment; then
      a census that each of the 100 is offered to a life somewhere, a trait no life can take a row of its own.
      Acceptance: the coverage report's traits all executable, the census held at zero | the owner, 12 December
      (asks/2026-12-12-feats.md (archived: docs-decisions-2026-12-28); doc/design/feats-2026-12-12.md (archived: docs-prune-2026-12-28))
    Status: open (12 Dec)
    When: M22-beta, Game

  @OR-8295 @P2 @requirement
  Scenario: New feats for every calling, Deny Death first
    Wanted: Three feats a calling (doc/design/feats-2026-12-12.md (archived: docs-prune-2026-12-28)), each a resource
      the calling has, spent at a moment of risk the rules already roll, a better edge on a natural 20: the monk's Deny
      Death (the owner's) on a ki pool and the death save first, then one feat a calling that needs nothing new (Second
      Wind, Arcane Ward, Light Fingers, Votive, Mocking Verse, Forager, Foreseen, Stubborn, Commanding Presence).
      Acceptance: a fragment for each feat, offered at a level and read by play | the owner, 12 December
      (asks/2026-12-12-feats.md (archived: docs-decisions-2026-12-28); doc/design/feats-2026-12-12.md (archived: docs-prune-2026-12-28))
    Status: open (12 Dec)
    When: M22-beta, Game

  @OR-10497 @P2 @requirement
  Scenario: A calling's techniques come as a trail over its levels, not a cluster at its first
    Wanted: Feats and techniques spread over the levels nearer the SRD's own, and a cluster ("the bard starts with too
      much") broken into a trail. As it stands (28 Dec) a warrior begins with ten techniques and gains five by the
      seventeenth level, a bard with six and gains one, at the ninth; no calling gains anything at its second but the
      mystic. Accepted where no playable calling begins with more than four beside its guard, and none goes more than
      three levels without something new to the twelfth | the owner, 28 December
      (asks/2026-12-22-sheet-encyclopedia-loops.md)
    Spec: test/small/duel-loops.test.ts
    In: a calling's trail
    Test: begins with no more than four techniques beside its guard, and gains something at least every three levels
    Status: closed (28 Dec): a warrior begins with Guard, Cleave and Second Wind and comes to Taunt at the second
      level, Sweep at the fourth and the charge at the sixth; a thief comes to Backstab at the second, opening every
      fight hidden, and to Hide at the third; a bard begins with Inspire and Cure, and comes to Charm at the second,
      Taunt at the third, Riposte at the fifth
    When: M22-beta, Game

  Scenario: is offered by the word on its taker's page, which the page says, first of the level's perks
    Spec: test/features/character/a-perk-at-rest.pin.test.ts
    In: Character › A trait's perk
    Test: is offered by the word on its taker's page, which the page says, first of the level's perks

  Scenario: is theirs once taken: what it lets them do is the company's to do, and no more is asked
    Spec: test/features/character/a-perk-at-rest.pin.test.ts
    In: Character › A trait's perk
    Test: is theirs once taken: what it lets them do is the company's to do, and no more is asked
