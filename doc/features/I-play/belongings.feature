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
