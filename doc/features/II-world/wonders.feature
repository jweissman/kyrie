# II. World › Places to explore.
# A capability of the feature map (doc/architecture/feature-map.json): its words, then its proof. A met
# scenario names the spec that proves it (Spec, In, Test); a wanted one says what we add and how
# (doc/architecture/registers.md). Run: bun scripts/features.ts run <this file's name>.
Feature: Wonders and traps

  Scenario: is the thing, whence it comes, how rare and what for, each a fact of its own
    Spec: test/features/world/a-wonder.pin.test.ts
    In: World › A wonder
    Test: is the thing, whence it comes, how rare and what for, each a fact of its own

  Scenario: is discovered by meeting it in a light, known from then on, and the same on a return and in a replay
    Spec: test/features/world/a-wonder.pin.test.ts
    In: World › A wonder
    Test: is discovered by meeting it in a light, known from then on, and the same on a return and in a replay

  Scenario: is refused where whence, rarity or worth is no wonder's, or where it affords nothing
    Spec: test/features/world/a-wonder.pin.test.ts
    In: World › A wonder
    Test: is refused where whence, rarity or worth is no wonder's, or where it affords nothing

  Scenario: draws only what Kyr can run, each met as it is written to be, and no trap that would kill outright
    Spec: test/marvels.test.ts
    In: wonders and traps
    Test: draws only what Kyr can run, each met as it is written to be, and no trap that would kill outright

  Scenario: keeps a wonder deep in the wild that gives what it has once, and tells the moment before the after
    Spec: test/marvels.test.ts
    In: wonders and traps
    Test: keeps a wonder deep in the wild that gives what it has once, and tells the moment before the after

  Scenario: tells of a wonder deep in the wild at the edge of its wild country, and puts its place on the map
    Spec: test/marvels.test.ts
    In: wonders and traps
    Test: tells of a wonder deep in the wild at the edge of its wild country, and puts its place on the map

  Scenario: puts a wonder within a work past its inner way
    Spec: test/marvels.test.ts
    In: wonders and traps
    Test: puts a wonder within a work past its inner way

  Scenario: lets a trap be understood by looking closely, then sprung from a pole's length off, harming no one
    Spec: test/marvels.test.ts
    In: wonders and traps
    Test: lets a trap be understood by looking closely, then sprung from a pole's length off, harming no one

  Scenario: says what hurt whoever risks a trap: what it did, and the wound
    Spec: test/marvels.test.ts
    In: wonders and traps
    Test: says what hurt whoever risks a trap: what it did, and the wound

  Scenario: names only what the catalog has, where the catalog puts it, and says of every hole what it is
    Spec: test/small/content-cycles.test.ts
    In: the cycles' map
    Test: names only what the catalog has, where the catalog puts it, and says of every hole what it is
    Sources: the owner, 25 December ("we already have a cycle of staves but we could have a cycle of cycles there")

  Scenario: reads the grid of kind by axis from the catalog: a blade's energy its blow's, a wand's school its spell's
    Spec: test/small/content-cycles.test.ts
    In: the cycles' map
    Test: reads the grid of kind by axis from the catalog: a blade's energy its blow's, a wand's school its spell's

  @OR-7210 @P2 @direction
  Scenario: The Mathematical Age's great instruments as singularities that exist in the world
    Wanted: The Mathematical Age's great instruments as singularities that exist in the world: one of each per
      world, with a history, a location, an identity and an extraordinary relationship to an aspect of existence;
      distribution to investigate (a core set, a held-back set, standing-plausible discovery, exceptional
      undertakings); existing whether or not the protagonist finds them, a commoner and a prince learning of them
      differently; five by Atlas affinity (red force, gold correspondence of events, green matter and transformation,
      blue the orrery, violet possibility and planes), each a permanent way of perceiving or intervening, not a bonus,
      some still operating, some intelligences | the owner, 2 December
      (doc/design/direction-2026-12-02-grammar.md (archived: docs-prune-2026-12-28))
    Status: open (2 Dec)
    How: design documents first, then one proving instrument
    When: the grammar of the interface, filed 2 Dec

  @OR-7211 @P2 @direction
  Scenario: The orrery and a progression of permanent astronomical senses
    Wanted: The orrery and a progression of permanent astronomical senses: a bronze orrery under the heavens,
      reusing the sky instrument; senses earned in order (daylight and weather, the calendar, the zodiac and
      constellations, eclipse prediction, an exceptional orrery's configurations, the singular observatory's
      extraordinary perception), coherent with the real calendar and sky, each lasting and changing what the
      protagonist can do (timing a ritual, anticipating a creature); the greatest observatory an ancient intelligence
      still scanning the heavens, its purpose not answered quickly | the owner, 2 December
      (doc/design/direction-2026-12-02-grammar.md (archived: docs-prune-2026-12-28))
    Status: open (2 Dec)
    How: the first proving instrument for OR-7210
    When: the grammar of the interface, filed 2 Dec

  @OR-7344 @P1 @requirement
  Scenario: A wonder met within the first fifteen minutes
    Wanted: A wonder in the first fifteen minutes of play, on the ordinary path from the first town: the orrery
      the obvious one; not resistance from beyond the planes (the opening hours meet little that is extraplanar),
      but a thing of the world's that is plainly more than it | the owner, 3 December
    Status: open (3 Dec)
    How: acceptance: the golden walk and the gold-follower meet a wonder within fifteen minutes of play time, in
      every seed of the slice
    When: M22-beta, Game

  @OR-7345 @P1 @requirement
  Scenario: A find in the first five minutes that changes the page for good
    Wanted: Within the first five minutes, something found that changes the interface permanently: a lens granted
      by a thing the character finds or is given (the rail rises only for what is genuinely earned by a find) |
      the owner, 3 December
    Status: open (3 Dec)
    How: acceptance: the golden walk earns a lens by a find within five minutes of play time, and the page draws
      it from then on, through saves
    When: M22-beta, Game

  @OR-7400 @P2 @requirement
  Scenario: A wonder whose gift is a lasting raise of a quality, or a granted passive, is drawn and gives it
    Wanted: 21 Orsino wonders are never drawn because their effect is a lasting raise of a quality ("upgrade") and 2
      because it is a granted passive (seeing_stone, life_tree, whispering_tree, soul_mirror, phoenix_heart,
      starfall_crystal, storm_core…): 34 of 80 wonders unused (src/registry/orsino-world.ts:168,
      RegionMarvels.wonders) | the content-wiring audit's ninth rank, 3 December
      (doc/architecture/audits/content-wiring-2026-12-03.md (archived: docs-compact-2026-12-28))
    Status: open (3 Dec)
    How: a wonder's upgrade expressed as a perk granted at the wonder (Mercy's legendary and legend tiers, declared
      and unused); a world act or effect that grants a perk; each wonder its met-line in scenes/wonders.json;
      acceptance: RegionMarvels draws them, and a spec meets one and finds the perk held after, through a save
    When: M22-beta, World

  @OR-8362 @P2 @requirement
  Scenario: Worn by make: an armour says who may wear it
    Wanted: An armour's own wornBy (callings or traditions) overriding a calling's list of armour ids, so that Elven
      Chain Mail is a mage's and a thief's, and the Armor of the Arcane a mage's. Acceptance: a fragment where a mage
      wears elven chain and not banded mail | the owner, 12 December (asks/2026-12-12-caster-sets.md (archived: docs-decisions-2026-12-28);
      doc/design/caster-sets-2026-12-12.md (archived: docs-prune-2026-12-28))
    Status: open (12 Dec)
    When: M23, Game

  @OR-8363 @P2 @requirement
  Scenario: The four starting sets in the catalogue: Ranging Days, Arms of Elvenkind, the Blacksuit, Modern Medium
    Wanted: Each piece in the item catalogue with what it does today (its slot, modifiers, armour, grants) and its
      unsupported effects said honestly; each naming its set; the sets drawn whole in the Keeper's Book; none placed on
      a treasure table until the world gate is read. Acceptance: the fifteen pieces loaded and validated; the book draws
      each set | the owner, 12 December (asks/2026-12-12-caster-sets.md (archived: docs-decisions-2026-12-28);
      doc/design/caster-sets-2026-12-12.md (archived: docs-prune-2026-12-28))
    Status: open (12 Dec)
    When: M23, World

  @OR-8364 @P3 @requirement
  Scenario: A power a day, a save against a kind, and a set's bonus
    Wanted: Charges that return at dawn by the world's clock (silence once a day, a command a day, a wall of force
      twice); a save against one kind of thing (+4 against fear, on the conditions' fear ladder); a bonus for two or
      more of a set's pieces worn together. Each proved by one piece of the four sets. Acceptance: three fragments, one
      each | the owner, 12 December (asks/2026-12-12-caster-sets.md (archived: docs-decisions-2026-12-28);
      doc/design/caster-sets-2026-12-12.md (archived: docs-prune-2026-12-28))
    Status: open (12 Dec)
    When: M23, Game

  @OR-11450 @P3 @requirement
  Scenario: A great staff for each school still without one
    Wanted: The schools' cycle of staves (data/catalog/cycles.json, great_staves) has no staff of enchantment, illusion
      or divination. One is written only where it is best at something of its own in the duels
      (scripts/balance/duels.ts) and holds a spell of its school that runs; divination waits on its school, which has
      three spells. Acceptance: the cycle's hole closed, the staff best in one reading of nine and no staff best in
      more than half | the owner, 25 December ("we already have a cycle of staves")
    Status: open (25 Dec)
    When: M23, World

  @OR-11451 @P3 @requirement
  Scenario: Rings of energy resistance, a cycle over the SRD's five energies
    Wanted: The SRD's rings of energy resistance are a cycle over fire, cold, electricity, acid and sonic in three
      grades (10, 20, 30). The catalog has the Ring of the Firmament alone, which holds off three at once, and no ring
      against acid or thunder. Made from one table (energy by grade), never fifteen entries by hand; each proved against
      a creature that deals its energy. Acceptance: the grid's ring by energy row (scripts/census/cycles.ts) full for
      the five | the owner, 25 December ("trying to find cycles -- magic rings, swords")
    Spec: test/item-gaps.test.ts
    In: what the item audit found the runtime left undone
    Test: turns ten, twenty or thirty points of the matching dragon breath only while worn
    Status: closed (25 Dec). The table in data/catalog/implements.json feeds the catalog and the loot tiers.
    When: M23, World

  @OR-11452 @P2 @requirement
  Scenario: Blades that carry an energy: the SRD's flaming, frost, shock and thundering
    Wanted: An axis of the arms' overlay (data/catalog/item-variations.json) that adds a blow's energy, +1d6 of it on
      a hit, with the SRD's four as its values; an overlay has no field for a hook today. Each proved against a kind
      weak to its energy and a kind indifferent; drawn rarely, with what it moves in loot draws measured before it
      lands. Acceptance: the grid's blade by energy cells for cold and sonic filled by the axis | the owner, 25
      December ("trying to find cycles -- magic rings, swords")
    Status: open (25 Dec)
    When: M22-beta, World

  @OR-11453 @P3 @requirement
  Scenario: A wand for each low spell worth carrying, from one table
    Wanted: Three wands stand (Magic Missile, Cure Minor Wounds, Paralyzing Touch): five schools and nine energies have
      none. A wand is its spell and its charges, so the rest are a table's work (spell, charges, worth), each placed
      in a shop or a tier and proved by its spell's own spec. Acceptance: the grid's wand rows
      (scripts/census/cycles.ts) filled where a spell of the first three levels runs | the owner, 25 December
      ("multiplied from tables, not written one by one", DR-395)
    Spec: test/fight-carried.test.ts
    In: a thing that casts a spell
    Test: lets a warrior cast each worked wand on its intended side and spends one charge
    Status: closed (25 Dec). The table in data/catalog/implements.json feeds the catalog and the loot tiers.
    When: M23, World

  @OR-9206 @P3 @requirement
  Scenario: A lone tower is painted for any weather, and for night
    Wanted: A lone tower painted for any sky and for night. Cloudtower's one painting (scene-lone-tower) is sunlit; since OR-9040 (defects11-1219) a site whose own paintings fit no sky shows its own with the weather set aside, a sunlit tower under rain, and at night still the land's night painting, no tower: the ruling (paintings answer the weather) wants a weather-free painting that contradicts no sky, and one for night | the lead, on defects11-1219's report, 21 December
    Status: open (21 Dec): a commission (art): scene-lone-tower weather-free and at night, in the corpus's manner; then OR-9040's fallback narrowed to it
    When: M22-beta, World
