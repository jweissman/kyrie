# I. Play › Character development, charms and the Book.
# A capability of the feature map (doc/architecture/feature-map.json): its words, then its proof. A met
# scenario names the spec that proves it (Spec, In, Test); a wanted one says what we add and how
# (doc/architecture/registers.md). Run: bun scripts/features.ts run <this file's name>.
Feature: Perks that make possible what was impossible

  @OR-6070 @P2 @requirement
  Scenario: The perk record, and a perk offered at every level
    Wanted: The perk record, and a perk offered at every level: every perk an entry with its tier (micro, minor,
      major, legendary, legend), kind (boost, trade-off, rule, grant, lens), the perk map's elements it touches, the
      engine fields it uses, where it is offered and its glyph; a level-up offering a minor (or three microperks), a
      major at an act's turn (3, 5, 7, 10, 15), take_feat one source of it | the perk design, 1 December
      (doc/design/direction-2026-12-01-perks.md (archived: docs-prune-2026-12-28))
      Archaeology (21 Dec, D05): a minor perk may grow into an extraordinary one by use, training or achievement, its
      growth opening another domain of action rather than raising the same modifier | the owner's archaeology, 21
      December (asks/2026-12-16-archaeology.md, D05).
    Status: open (1 Dec)
    How: after OR-1083; acceptance: a fragment's level-up offers a perk of its tier and the sheet holds it; the perk-
      map census reads the records
    When: M23, Game

  @OR-6073 @P2 @requirement
  Scenario: Each colour perk shows its colour one place further, in act I
    Wanted: Each colour perk shows its colour one place further, in act I: a Reach in data/rules/atlas.mercy for each
      toned aspect, by far_seeing, keen_eyed, tactician, haggler and mathematician, read by perception before
      compactification's surfaces are earned | the perk design, 1 December
      (doc/design/direction-2026-12-01-perks.md (archived: docs-prune-2026-12-28))
    Status: open (1 Dec)
    How: acceptance: a fragment where the holder's company sees the aspect one place further than another's
    When: M22-beta, Game

  @OR-6074 @P2 @requirement
  Scenario: Perks held by weapon kind and armour worn
    Wanted: Perks held by weapon kind and armour worn: Perk.weapon holds weight and melee or missile, not kind, and
      nothing holds by armour; the focus and mastery perks of every weapon kind and armour type (and the arms
      profession microperk A1) need both, and a grant of an ability while the kind is wielded | the perk design, 1
      December (doc/design/direction-2026-12-01-perks.md (archived: docs-prune-2026-12-28))
    Status: open (1 Dec)
    How: acceptance: CanonRuntime.holds reads weapon.kind and armour type and weight; a fragment where a blade focus
      adds to hit with a blade and not an axe
    When: M23, Game

  @OR-6075 @P3 @direction
  Scenario: A perk that sets the attribute a skill rests on, or a spell slot
    Wanted: A perk that sets the attribute a skill rests on, or a spell slot: the rule-change attribute perks (Mule-
      Stubborn, Theory of Locks, Old Wives' Lore, Warm Read, Big Shadow) and Hollow Frame need a holder's own rests
      and slots | the perk design, 1 December
      (doc/design/direction-2026-12-01-perks.md (archived: docs-prune-2026-12-28))
    Status: open (1 Dec)
    How: a direction; the check reads rests from the holder's traits before the skill's catalog entry
    When: M23, Game

  @OR-6076 @P2 @requirement
  Scenario: Prices changed by a perk
    Wanted: Prices changed by a perk: the trade microperks (T1, S3), No Questions Asked, Pelt Price, Water Is Coin and
      Welcome Guest change a price at a venue; Bonuses has goldMultiplier and nothing for a price | the perk design, 1
      December (doc/design/direction-2026-12-01-perks.md (archived: docs-prune-2026-12-28))
    Status: open (1 Dec)
    How: acceptance: a bonus a market reads when it prices a ware or a sale, by ware kind and venue; a fragment where
      the holder pays less
    When: M23, Game

  @OR-6077 @P3 @direction
  Scenario: Acts made quicker by a perk
    Wanted: Acts made quicker by a perk: a journey's leg, a book read, a trap taken, a cave-in dug, a rest (R2, Fleet
      of Foot, Trap-Taker, the elf's four hours) | the perk design, 1 December
      (doc/design/direction-2026-12-01-perks.md (archived: docs-prune-2026-12-28))
    Status: open (1 Dec)
    How: a direction; an act's Time read through the actor's perks
    When: M23, Game

  @OR-6078 @P3 @direction
  Scenario: Rations kept by a perk
    Wanted: Rations kept by a perk: Woodland Larder, Wa3 and the rations trade-off change what a camp or a meal eats,
      or what gathering yields | the perk design, 1 December
      (doc/design/direction-2026-12-01-perks.md (archived: docs-prune-2026-12-28))
    Status: open (1 Dec)
    How: a direction; needs.kyr and care.kyr reading a capability before they decrease rations
    When: M23, Game

  @OR-6081 @P2 @requirement
  Scenario: Perk conditions beyond ground and weapon
    Wanted: Perk conditions beyond ground and weapon: the first round of a fight, the foe's kind, size or status, the
      hour, the company alone, a critical's status, an automatic check by ground; many majors of the colour by terrain
      table and the masteries need one | the perk design, 1 December
      (doc/design/direction-2026-12-01-perks.md (archived: docs-prune-2026-12-28))
    Status: open (1 Dec)
    How: acceptance: a perk's condition read in CanonRuntime.holds from the fight's moment and the foe; each condition
      a fragment spec
    When: M23, Game

  Scenario: a level offers a perk that comes of a trait, and the page says which word and what it lets you do
    Spec: test/features/character/a-perk-at-rest.pin.test.ts
    In: Character › A trait's perk
    Test: is offered by the word on its taker's page, which the page says, first of the level's perks

  Scenario: A perk for each trait of the persona, offered to whoever has it
    Spec: test/small/trait-perks.test.ts
    In: a perk for a trait
    Test: is one for each of the persona's twenty-six words, and each gives something to do or to notice
    Sources: DR-394; the owner, 28 December ("give a perk for each personality trait in the big eco matrix",
      asks/2026-12-24-perk-for-each-trait.md). Read from the condition a perk is offered on (data/rules/perks.mercy);
      thirteen by a skill or a check, nine by a rule of the world that asks who holds it (core.kyr's holdsPerk), four by
      a technique granted or a one thrown again (OR-11094)

  Scenario: a trait's perk is offered only by a word in the upper half of its scale
    Spec: test/small/trait-perks.test.ts
    In: a perk for a trait
    Test: is offered by a word in the upper half of its scale and by none below it, first of the three

  Scenario: a perk that would teach its taker nothing new is not offered
    Spec: test/small/trait-perks.test.ts
    In: a perk for a trait
    Test: is none that teaches what they know already: a thief goes unseen, a warrior has brawn

  Scenario: a rule reads the perk somebody holds, and opens an act by it
    Spec: test/small/perks-read.test.ts
    In: the perks the rules read
    Test: Purse First: a band is paid in place of being asked, where there is the coin

  Scenario: a band is dared to a bout that is over at the first fall
    Spec: test/small/perks-read.test.ts
    In: the perks the rules read
    Test: Challenge: a band is dared to a bout in place of the lie, and it ends at the first fall

  Scenario: a perk without an effect of its own is one the rules go by, and each the rules name is declared
    Spec: test/small/perks-read.test.ts
    In: the perks the rules read
    Test: are each declared as the rules name them, and each without an effect of its own is one of them

  Scenario: a perk grants a technique its taker's calling never had, and it can be used in a fight
    Spec: test/small/perks-in-a-fight.test.ts
    In: a perk that is its holder's own
    Test: grants a technique their calling never had: each can be used in a fight by one who holds it, by no one else

  Scenario: a natural 1 is thrown again by one who holds the perk for it
    Spec: test/small/perks-in-a-fight.test.ts
    In: a perk that is its holder's own
    Test: Lands on Their Feet throws a one again, in a check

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

  Scenario: the three root SRD save feats are executable Mercy perks
    Spec: test/small/perk-forms.test.ts
    In: the perk form
    Test: maps the three SRD save feats to level-two perks with their corresponding +2 modifier

  Scenario: Greater Weapon Focus follows the matching Weapon Focus
    Spec: test/small/perk-forms.test.ts
    In: the perk form
    Test: expands Greater Weapon Focus with the matching Weapon Focus prerequisite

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
      Archaeology (21 Dec, D09): a profession (smith, interpreter, scribe, physician, farmer) holds a rich set of acts
      of its own, apart from the heroic calling, never only an introductory backstory | the owner's archaeology, 21
      December (asks/2026-12-16-archaeology.md, D09).
    Status: open (1 Dec)
    How: each written in data/rules/perks.mercy, `for each` a domain where it repeats (a profession kind, a school);
      the census's ratchet (ratchets.json) raised with each wave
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

  @OR-11095 @P2 @requirement
  Scenario: A standing trait for each of the sixteen archetypes
    Wanted: Each of the sixteen roles, by the four temperaments (champion, healer, teacher, counselor; inventor,
      architect, fieldmarshal, mastermind; performer, composer, persuader, crafter; provider, protector, supervisor,
      inspector), one trait held from the start and drawn with the person, read in the people met as in the player's
      own | the owner, 28 December ("We could also have traits for the archetypes"; DR-394)
    Status: open (28 Dec)
    How: the role a world fact of the person beside the persona's words; the town natures' temperament the same fact
    When: M22-beta, Game

  @OR-7422 @P3 @direction
  Scenario: The mystery attribute, the persona's two highest words together, with an arc and perks of its own
    Wanted: A mystery attribute each character has but does not see at first. It is named by the combination of their
      two highest persona attributes (verve and brawn, dash; cunning and agility, stealth; faith and justice,
      conscience: 325 pairs, data/generation/tables/persona.json personaMystery). It is unlocked by what the
      character's other skills come to; once known, it has a quest arc and a perk set of its own, as each attribute
      would | the owner, 4 December ("one mystery attribute that only unlocks based on your other skills … like each
      of the attributes there should be a whole quest arc and perk set around each one")
    Status: open (4 Dec): the table holds all 325 pairs in the persona's order; four words are given to two pairs each
      (persuasion: cunning+empathy, guile+sway; gentleness: agility+warmth, empathy+demeanor; discipline:
      sophistication+resolve, education+valor; authority: sway+gravity, education+presence), for the owner to keep or
      tell apart. A tie for the two highest is broken by the persona's order until ruled otherwise
    How: a direction; first a derivation (the pair from the persona's facts, as world facts, read like any measure),
      then what unlocks it, then one arc and its perks proved in the reference game before any other
    When: after the persona's wiring (persona2-1204) and OR-7420, Game and World

  @OR-7738 @P2 @requirement
  Scenario: Perks and feats migrated, with SRD closure or its blockers named
    Wanted: "Where are the perks?" A whole set of perks and feats modelled and migrated, closing an SRD migration around
      them or naming its blockers | the owner, 5 December
    Status: open (7 Dec, register-1207)
    How: an audit first (beside OR-6097), then a migration by proof slices
    When: M22-beta, Game

  @OR-7947 @P3 @direction
  Scenario: A strategist's sight lights the gold in battle
    Wanted: An advanced feat (a cleric's, perhaps) lights the gold pip in battle from the simulation's best move | the
      owner, 7 December
    Status: open (7 Dec)
    When: M22-beta, Game

  @OR-8166 @P2 @requirement
  Scenario: The Mystic, a monk's path from the second level, functionally the SRD psion
    Wanted: The monk's psionic path (OR-8168; first filed as a feat any calling takes from the third level, the owner,
      10 December: "make 'mystic' unlockable as a feat
      pretty early, say l. 3 or so -- it should be functionally equivalent to srd psion"): power points by level, powers
      known by level and discipline, the psion's manifesting rules, its powers from the psionic SRD content already
      installable (OR-2440), proved by a player who takes it at the third level and manifests a first-level power. It
      replaces OR-8120's feat track for the monk, and what was gated on the mystic calling reads "has the Mystic"
      (OR-8165) | the owner, 10 December (asks/2026-12-10-mystic-feat.md (archived: docs-decisions-2026-12-28))
    Status: open (10 Dec)
