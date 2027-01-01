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
      December (doc/design/direction-2026-12-01-perks.md (archived: docs-prune-2026-12-28))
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
      perk design, 1 December (doc/design/direction-2026-12-01-perks.md (archived: docs-prune-2026-12-28))
    Status: open (1 Dec)
    How: a direction, after OR-6086's machinery; one card whole first, on a fragment
    When: gamma, Game

  @OR-7885 @P2 @requirement
  Scenario: The Wick triples the duration of light spells and their kin
    Wanted: The Wick (data/catalog/items/arcana.json) "triples the duration of light spells and related abilities" |
      the owner's town encounters, 6 December
    Status: open (6 Dec)
    How: no modifier yet scales a condition's duration by what grants light (src/rules/modifiers.ts); add one
      (a duration multiplier keyed by the condition's grants), read where Effects lays a condition, and set it on
      the Wick's charm; a fragment spec
    When: M22-beta, Instruments

  @OR-7886 @P2 @requirement
  Scenario: The Wick doubles radiant harm on the undead while the sun is down
    Wanted: The Wick "doubles radiant damage against undead while the sun is down" | the owner's town encounters,
      6 December
    Status: open (6 Dec)
    How: no modifier yet multiplies harm by its kind against a trait, nor reads the world's daylight in a fight;
      add a damage multiplier by type and target trait, gated by the fight's light (dark()), and set it on the Wick
    When: M22-beta, Instruments

  @OR-14193 @P3 @requirement
  Scenario: A mystic sets a stone going about the head, and it changes every slot at once
    Wanted: "equip Power stones around their head (a specialized mode of equipping a charm that only the mystic and certain monks can do
      which amplifies all modes at once?)" | the owner, 31 December (asks/2026-12-31-one-figure-looked-at-closely.md; DR-698)
    How: a second way of wearing the same charm, allowed by a skill and not by a name; one stone at first and more with the levels.
      Acceptance: the stone changes one slot for a mage and four for a mystic; the sheet says which, and why it cannot be for the others;
      the figure shows the stones going round
