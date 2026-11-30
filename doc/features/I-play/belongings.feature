# I. Play › The company.
# A capability of the feature map (doc/architecture/feature-map.json): its words, then its proof. A met
# scenario names the spec that proves it (Spec, In, Test); a wanted one says what we add and how
# (doc/architecture/registers.md). Run: bun scripts/features.ts run <this file's name>.
Feature: Belongings with a history

  Scenario: is taken from in the pack, not the scene, for every client
    Spec: test/features/interface/fallen-pack.pin.test.ts
    In: a fallen companion's pack
    Test: is taken from in the pack, not the scene, for every client

  Scenario: an item has its history and maker, said when it is looked at, and a use beyond its numbers
    Wanted: an item has its history and maker, said when it is looked at, and a use beyond its numbers
    Toward: test/features/character/creation-and-checks.pin.test.ts (Character › Inventory with textual presence:
      it.todo)

  @OR-1203 @P2 @direction
  Scenario: Group configuration bonuses (Orsino's party formations and complementary roles) not carried…
    Wanted: Group configuration bonuses (Orsino's party formations and complementary roles) not carried into Kyrie
      clearly: a company's configuration grants named bonuses, first-class in the runtime, proved by Tethys's crew and
      taken back by Westernesse (a war-band's formation) | the owner, 26 November
      (doc/design/direction-2026-11-26-tethys.md)
    Status: open (26 Nov)
    How: a direction, with Tethys's next slice
    When: M22-beta, Instruments

  @OR-460 @P3 @requirement
  Scenario: The wonders met have no place in the Book
    Wanted: The wonders met have no place in the Book: a wonder's discovery is known and kept, but the Notes leave it
      out (they carry what still holds of the day's business, FH-25), so a player cannot look back over the wonders
      met. Wanted: the Book's own place for them, by the facts each wonder keeps (whence, how rare, what for) |
      OR-440, 24 Nov
    Status: open (24 Nov)
    When: M22-beta, Game

  Scenario: raises a quality by one carried and by two worn, and lends its technique in a fight, once a day at a cost
    Spec: test/features/character/the-black-cards.pin.test.ts
    In: Character › The black cards
    Test: raises a quality by one carried and by two worn, and lends its technique in a fight, once a day at a cost

  Scenario: is learnt carried three days: what it raises is raised for good, once
    Spec: test/features/character/the-black-cards.pin.test.ts
    In: Character › The black cards
    Test: is learnt carried three days: what it raises is raised for good, once

  Scenario: the Masked Heart: a coin a day, none will follow, and no grudge outlasts the company's leaving
    Spec: test/features/character/the-black-cards.pin.test.ts
    In: Character › The black cards
    Test: the Masked Heart: a coin a day, none will follow, and no grudge outlasts the company's leaving

  Scenario: the Horned Bride: she eats twice, none who sees her yields, and she keeps the watch
    Spec: test/features/character/the-black-cards.pin.test.ts
    In: Character › The black cards
    Test: the Horned Bride: she eats twice, none who sees her yields, and she keeps the watch

  Scenario: the Bonfire: a fever, it will not be hidden, and it burns in the dark
    Spec: test/features/character/the-black-cards.pin.test.ts
    In: Character › The black cards
    Test: the Bonfire: a fever, it will not be hidden, and it burns in the dark

  Scenario: offers each card in each of the five tiers on its bearer's page, one card to a tier
    Spec: test/features/character/the-book-tiers.pin.test.ts
    In: Character › A card in the book
    Test: offers each card in each of the five tiers on its bearer's page, one card to a tier

  Scenario: in skills gives its skill, and in abilities its knack, for as long as it is set there
    Spec: test/features/character/the-book-tiers.pin.test.ts
    In: Character › A card in the book
    Test: in skills gives its skill, and in abilities its knack, for as long as it is set there

  Scenario: in spells and effects holds off its first price, and in legend turns its second to a name
    Spec: test/features/character/the-book-tiers.pin.test.ts
    In: Character › A card in the book
    Test: in spells and effects holds off its first price, and in legend turns its second to a name

  @OR-2621 @P3 @direction
  Scenario: Named wonders still restate a base weapon (the restated-weapon lint's baseline
    Wanted: Named wonders still restate a base weapon (the restated-weapon lint's baseline: the Warden's blade a
      shortsword's stats with 1d2, the darkwood staff a staff's with its spell bonus), and nothing draws an overlay: a
      deep's cache, a hoard or a smith's stock never holds a +1 or a great or a silver weapon, the arcana's charms are
      no graft overlay yet, and the handbook lists no item variation | OR-2620's closing, 29 November
      (lizardfolk-1129)
    Status: open (29 Nov)
    How: acceptance: the two named wonders as their base and overlays (or a reason each is its own); a loot table
      drawing an overlay by depth (the SRD's treasure by level) and a smith selling one; the PHB's item variations
      table
    When: M23, rules

  Scenario: raise charisma and wisdom, one carried and two worn, and lend the Fair Face and the Long Frost
    Spec: test/features/character/aphrodite-and-winter.pin.test.ts
    In: Character › Aphrodite and Winter
    Test: raise charisma and wisdom, one carried and two worn, and lend the Fair Face and the Long Frost

  Scenario: Aphrodite: every eye is on you, and whoever knows you forgives you once you are out of sight
    Spec: test/features/character/aphrodite-and-winter.pin.test.ts
    In: Character › Aphrodite and Winter
    Test: Aphrodite: every eye is on you, and whoever knows you forgives you once you are out of sight

  Scenario: Winter: a ration spoils each day, none will join, and the cold keeps you awake
    Spec: test/features/character/aphrodite-and-winter.pin.test.ts
    In: Character › Aphrodite and Winter
    Test: Winter: a ration spoils each day, none will join, and the cold keeps you awake

  @OR-4500 @P3 @requirement
  Scenario: Aphrodite's jealousy met with a companion beside, and the card step looked at
    Wanted: Aphrodite's first price (no one joins while a companion travels with the company: data/rules/arcana.kyr's
      aphrodite_jealous) proved where a companion is a member, which a fragment cannot yet make (companion(member) is
      set only by the session when a recruit joins); and creation's card step, five cards and None of them, looked at
      on a contact sheet at 1366×650 and 390×844 (the standings walk now pictures it: bun scripts/contact-sheets.ts
      --walks standings; no browser on the builder's machine, 29 November) | the cards' integration, 29 November
    Status: open (29 Nov)
    How: a fragment harness that seats a companion; the contact sheet run in CI's contact-sheets job
    When: M22-beta, Game

  @OR-4501 @P3 @direction
  Scenario: Black cards whose prices are their own
    Wanted: The five black cards' prices and gifts drawn from a few hooks, so that three repeat: Aphrodite's every
      eye on you is the Bonfire's will not be hidden, Winter's none will join is the Masked Heart's, and Winter's
      wakefulness is the Horned Bride's watch. Give Aphrodite and Winter hooks of their own (a bond that binds, a fire
      that cannot warm) once the rules have them | the cards' integration, 29 November
    Status: open (29 Nov)
    How: direction
    When: M22-beta, Game

  @OR-4502 @P3 @requirement
  Scenario: A black card's daily price asked only where someone holds the card
    Wanted: Aphrodite's and Winter's daily prices (a ration spoiled, none joining) are asked each day over the golden
      walk though no one holds either card: the reads census's rules rose 4,886 -> 4,924 with them (test/reads-census).
      Hold each card's rules to its holder, so that a card no one has drawn costs nothing | the cards' landing, 30
      November
    Status: open (30 Nov)
    How: the rule held idle on the card's holding (RuleTimers or the rule's own condition)
    When: M22-beta, Instruments
