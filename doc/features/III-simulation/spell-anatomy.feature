# III. Simulation › Religion, magic and transformation.
# A capability of the feature map (doc/architecture/feature-map.json): its words, then its proof. A met
# scenario names the spec that proves it (Spec, In, Test); a wanted one says what we add and how
# (doc/architecture/registers.md). Run: bun scripts/features.ts run <this file's name>.
Feature: Spells and rites with targets, needs, costs, durations and consequences

  Scenario: A caster can sustain a wall after its first targets have taken damage
    Spec: test/spell-areas.test.ts
    In: concentration and disbelief
    Test: holds the wall in place without paying again and starts its tail on release

  Scenario: A witness who sees through one figment must test a new one
    Spec: test/spell-areas.test.ts
    In: concentration and disbelief
    Test: remembers each witness separately and resets disbelief on a fresh casting

  Scenario: A sensor keeps its remaining minutes after a reload
    Spec: test/high-field-magic.test.ts
    In: scouting and magical writing
    Test: scouts without a visit and moves only a mobile eye, alerting a watcher on its return

  Scenario: A private phase door spends a charge when the company crosses
    Spec: test/passage-spells.test.ts
    Test: spends a phase door crossing in the wizard and Travel books

  Scenario: A moving sphere can strike the same foe on successive rounds
    Spec: test/spell-areas.test.ts
    In: magic of sound, force and flame
    Test: sustains against the same target for one slot

  Scenario: A caster can actually learn each spell counted in the migration
    Spec: test/spell-lists.test.ts
    In: the same spell on different lists
    Test: can teach every counted title at its printed level to a playable specialist

  Scenario: A ward cannot absorb the divine share of Flame Strike
    Spec: test/divine-corrections.test.ts
    In: the broader cleric book
    Test: keeps divine damage out of fire absorption, including on an odd roll

  Scenario: Fire resistance spares the divine part of Flame Strike
    Spec: test/divine-corrections.test.ts
    In: the broader cleric book
    Test: keeps the divine share of one Flame Strike through fire resistance

  Scenario: A borrowed domain prayer spends its own slot
    Spec: test/spell-lists.test.ts
    In: prayers from shared lists
    Test: spends the printed domain slot for each borrowed battle spell

  Scenario: Each calling defends against spells at its own rate
    Spec: test/arcane-corrections.test.ts
    In: class saves against spells
    Test: rolls all three base saves for every calling through level twenty

  Scenario: Tactics forecast the chance of a failed save
    Spec: test/arcane-corrections.test.ts
    In: class saves against spells
    Test: forecasts the same chance of blindness as the twenty Fortitude rolls

  Scenario: Sleep as the SRD has it: a burst, a save, a difficulty
    Spec: test/sleep.test.ts
    In: Sleep, by the SRD's numbers
    Test: is a first-level burst, saved against at the SRD's difficulty

  @OR-9692 @P2 @direction
  Scenario: A compositional spell catalogue: medium, form and operation apart, the dimensions as coverage instruments
    Wanted: "Distinguish the magical medium from the form, operation, school, family, target, duration and scale of an
      effect. A lance is a form; sound, fire and light are possible media. Use these dimensions to organize, inspect,
      vary and develop the existing spell corpus. Do not blindly generate the Cartesian product. Families should share
      operative laws of the simulation. Light illuminates and interacts with perception. Sound propagates and may alert
      other creatures. Illusions deceive particular senses. Magic can affect objects, structures, places and
      relationships where its nature warrants it. Prefer shared rules and authored effect compositions over bespoke
      native mechanics for individual spells." And: "Establish the dimensions of spell design as coverage instruments:
      tradition, school, subschool, medium, operation, form, target, duration, scale, inscription and potency. Produce
      cross-sectional and pairwise coverage reports from the actual spell catalogue … Distinguish deliberate exclusions
      from unexamined gaps. Preserve the adopted SRD schools and subschools while separately recognizing their
      underlying operations and methods … First complete the literal modelling of the inherited SRD and relevant Orsino
      material … A catalogue approaching a thousand meaningfully integrated spells is an interesting aspirational
      target." Acceptance: each spell of the catalogue given its dimensions; the pairwise report generated, its holes
      each a deliberate exclusion or a gap; one medium's shared law (sound heard beyond its place) met by every spell of
      that medium | the owner, 23 December (asks/2026-12-17-design-threads.md)
    Status: open (23 Dec)
    How: the figments' senses (data/rules/figments.kyr, OR-8585) the first shared law; light's level and sound's
      carrying next (OR-8334, OR-8348)
    Note: 25 December (content-1225): the acceptance's last clause is met for sound. Every spell whose harm is sonic is
      heard in the next rooms and breaks what is brittle, by two rules of data/rules/elements.kyr and no spell's own
      (test/small/sound-carries.test.ts, test/small/sound-breaks.test.ts). Open: the dimensions and their reports
    When: M22-gamma, Game

  @OR-9873 @P2 @requirement
  Scenario: Zephyrwild brought over from Orsino
    Wanted: Orsino's high-level spells brought over where the rules can play them: "I feel like we didn't actually bring
      over all the high-level spells from Orsino" | the owner, 24 December (asks/2026-12-17-spells.md)
    Spec: test/zephyrwild.test.ts
    In: Zephyrwild, brought over from Orsino
    Test: carries the caster and every ally, hasted, flying and enlightened, and no foe
    Status: closed (24 Dec, spells-1224): the translator reads Orsino's ["self", "allies"] as the whole company
      (party), and Zephyrwild (divine 8, Ocean) plays; the nineteen still missing are listed by level with what blocks
      each (doc/architecture/mission-22/beta/spells-orsino.md (archived: docs-prune-2026-12-28)), their blockers filed
      by shared mechanic (OR-9877 to
      OR-9885)
    When: M22-beta, Game

  @OR-9874 @P2 @requirement
  Scenario: The spells' structure as the SRD has it
    Wanted: "a pass on SRD alignment of existing spell corpus" | the owner, 24 December (asks/2026-12-17-spells.md)
    Spec: test/srd-spell-structure.test.ts
    In: the spells' structure, as the SRD has it
    Test: stands each spell of the pass at the SRD's school, and at its level where that moves no draw
    Status: closed (24 Dec, spells-1224): 39 spells mended in data, 27 to the SRD's school and 18 to its level, where no
      draw a life begins with moves and no creature casts it; structure passing 48 of 123 to 74. What each does is
      Orsino's still (OR-9887)
    When: M22-beta, Game

  @OR-9875 @P2 @requirement
  Scenario: The spells' levels and schools the SRD's where they move draws
    Wanted: 29 spells stand at a level other than the SRD's, and 8 in another school, where moving them moves the draws
      a life begins with (spells of the first three levels and cantrips), what a creature casts or what a company does
      (Raise Dead, 4 to 5, would put a company's raising afield off from the seventh level to the ninth): Haste (5 to 3),
      Invisibility (6 to 2), Enlarge (4 to 1), False Life (4 to 2), Prismatic Spray (2 to 7), Mind Blank (2 to 8), Curse
      (0 to 3, sixteen creatures), Heal (5 to 6, five creatures), Dancing Lights (an illusionist's cantrip, evocation) …
      (spells-orsino.md). How: measure each move's draws (the creation pins, SpellSelection's ranked draw) and its
      casters (Battle's level gate) first, then land them in one batch with the kept traces re-pinned | spells-1224
    Spec: test/srd-spell-structure.test.ts
    In: the spells' structure, as the SRD has it
    Test: stands each spell of the pass at the SRD's school, and at its level where that moves no draw
    Status: closed (25 Dec). The study lists move 39 levels and nine schools. See spell-studies.md for draws,
      existing casters and the test of Raise Dead at levels eight and nine.
    When: M22-beta, Game

  @OR-9876 @P3 @direction
  Scenario: Two traditions against the SRD's class lists
    Wanted: 19 spells are on no list of the class their tradition stands for: the druid's prayers (Barkskin, Entangle,
      Spike Growth, Goodberry, Hold Animal), a wizard's spell Orsino gives to clerics (Cloudkill, Stoneskin, Vampiric
      Touch, Sunburst …), a cleric's given to mages (Augury, Earthquake, Fire Storm, Silence, Glyph of Warding). Kyr has
      arcane and divine where the SRD has a list a class; whether a druid's list and the bard's come apart is a
      direction, not a defect | spells-1224 (spells-orsino.md)
    Status: open (24 Dec)
    When: M22-gamma, Game

  @OR-9877 @P2 @requirement
  Scenario: A spell turned back on its caster
    Wanted: Spellturning (arcane 7), Shadow Form (divine 8) and Perfect Turning (arcane 9) lay Orsino's spellturn: a
      spell aimed at the holder is turned back on its caster, one time in two (three in four for the greater). Kyr has
      the damage reflected (reflect) but no spell turned. Wanted: a spell's aim turned by a condition, three spells
      brought over by it | spells-1224 (spells-orsino.md)
    Status: open (24 Dec)
    When: M22-beta, Game

  Scenario: A borrowed body leaves the same wounded person
    Spec: test/arcane-corrections.test.ts
    In: the body under a spell
    Test: borrows a black bear’s physical scores for self or ally and keeps wounds on return

  Scenario: A choice of bodies for the recipient
    Spec: test/arcane-corrections.test.ts
    In: the body under a spell
    Test: names seven forms and offers a first-level friend the mouse and eagle

  Scenario: A spider can leave a rope for the return climb
    Spec: test/field-magic.test.ts
    In: a borrowed body on the road
    Test: descends a shaft with one casting at the obstacle and keeps the route open after expiry

  Scenario: The bear rolls three attacks for one action
    Spec: test/arcane-corrections.test.ts
    In: the body under a spell
    Test: uses the bear routine for one action and keeps the caster’s attack progression

  Scenario: An enchanted blade waits for its owner to return to human shape
    Spec: test/field-magic.test.ts
    In: magic on a particular weapon
    Test: keeps the same enchanted blade through eagle form, a reload and expiry

  Scenario: A weapon carries the priest’s spell to another hand
    Spec: test/field-magic.test.ts
    In: the effects of magic on a particular weapon
    Test: retains the priest’s disruption save and Hit Dice limit after a handoff and reload

  Scenario: A wizard recalls an actual casting after a reload
    Spec: test/field-magic.test.ts
    In: wizard preparation and travel
    Test: recalls a real cast through a reload and excludes spells learned or cast later

  Scenario: The reader remembers the writer after the rune disappears
    Spec: test/high-field-magic.test.ts
    In: magical signatures
    Test: reveals a permanent rune and remembers its writer after dismissal and a reload

  Scenario: Metal armour catches an electric orb
    Spec: test/arcane-migration.test.ts
    In: supplement spells
    Test: ties the electric orb rider to a hit, metal armour and a failed save

  Scenario: The mouse can leave a door open
    Spec: test/metamorphosis.test.ts
    In: Metamorphosis
    Test: slips under a door as a mouse and leaves the bolt open when the form ends

  Scenario: The shark breathes beneath the water
    Spec: test/metamorphosis.test.ts
    In: Metamorphosis
    Test: takes shark form on the road at either spell duration and breathes underwater until expiry

  Scenario: The bite carries the creature’s special attack
    Spec: test/metamorphosis.test.ts
    In: Metamorphosis
    Test: borrows a wolf trip, a constrictor hold and spider venom only on landed bites

  Scenario: The companion with hands takes the lock
    Spec: test/melded-gear.test.ts
    In: Melded gear
    Test: keeps tools and training through a change and leaves the lock to another companion

  Scenario: The staff stays with the mouse
    Spec: test/melded-gear.test.ts
    In: Melded gear
    Test: keeps a staff in the pack without letting a mouse put it down

  Scenario: A melded staff lends no spell
    Spec: test/metamorphosis.test.ts
    In: One casting in many bodies
    Test: lists a staff’s power only while its bearer can use it

  Scenario: Shapechange includes the earlier forms
    Spec: test/metamorphosis.test.ts
    In: Metamorphosis
    Test: offers seven animal shapes and the dragon at the summit of both books

  Scenario: A free change on each later turn
    Spec: test/metamorphosis.test.ts
    In: One casting in many bodies
    Test: switches once on later turns in both books without losing the ordinary action

  Scenario: The saved spell can still change bodies
    Spec: test/metamorphosis.test.ts
    In: One casting in many bodies
    Test: changes on the road with an empty slot and keeps the original expiry across a reload

  Scenario: A scout charts a route without a visit
    Spec: test/metamorphosis.test.ts
    In: One casting in many bodies
    Test: charts a path by air while the company stays behind

  Scenario: Worn gear returns intact
    Spec: test/metamorphosis.test.ts
    In: One casting in many bodies
    Test: melds armour, shield and weapon hooks until the animal returns to its own body

  @OR-9878 @P2 @requirement
  Scenario: A creature in another form
    Wanted: Polymorph (arcane 5), Heteraeos (divine 6, which casts Polymorph Other) and Shapechange (arcane 9) replace a
      creature's statistics, blows and hit points with a form's (Orsino's effectiveStats, effectiveWeapon,
      recalculateHp); Kyr's conditions only add to them. Wanted: a form as a condition that stands in for the body's
      statistics while it lasts, the three brought over by it | spells-1224 (spells-orsino.md)
    Note: Seven animals lend their bodies in combat and on the road. Shapechange also offers a dragon.
      A bite can trip, hold or poison. Animal forms meld worn equipment. Shapechange permits
      repeated changes. Animals cannot handle ordinary tools or work locks. Health rules,
      speech and the anatomy of other bodies remain open.
    Status: open (29 Dec)
    When: M22-gamma, Game

  @OR-9879 @P2 @requirement
  Scenario: Figments that fight
    Wanted: Minor Image (arcane 0), Image (arcane 4) and Weird (arcane 9) summon with Orsino's phantasmal aspect: a
      figure that fights until it is seen through. Kyr's summons are real; its figments deceive the senses
      (data/rules/figments.kyr, OR-8585) and do not fight. Wanted: a phantasmal summon, its blows those of a figment,
      the three brought over by it | spells-1224 (spells-orsino.md)
    Status: open (24 Dec)
    When: M22-gamma, Game

  Scenario: Toxicity and Greater Toxicity poison each weapon hit
    Spec: test/effects.test.ts
    In: Orsino spell effects
    Test: adds poison to each hit for ten turns, subject to poison resistance
    Sources: OR-9880, divineSpell:toxicity and divineSpell:greater_toxicity

  @OR-9880 @P3 @requirement
  Scenario: Electrostatic Field strikes a foe on approach
    Wanted: Electrostatic Field (divine 7) strikes whoever comes near (onEnemyEnter). A fight needs a moment for
      entering reach to trigger the aura | spells-1224 (spells-orsino.md)
    Status: open (25 Dec)
    When: M22-gamma, Game

  @OR-9881 @P3 @requirement
  Scenario: A spell that makes a thing
    Wanted: Goodberry (divine 0) and Create Poison (divine 2) put a thing in the caster's hands (Orsino's acquireItem);
      Kyr's spells make no item. Wanted: a spell's effect that makes a thing, carried after, the two brought over by it
      | spells-1224 (spells-orsino.md)
    Status: open (24 Dec)
    When: M22-beta, Game

  @OR-9882 @P2 @requirement
  Scenario: Dispel Magic
    Wanted: Dispel Magic (arcane 2; the SRD's third) ends every condition on one, friend or foe; Kyr's targets are a
      side's, never any one. Wanted: a target at any one, and the SRD's dispel (a caster-level check against each
      spell's), the spell brought over at the SRD's level | spells-1224 (spells-orsino.md)
    Spec: test/effects.test.ts
    In: controlled English effect resolution
    Test: casts Dispel Magic at a selected ally or foe and spends a spell slot
    Status: closed (25 Dec). The ledger now reads the installed third-level spell and its dispel check.
    When: M22-beta, Game

  @OR-9883 @P3 @requirement
  Scenario: Time Stop
    Wanted: Time Stop (arcane 8; the SRD's ninth) gives the caster turns no one else has (extraTurns), with no reaction
      answering them; Kyr's turns come in order only. Wanted: turns taken outside the order, the spell brought over at
      the SRD's level | spells-1224 (spells-orsino.md)
    Status: open (24 Dec)
    When: M22-gamma, Game

  @OR-9884 @P2 @requirement
  Scenario: Maze
    Wanted: Maze (arcane 8) banishes a foe to a labyrinth (its condition, mazed, plays), but never an inanimate one
      (Orsino's notTrait); the effect language names the creatures an effect touches ("only on undead"), never those it
      spares. Wanted: an effect barred by a trait ("not on inanimate"), and Maze brought over by it: the cheapest of the
      missing | spells-1224 (spells-orsino.md)
    Spec: test/effects.test.ts
    In: Orsino spell effects
    Test: spares inanimate targets both on the menu for Maze and when an effect falls on a group
    Status: closed (25 Dec). Maze uses Orsino's Will save and hundred rounds, sparing inanimate foes.
    When: M22-beta, Game

  @OR-9885 @P3 @requirement
  Scenario: Mind Reading
    Wanted: Mind Reading (arcane 3; the SRD's Detect Thoughts, second) lets the caster read thoughts (readThoughts), a
      modifier no fight reads. Wanted: it said as what it is, a knowing of a mind in conversation (the insight a talk
      offers), and brought over there | spells-1224 (spells-orsino.md)
    Status: open (24 Dec)
    When: M22-gamma, Game

  @OR-9887 @P2 @requirement
  Scenario: The spells' resolution as the SRD has it
    Wanted: Of the 123 spells with an SRD counterpart, 83 fail in what is rolled and what it does: duration 66 differ,
      the difficulty 54, the target 53, the save 42, spell resistance 35, the dice 26 (bun scripts/srd-fidelity.ts).
      Each converted as a proof case with its behaviour test (srd-proving-cases.md), as the 39 proved were; the most
      cast first. Range is not measured: Kyr's field has no distances | spells-1224 (spells-orsino.md)
    Status: open (24 Dec)
    When: M22-beta, Game

  Scenario: carries the caster and every ally, hasted, flying and enlightened, and no foe
    Spec: test/zephyrwild.test.ts
    In: Zephyrwild, brought over from Orsino
    Test: carries the caster and every ally, hasted, flying and enlightened, and no foe

  Scenario: stands each spell of the pass at the SRD's school, and at its level where that moves no draw
    Spec: test/srd-spell-structure.test.ts
    In: the spells' structure, as the SRD has it
    Test: stands each spell of the pass at the SRD's school, and at its level where that moves no draw

  Scenario: The mage can call the wider family of elementals beside the cleric's four
    Spec: test/summoning.test.ts
    In: summoning
    Test: keeps the two summons of elementals distinct and calls a living ally from each
    Sources: OR-8666, arcaneSpell:summon_elemental

  Scenario: Polar Ray answers armour with a ranged touch
    Spec: test/ray-of-frost.test.ts
    In: Polar Ray
    Test: strikes by ranged touch for one cold die per caster level up to twenty-five, without a save
    Sources: OR-9887, spell:polar-ray

  Scenario: A protective circle needs a bearer
    Spec: test/spell-groups.test.ts
    In: accepting or resisting a spell
    Test: loses the entire emanation when the bearer saves or resists

  Scenario: A priest steadies another companion every four levels
    Spec: test/spell-groups.test.ts
    In: accepting or resisting a spell
    Test: adds one subject per four full levels to both parts of Remove Fear

  Scenario: Learning a stronger spell and growing in level affect saves differently
    Spec: test/srd-spell-structure.test.ts
    In: spell save difficulty
    Test: uses the spell tier and casting score at every caster level, including explicit bonuses

  Scenario: Removing a mark and treating its victim are separate acts
    Spec: test/spell-areas.test.ts
    In: area dispelling
    Test: leaves a trigger after targeted removal and checks the mark separately on an area cast

  Scenario: One casting can heal a friend and burn the dead
    Spec: test/divine-corrections.test.ts
    In: positive energy
    Test: shares one allowance across both sides before resistance and ignores constructs

  Scenario: The higher spell pays for a group of one lower kind
    Spec: test/summoning.test.ts
    In: choosing a summoned kind
    Test: calls one chosen kind in a group and spends one higher slot

  Scenario: A successful save can leave a lesser affliction
    Spec: test/spell-lists.test.ts
    In: partial saves
    Test: leaves discomfort in place of flight on resisting Antipathy

  Scenario: Split missiles and rays share the original slot
    Spec: test/magic-missile.test.ts
    In: dividing a volley
    Test: alternates the same shots between two visible foes for one slot

  Scenario: A spell can scout a place without taking the company there
    Spec: test/high-field-magic.test.ts
    In: scouting and magical writing
    Test: scouts without a visit and moves only a mobile eye, alerting a watcher on its return

  Scenario: A reader can remove another wizard’s signature
    Spec: test/high-field-magic.test.ts
    In: scouting and magical writing
    Test: erases a revealed and recognised rune without forgetting its writer

  Scenario: A wizard can repair a damaged construct
    Spec: test/spell-areas.test.ts
    In: wizard supplements
    Test: offers repairs only for damaged constructs and restores hit points at each grade

  Scenario: Lingering Flames tests each occupant anew
    Spec: test/spell-areas.test.ts
    In: wizard supplements
    Test: burns the chosen rank three times with a fresh save on each exposure

  Scenario: A wizard calls several lesser undead with one higher slot
    Spec: test/summoning.test.ts
    In: choosing a summoned kind
    Test: calls undead in fixed groups from their own lists and pays the selected slot

  Scenario: A wizard uses current health to choose one power word clock and never offers an immune body
    Spec: test/wizard-supplements.test.ts
    In: wizard supplements in battle
    Test: uses current health to choose one power word clock and never offers an immune body

  Scenario: A wizard wards a travelling company at one cost even with a companion named first
    Spec: test/wizard-supplements.test.ts
    In: wizard supplements in battle
    Test: wards a travelling company at one cost even with a companion named first

  Scenario: A wizard changes the occupants of a burst without leaving the fight or spending a second slot
    Spec: test/wizard-supplements.test.ts
    In: tactical teleportation
    Test: changes the occupants of a burst without leaving the fight or spending a second slot

  Scenario: A wizard wins a fight with Whelm while leaving the fallen foe alive
    Spec: test/wizard-supplements.test.ts
    In: nonlethal damage
    Test: wins a fight with Whelm while leaving the fallen foe alive

  Scenario: Absorption precedes resistance for all five energies
    Spec: test/resist-energy.test.ts
    In: Resist Energy against fire, by the SRD's resolution
    Test: spends the matching reserve before resistance on every energy in both books

  @OR-13923 @P2 @direction
  Scenario: Each spell and skill is counted by how far it is real: written, run, joined to the world, and of use where it was met
    Wanted: "An implemented spell should not be regarded as fully realized merely because it can change a statistic
      during combat" | the owner, 30 December (asks/2026-12-30-territory-and-drama.md, DR-638)
    How: one table over the catalogue with four columns: it is listed; its effect runs; it acts beyond a fight upon
      places, people, beasts, trade or what is known; and some placed circumstance gives a reason to use it, seen in a
      life's record. Shown to fail on a spell with one of them taken away. It says where the next work is, and is no
      target to fill evenly. Beside OR-9692 and DR-627's rule for a capability
    Status: open (30 Dec)
    When: M22-gamma, Instruments
