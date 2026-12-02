# I. Play › Character development, charms and the Book.
# A capability of the feature map (doc/architecture/feature-map.json): its words, then its proof. A met
# scenario names the spec that proves it (Spec, In, Test); a wanted one says what we add and how
# (doc/architecture/registers.md). Run: bun scripts/features.ts run <this file's name>.
Feature: Charms with identities and properties of their own, fitted or not

  @OR-6086 @P3 @direction
  Scenario: Forbidden Arcana whose restriction reshapes the life
    Wanted: Forbidden Arcana whose restriction reshapes the life: the Unsheathed Sword (no parley or flight once a foe
      is seen), the Closed Eye, the Empty Purse, the Burnt Bridge, the Silent Tongue; acts refused while the card is
      slotted, a gift that is a capability, taken by theft or gift and put down at a price | the perk design, 1
      December (doc/design/direction-2026-12-01-perks.md)
    Status: open (1 Dec)
    How: a direction, on the black cards of data/rules/arcana.kyr
    When: gamma, Game

  @OR-6087 @P3 @direction
  Scenario: The Major Arcana's gifts and drawbacks, and the engine work they need
    Wanted: The Major Arcana's gifts and drawbacks, and the engine work they need: each card a new verb or perception
      and a constitutional constraint while held; new work for the Lovers' shared hit points, the Hanged Man's rewards
      delayed to the next return, the Wheel's unasked reroll by the world, the Magician's casting paid in things,
      Temperance's composed act, the Moon's false row, Justice's forced obligation, the High Priestess's withheld
      shade and the Empress's withering clock; the Hanged Man's painting commissioned; the creation draw: offered only
      to a mystical life (an explicit `mystical` flag), forbidden cards only after a choice the catalog flags
      `difficult`, dealt as a draw (`present: 'draw'`) with each card's painting, gift and bond said plainly | the
      perk design, 1 December (doc/design/direction-2026-12-01-perks.md)
    Status: open (1 Dec)
    How: a direction, after OR-6086's machinery; one card whole first, on a fragment
    When: gamma, Game
