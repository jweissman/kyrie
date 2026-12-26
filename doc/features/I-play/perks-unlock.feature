# I. Play › Character development, charms and the Book.
# A capability of the feature map (doc/architecture/feature-map.json): its words, then its proof. A met
# scenario names the spec that proves it (Spec, In, Test); a wanted one says what we add and how
# (doc/architecture/registers.md). Run: bun scripts/features.ts run <this file's name>.
Feature: Perks that make possible what was impossible

  Scenario: A caster can take metamagic at a level with a spell and a slot to use it
    Spec: test/metamagic.test.ts
    In: metamagic at the moment of casting
    Test: offers each feat at advancement to a caster with a suitable spell and a slot after rest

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

  Scenario: A person is one thing at heart, of the sixteen archetypes, from the start
    Spec: test/small/roles-read.test.ts
    In: what a person is at heart
    Test: is one of the sixteen a person is drawn with, and the one given where one is
    Sources: DR-394; the owner, 24 December ("We could also have traits for the archetypes"). Drawn with the persona and
      kept on the record (Creature.role), told at the end of the story and in the bond line of whoever knows the company
      (OR-11095). Ten let their holder do something (data/rules/perks.mercy's born_…, never offered; its acts in
      data/rules/roles.kyr); the six that wait are OR-11024 to OR-11029, below

  Scenario: a provider finds the company a day's food outside a town, once a day
    Spec: test/small/roles-read.test.ts
    In: what a person is at heart
    Test: lets a provider find a day's food outside a town, once a day

  Scenario: a performer plays to an inn's room, and is known to everyone in it
    Spec: test/small/roles-read.test.ts
    In: what a person is at heart
    Test: lets a performer play to a room, once, and everyone there knows the company

  Scenario: a champion offers a keeper help in place of asking what the matter is
    Spec: test/small/roles-read.test.ts
    In: what a person is at heart
    Test: lets a champion offer help, once with each keeper, and be told the trouble

  Scenario: a healer sees to the company's hurts for an hour, where they may rest or once one is sorely hurt
    Spec: test/small/roles-read.test.ts
    In: what a person is at heart
    Test: lets a healer see to the company's hurts, once a day, where they may rest or once one is sorely hurt

  Scenario: a keeper does what they are at heart for a company they are warm to
    Spec: test/small/roles-read.test.ts
    In: what a person is at heart
    Test: is done by a keeper for a company they are warm to: food put by, and hurts seen to

  Scenario: a protector stands between a companion and a heavy blow, and turns it aside
    Spec: test/small/roles-read.test.ts
    In: what a person is at heart, with somebody beside them
    Test: lets a protector stand between a companion and a blow, and turn a heavy one aside

  Scenario: What they are at heart, what it lets them do and where, is told on the page of the life made
    Spec: test/small/hero-page.test.ts
    In: the hero page
    Test: says what they are at heart among what made them, and looked at, what that lets them do and where

  Scenario: a supervisor sends a companion back for food
    Spec: test/small/roles-read.test.ts
    In: what a person is at heart, with somebody beside them
    Test: lets a supervisor send a companion back for food when it runs short, at what a shop asks for it

  Scenario: a supervisor sends for a companion left waiting
    Spec: test/small/roles-read.test.ts
    In: what a person is at heart, with somebody beside them
    Test: lets a supervisor send for a companion left waiting, from another place

  @OR-11190 @P2 @requirement
  Scenario: A company hurt below is led to its healer's hour, and on from there
    Wanted: Where one of the company is a healer at heart and somebody is hurt, the page leads to the hour that would
      mend them, as it leads to a binding or a rest, and what comes after leads on | the lead, 24 December (OR-11095)
    Status: open (24 Dec): built and left out. Led to it, s0's hero warrior is mended in the barrow and goes on in place
      of going home at 7 of 11, draws the robbers' captain out of the side recess into the cross-chamber as the page
      leads her to, is led away from him and back, and there the page leads with nothing (test/adventures-entered: her
      47th move). Nothing she is led by there is a healer's, so that another company come to it should be led nowhere
      too (read from the leads, not tried on another life): the hole is theirs, and comes first
    How: a hard foe stood in the way on, once retreated from, answered by what readies the company or the way home
      (Readied, DR-397; LedAgain); then `mended` in Affordances.yours reads see_to_hurts again
    When: M22-beta, Game

  @OR-11024 @P3 @requirement
  Scenario: A composer at heart makes a song of what the company has brought to an end
    Wanted: One who is a composer at heart makes a song of a thing the company has finished (an undertaking come to
      its end, a deep place seen to its floor), an evening's work; a song made is theirs to sing at an inn, to give to
      whoever it is about, or to sell to one who sings for a living | the lead, 24 December (OR-11095; DR-394)
    Status: open (24 Dec)
    How: the memory of things finished (undertakings, Overcome) as what a song may be of; the song an item named for
      it; its hearers the room a performer plays to (roles.kyr's play_to_room). OR-3986 is anyone's song, OR-9274 the
      piper's pupil
    When: M22-beta, Game

  @OR-11025 @P3 @requirement
  Scenario: A persuader at heart learns from a band talked round what lies past it
    Wanted: One who is a persuader at heart asks a band that has let the company by, or thrown down its arms, what
      lies beyond it: the next room's holders, a way not seen, what is kept there; told once by each band, and true |
      the lead, 24 December (OR-11095; DR-394)
    Status: open (24 Dec)
    How: waits for bands with something past them to tell (the content push, DR-395): the parley's teller of the
      tunnel (engagements.feature) made every band's, from the deep's own graph; then the ask, beside what the band
      already says
    When: M22-beta, Game

  @OR-11026 @P3 @requirement
  Scenario: An inventor at heart finds out a recipe nobody has given them
    Wanted: One who is an inventor at heart tries things together where there is a bench or a fire and comes on a
      recipe the company did not know, which is the company's from then on | the lead, 24 December (OR-11095; DR-394)
    Status: open (24 Dec)
    How: waits for recipes that are begun unfound (the content push): `undiscovered` and `experiment` are in
      making.kyr and pinned (PV-01, test/small/alchemist), and every recipe a life meets is known from the start
    When: M22-beta, Game

  @OR-11027 @P3 @requirement
  Scenario: An architect at heart knows where the way down is on a floor that was built
    Wanted: One who is an architect at heart, on coming to a floor somebody built, is told which way the stair down
      lies and how far, as its makers would have set it; never on a floor that is a cave | the lead, 24 December
      (OR-11095; DR-394)
    Status: open (24 Dec)
    How: the floor's own graph and its purpose (src/world/deep: built or grown), told as an aim the map may follow;
      held against a hidden stair, which stays hidden and is only said to be near
    When: M22-beta, Game

  @OR-11028 @P3 @requirement
  Scenario: A mastermind at heart watches a band and is told which words it will take
    Wanted: One who is a mastermind at heart watches a band from the next room for an hour and is told which of the
      words the parley offers it would take, and which would begin a fight; the watching may be seen | the lead, 28
      December (OR-11095; DR-394)
    Status: open (24 Dec)
    How: the band's temper and its parley's checks (inhabitants.kyr, Parley) read as odds and said in words, beside
      the rows they are of; the hour spent as draw_out spends its wait
    When: M22-beta, Game

  @OR-11029 @P3 @requirement
  Scenario: A counselor at heart asks somebody what troubles them
    Wanted: One who is a counselor at heart asks a person who carries a feeling (uneasy, grieving, ashamed) what it
      is, is told it in their own words, and is thought well of for having asked; once with each person for each
      feeling | the lead, 24 December (OR-11095; DR-394)
    Status: open (24 Dec)
    How: waits for feelings that have something to say (the content push): bonds.kyr's feels, each kind of feeling
      with its telling drawn from a table by what caused it; the ask in the person's talk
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

  Scenario: The SRD's feats are perks a level may offer, each on its prerequisite
    Spec: test/small/srd-feats.test.ts
    In: the SRD's feats, taken as perks
    Test: is offered on its prerequisite: a level, a calling, an ability score and the feat it stands on
    Sources: DR-418; the owner, 25 December ("It would be nice to get all the feats in there for all the levels",
      asks/2026-12-25-feats.md); DR-087. The first slice of OR-7738: nineteen more of the SRD's feats have a
      counterpart (data/sources/srd35/feat-concordance.json), twenty-four of its 110. Three forms were written for
      them (harm with a kind of weapon, the throw a blow tells on, armour class), and a perk may ask for a weapon
      that is shot. They open at the second level (the general ones), the fourth (Weapon Specialization, Whirlwind
      Attack), the eighth (Improved Critical) and the twelfth (Greater Weapon Specialization)

  Scenario: Blind-Fight, Diehard, Spell Penetration and Skill Focus do in play what the SRD says of them
    Spec: test/small/srd-feats.test.ts
    In: the SRD's feats, taken as perks
    Test: Blind-Fight throws once more for a melee blow lost to concealment, and never for one that is shot
    Sources: DR-418. The second slice of OR-7738: thirty of the SRD's 110 feats have a counterpart. Blind-Fight is a
      rule of the fight's concealment throw (Fighting.attack), Spell Penetration of the throw against spell
      resistance (SpellResistance), Diehard four on the company's save against death; Skill Focus is written for each
      skill a check rests on and offered to one who knows it (a perk's condition `knowing`); Great Cleave is met by
      Cleave, which carries on through every foe it fells

  Scenario: A loadout is a perk whose things a life begins with, worn where its calling is trained
    Spec: test/small/loadouts.test.ts
    In: the loadouts
    Test: are taken up from the start: the armour worn, the shield borne, the first weapon in hand
    Sources: DR-419 (the owner, 25 December). Nineteen named loadouts (data/rules/perks.mercy, `Carry`), thirty things
      written for them (a round shield the enchantments are laid over, the displacer cloak, gauntlets of ogre power,
      boots of speed, the staff of striking and the rest)

  Scenario: What a life begins with it can wear and wield, whatever its calling's training
    Spec: test/small/loadouts.test.ts
    In: the loadouts
    Test: are the life's to use, whatever its calling: each thing carried is worn, in hand, or can be taken up
    Sources: OR-11500, which this closed. A cold player's cleric drew a harness and a sword on 25 December and could use
      neither: of nineteen loadouts a cleric had been able to use the whole of two, a bard four, a thief five, a ranger
      eight. A loadout's own arms and a calling's own are its to use (Creation.canEquip); a monk's hands stay
      free, and the weapons in their pack

  Scenario: Power Attack and Combat Expertise are acts of a fight, and the feats that stand on them ask for them
    Spec: test/small/srd-feats.test.ts
    In: the SRD's feats, taken as perks
    Test: Power Attack and Combat Expertise are acts: a stance laid, a blow two harder to land, the stance gone by the next
    Sources: DR-418. The third slice of OR-7738: thirty-two of the SRD's 110 feats have a counterpart. Each is a
      technique its feat grants (data/catalog/abilities.json): a stance laid on the striker until their next turn, two
      off the roll for two on the harm or two on the armour class, where the SRD lets the number be chosen. Cleave
      asks Power Attack; Improved Feint and Whirlwind Attack ask Combat Expertise

  @OR-7738 @P2 @requirement
  Scenario: Perks and feats migrated, with SRD closure or its blockers named
    Wanted: "Where are the perks?" A whole set of perks and feats modelled and migrated, closing an SRD migration around
      them or naming its blockers | the owner, 5 December
    Status: open (25 Dec, content-flow-1225): 35 of the SRD's 110 feats have a counterpart, 75 none
      (`bun scripts/srd-feat-manifest.ts`). A first reading of the rules the 75 wait on, by family, each to be checked as
      its slice is taken: a rule the fight can be given (Rapid Shot and Manyshot, which want a technique that asks
      for a shot weapon; Stunning Fist, written and set aside because its rule's line would tell the books' stock
      sentence of a blow once more; Endurance, Combat Casting, the turning feats, Augment Summoning, Spell Focus by
      school, the skill feats whose skills the catalog lacks); the six remaining metamagic feats
      (components, distance, area, actual spell level and action costs); a caster making a magic thing (the eight item creation feats); a mount in
      a fight (five); a second weapon in the other hand (four); distance and a blow given for leaving it (Mobility,
      Spring Attack, Shot on the Run, Far Shot, Precise Shot, Combat Reflexes); a manoeuvre as an act (bull rush,
      disarm, grapple, overrun, sunder, trip); and a penalty for arms and armour one is not trained in (the eight
      proficiencies)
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
