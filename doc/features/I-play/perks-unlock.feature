# I. Play › Character development, charms and the Book.
# A capability of the feature map (doc/architecture/feature-map.json): its words, then its proof. A met
# scenario names the spec that proves it (Spec, In, Test); a wanted one says what we add and how
# (doc/architecture/registers.md). Run: bun scripts/features.ts run <this file's name>.
Feature: Perks that make possible what was impossible

  Scenario: every perk declared in Mercy changes what its holder can do
    Spec: test/small/perk-forms.test.ts
    In: the perk form
    Test: changes play by every effect of every perk: its holder can do what one without it cannot

  Scenario: a perk's glyph is its own among perks, and an emblem
    Spec: test/small/perk-forms.test.ts
    In: the perk form
    Test: gives every major perk a glyph of the emblems, and no two perks the same one

  Scenario: the perk map counts what each perk touches, and its coverage only rises
    Spec: test/small/perk-map.test.ts
    In: the perk map
    Test: holds its coverage: elements with a boost and elements with a trade-off never fall

  @OR-6096 @P2 @direction
  Scenario: A lens perk for each Atlas colour: its holder perceives that colour's opportunities farther off
    Wanted: A lens perk for each Atlas colour (the owner, 1 December: "see the lens even in act I"): a perk effect
      `Perceive <aspect> <n> places off`, lowered to a Reach of the Atlas (data/rules/atlas.mercy) by the perk, and
      Perception.range reading reaches beyond companionship | the perk map, 1 Dec
    Status: open (1 Dec)
    How: wave one gives each colour a perception perk (checks, saves, search); the Atlas's Reach is read only for
      companions today (src/presentation/perception.ts), so a lens effect has nothing to change yet
    When: M22-beta, Game

  @OR-6097 @P2 @requirement
  Scenario: The perk map's gaps filled: profession microperks, school and order paths, peoples, standings, terrains
    Wanted: The perk map's gaps (doc/architecture/perk-map.md): a microperk for each profession kind, several perks
      along each school's and order's path, a perk for each people and standing, and colour × terrain builds beside
      Howdy, Sheriff | the owner, 1 December (owner-perks-1201)
    Status: open (1 Dec)
    How: each written in data/rules/perks.mercy, `for each` a domain where it repeats (a profession kind, a school);
      the census's ratchet (doc/architecture/perk-map.json) raised with each wave
    When: M22-beta, Game

  @OR-6098 @P3 @requirement
  Scenario: A spell's glyph read from what its Kyr effects do: a sub-school's where one fits, else its school's
    Wanted: A spell's glyph read from what its Kyr effects do (a conjuration that travels a teleport glyph, one that
      summons `summon`), falling back to the school's; inferred, never declared per spell, with placeholder glyphs
      for those the emblems lack (teleport, call) each filed for a drawing | the owner, 1 December (via the lead)
    Status: open (1 Dec)
    How: SpellSchools.emblem (src/presentation/spell-schools.ts) asks the spell's effects first; test/small/
      spell-school-glyphs extended
    When: M22-beta, Game

  @OR-6100 @P3 @direction
  Scenario: An animal affinity for each species with a portrait, offered by contact
    Wanted: An animal affinity perk for each of the 81 species of data/paintings/animals.json, written as one Mercy
      table over the species, each row its effect in Kyr: a verb or a sense suited to the animal (the owl sees in the
      dark, the bat senses a dark room by sound, the otter swims as it walks, the mole digs through earth walls and
      rubble, the spider climbs sheer walls, the crow finds small valuables in a room searched, the fox a way out of a
      room it entered, the hedgehog's ambushed first blow does nothing, the salt ox carries double, the lantern-neck
      its own light); its glyph the species' portrait; offered at the next level once the life has befriended,
      studied or defeated one (a condition that reads the world), rangers and druids beginning with one | the owner,
      1 December, "just for fun" (via the lead)
    Status: open (1 Dec)
    How: the Perk form takes a `for each species` row table (MercyPerks.expand) and a condition read from the world
      (a contact fact: befriended, studied, slain), which Advancement cannot read today (it is given the creature
      alone); the glyph rule widened to a portrait; the effects today's engine holds (digging, climbing, light, the
      search) written first, the rest each a seam of its own (darkness unseen, swimming, carrying, the ambush), never
      a fake bonus; a fragment spec for owl, otter, mole, crow and hedgehog; the perk map counting the family
    When: M22-beta, World
