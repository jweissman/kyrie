# I. Play › Conflict.
# A capability of the feature map (doc/architecture/feature-map.json): its words, then its proof. A met
# scenario names the spec that proves it (Spec, In, Test); a wanted one says what we add and how
# (doc/architecture/registers.md). Run: bun scripts/features.ts run <this file's name>.
Feature: Spellcasting

  Scenario: A sharper mind raises the difficulty of a personal spell
    Spec: test/fight-carried.test.ts
    Test: raises the save against a mage’s Fireball with Fox’s Cunning and leaves the scroll alone

  Scenario: Resurrection preserves the companion and the charges left in their wand
    Spec: test/raised.test.ts
    Test: restores a fallen companion at full health from a seventh-level slot without replacing their possessions

  Scenario: A companion sees in a dark fight until the spell is dispelled
    Spec: test/arcane-migration.test.ts
    Test: Darkvision lifts the penalty only for the subject until dispelled

  Scenario: A reader’s level leaves a wand’s volley unchanged
    Spec: test/fight-carried.test.ts
    Test: keeps a wand’s volley and the scrolls’ power independent of the reader

  Scenario: A stored spell ignores the reader’s penetration feat
    Spec: test/fight-carried.test.ts
    Test: keeps Spell Penetration on personal spells and off stored spells

  Scenario: A shrine raises the carrier with the same wand and enchanted blade
    Spec: test/field-magic.test.ts
    Test: raises the carrier with the same charged wand and the blade’s remaining enchantment

  Scenario: A temporary passage closes on time after a save
    Spec: test/high-field-magic.test.ts
    Test: closes a saved circle at its deadline and withdraws the crossing

  Scenario: A warrior reads a fifth-level caster’s Fireball scroll and every target saves against 14
    Spec: test/fight-carried.test.ts
    Test: uses the scroll’s caster level and save difficulty and spends the scroll

  Scenario: A return to Mind Fog preserves the original resistance check
    Spec: test/spell-areas.test.ts
    Test: remembers resistance across departures and returns until a new fog is cast

  Scenario: A shadow ally must overcome resistance before the witness tests the illusion
    Spec: test/spell-lists.test.ts
    Test: checks Shades against each witness once at the original caster level before disbelief

  Scenario: A privacy ward lasts a full day after casting
    Spec: test/high-field-magic.test.ts
    In: arcane passages and privacy
    Test: shuts the view when a friend enters a warded place

  Scenario: Each ninth-level title has an arcane lesson
    Spec: test/spell-lists.test.ts
    In: arcane confinement and shadow magic
    Test: offers every ninth-level reference title in its arcane school

  Scenario: A shadow creature has a fraction of its model's strength
    Spec: test/spell-lists.test.ts
    In: arcane confinement and shadow magic
    Test: checks disbelief once per shadow and witness and gives the ally only its share of health

  Scenario: A caller must persuade the elemental
    Spec: test/spell-lists.test.ts
    In: arcane confinement and shadow magic
    Test: requires both a failed Will save and a successful bargain for planar service

  Scenario: An imprisoned enemy can survive defeat
    Spec: test/spell-lists.test.ts
    In: arcane confinement and shadow magic
    Test: ends resistance without a death and lets Freedom rescue a captive while the fight lasts

  Scenario: A prismatic barrier has seven layers
    Spec: test/spell-areas.test.ts
    In: crossing a magical barrier
    Test: passes all seven colours in order with separate saves and a single resistance check

  Scenario: A spell can store a voyage
    Spec: test/high-field-magic.test.ts
    In: arcane passages and privacy
    Test: pays on inscription and returns through a single-use token without draining the circle

  Scenario: A spell retains its nature across lists and petitions
    Spec: test/spell-lists.test.ts
    In: shared spell properties
    Test: stops death spells before saves, including a copied spell, without stopping every lethal effect

  Scenario: An alignment ward answers the spell as well as its caster
    Spec: test/spell-lists.test.ts
    In: shared spell properties
    Test: checks an opposed spell once even from a neutral caster

  Scenario: Dispelling distinguishes a continuing spell from an injury
    Spec: test/spell-lists.test.ts
    In: shared spell properties
    Test: leaves the injury from an instant intact when magic is stripped

  Scenario: Wish, Limited Wish and Miracle restore a keeper's welcome
    Spec: test/high-field-magic.test.ts
    In: petitions in the world
    Test: opens a refused bed, paying for the petition without casting its battle effect

  Scenario: A referee can offer the same change through a checked ruling
    Spec: test/play-ruling.test.ts
    In: what a ruling may compile to
    Test: requires a check to win the same welcome as a petition

  Scenario: A lesser petition opens a conversation
    Spec: test/high-field-magic.test.ts
    In: petitions in the world
    Test: opens a night conversation with Whim or Bless without granting a combat bonus

  Scenario: A cleric can petition for a cure or borrow a spell through Miracle
    Spec: test/high-magic.test.ts
    In: calling and wishes
    Test: answers an ordinary Miracle with a cure or a borrowed spell for one ninth-level slot

  Scenario: A fifth-level prayer carries the company across planes
    Spec: test/high-field-magic.test.ts
    In: travel by a prepared spell
    Test: takes the company to the Fire threshold on a fifth-level prayer

  Scenario: A ward closes both ends of a magical journey until its time runs out
    Spec: test/high-field-magic.test.ts
    In: travel by a prepared spell
    Test: keeps Dimensional Lock at the place through a save and expires it while the caster is away

  Scenario: Dispelling one ward leaves a second caster’s spell in place
    Spec: test/high-field-magic.test.ts
    In: travel by a prepared spell
    Test: dispels only the caster’s own lock and keeps the other caster’s ward in force

  Scenario: An entangled caster can lose the spell before the cloud forms
    Spec: test/entangle.test.ts
    In: Entangle, by the SRD's numbers
    Test: charges one slot and tests the caster before a persistent area can form

  Scenario: Training in Concentration survives the change to combat
    Spec: test/advancement.test.ts
    In: a skill taken up with a level
    Test: carries learned Concentration and Skill Focus into combat without teaching the class grants

  Scenario: Every burst allows an independent Reflex save
    Spec: test/arcane-corrections.test.ts
    In: high arcane spells
    Test: lets a bystander save against all four bursts of Meteor Swarm on every replay

  Scenario: A wound can interrupt a sustained casting
    Spec: test/spell-studies.test.ts
    In: sustained magic
    Test: tests concentration on actual injury and loses the rest of Implosion on failure

  Scenario: A globe protects its bearer against lesser spells in a burst
    Spec: test/arcane-migration.test.ts
    In: arcane migrations
    Test: screens only the bearer from a burst and admits dispels and stronger magic

  Scenario: Fatigue makes a second ray dangerous even on a successful save
    Spec: test/arcane-migration.test.ts
    In: arcane conditions
    Test: wearies on a saving throw and exhausts even a hardy foe already fatigued

  Scenario: Nausea can last longer than the cloud
    Spec: test/arcane-migration.test.ts
    In: spells across a rank
    Test: keeps one recovery roll through exposure and checks the creatures that saved again

  Scenario: A caster can choose Maximized Fireball and see its price and damage
    Spec: test/metamagic.test.ts
    In: metamagic at the moment of casting
    Test: previews the higher slot and capped damage, keeps the original save and pays once

  Scenario: Empower Spell increases the rolled cure
    Spec: test/metamagic.test.ts
    In: metamagic at the moment of casting
    Test: empowers a single normal healing roll including its capped bonus and shares the original cooldown

  Scenario: Extend Spell doubles the time a ward protects its caster
    Spec: test/metamagic.test.ts
    In: metamagic at the moment of casting
    Test: doubles a timed ward, without changing its strength or extending an instantaneous or concentration spell

  Scenario: Each level offers an evoker three distinct spells from the school
    Spec: test/evocation.test.ts
    In: evocation from cantrips to ninth level
    Test: teaches three different evocations of the right level at every step

  Scenario: An evoker can screen a single attacker
    Spec: test/evocation.test.ts
    In: evocation from cantrips to ninth level
    Test: gives cover against the chosen attacker alone and only to the caster

  Scenario: A creature can resist the grip of Crushing Hand on a later turn
    Spec: test/evocation.test.ts
    In: evocation from cantrips to ninth level
    Test: makes a fresh contact and grapple check each turn and hurts only on a win

  Scenario: A mage and a priest of Travel can each take their company back to a town
    Spec: test/field-magic.test.ts
    In: travel by a prepared spell
    Test: lands both lists at a visited open square on this plane for one slot

  Scenario: A priest can name a sanctuary before leaving town
    Spec: test/field-magic.test.ts
    In: travel by a prepared spell
    Test: keeps a sanctuary and spends the prayer on return

  Scenario: Mending can save the company a blast of frost in the Mint
    Spec: test/field-magic.test.ts
    In: repairs in the field
    Test: mends the vent of one solved coffer and takes the treasure without the frost

  Scenario: An enchanted blade passes a guard against ordinary steel even after a handoff
    Spec: test/field-magic.test.ts
    In: magic on a particular weapon
    Test: follows the blade between hands, passes the unicorn’s guard and expires

  Scenario: A wand keeps its own power and remaining charges in the field
    Spec: test/field-magic.test.ts
    In: magic on a particular weapon
    Test: uses the wand’s own level and charges in the field and keeps battle-only wards for battle

  Scenario: A cloud outlasts its target and catches the next archer to enter the press
    Spec: test/spell-areas.test.ts
    In: spells that stay in a battle zone
    Test: holds the press after the original target falls and catches the next occupant

  Scenario: Each outstanding SRD spell has a first task even if it belongs to several lists
    Spec: test/srd-fidelity.test.ts
    In: the SRD fidelity census
    Test: gives each unmapped SRD title one primary task and counts each list overlap once

  Scenario: Harm can leave a wounded defender standing
    Spec: test/divine-corrections.test.ts
    In: clerical prayers in the press
    Test: a Will save against Harm preserves the last hit point

  Scenario: Sunburst burns and blinds on one save
    Spec: test/divine-corrections.test.ts
    In: clerical prayers in the press
    Test: one Reflex save halves Sunburst and preserves sight

  Scenario: Holy Wrath depends on alignment
    Spec: test/divine-corrections.test.ts
    In: clerical prayers in the press
    Test: Holy Wrath spares the good and blinds only evil creatures

  Scenario: A short light goes out on the road
    Spec: test/arcane-corrections.test.ts
    In: arcane spells in the field and the press
    Test: carries the last rounds of Dancing Lights out of a fight for one watch

  Scenario: True Seeing distinguishes figments from fog
    Spec: test/arcane-corrections.test.ts
    In: arcane spells in the field and the press
    Test: sees the true target among figments without burning away the fog

  Scenario: The maze holds no minotaur
    Spec: test/arcane-corrections.test.ts
    In: arcane spells in the field and the press
    Test: keeps minotaurs out of Maze even when they stand beside a legal target

  Scenario: Control Undead has a limit in Hit Dice
    Spec: test/spell-groups.test.ts
    In: spells cast on a group
    Test: fits undead into twice the caster level in Hit Dice and rejects an oversized first choice

  Scenario: A companion in the press can hear a banshee's wail
    Spec: test/spell-groups.test.ts
    In: spells cast on a group
    Test: counts living listeners in the burst including allies and passes over the deaf

  Scenario: A prisoner of Maze spends a turn finding the exit
    Spec: test/spell-studies.test.ts
    In: escape from Maze
    Test: spends a whole turn escaping Maze with Intelligence and no initial save

  Scenario: Maze releases its prisoner after ten minutes
    Spec: test/spell-studies.test.ts
    In: escape from Maze
    Test: lets a trapped foe try each round and returns it after the hundredth failure

  Scenario: A teacher borrows a spell at the level of the teacher's list
    Spec: test/spell-lists.test.ts
    In: the same spell on different lists
    Test: uses each list’s level and keeps the spell’s effects and subschool

  Scenario: A reader can discover a secret through a conversation
    Spec: test/spell-lists.test.ts
    In: the same spell on different lists
    Test: lets either reader uncover a concealed fact once and spends the slot

  Scenario: A word of power takes hold according to the victim's wounds
    Spec: test/spell-studies.test.ts
    In: the remaining Orsino spells and SRD words
    Test: uses current hit points to pick exactly one band of each power word, with no save

  Scenario: A mage can study one subject across schools from the first day
    Spec: test/minor-schools.test.ts
    In: minor schools
    Test: gives each specialist a title, a first lesson and a playable path to ninth level

  Scenario: Metamorphosis leads from Polymorph to Shapechange
    Spec: test/minor-schools.test.ts
    In: minor schools
    Test: teaches the borrowed body before the dragon form

  Scenario: Every spell carries its subschool
    Spec: test/minor-schools.test.ts
    In: minor schools
    Test: classifies every spell, keeping every named SRD subschool and crossing the major schools

  Scenario: A stronger shout can leave even a hardy listener deaf
    Spec: test/spell-studies.test.ts
    In: the lessons of the minor schools
    Test: saves against a shout once for damage, deafness and stun

  Scenario: Every major school and domain can teach three source spells at each rank
    Spec: test/spell-studies.test.ts
    In: specialist studies
    Test: teaches three playable source spells per rank in every school and domain

  Scenario: The lesser time spell buys a single action before the next combatant moves
    Spec: test/spell-studies.test.ts
    In: high magic and its lesser forms
    Test: allows one private action for Borrowed Moment and 1d4+1 for Time Stop without touching a foe

  Scenario: Summoned allies fight for one full round per caster level
    Spec: test/spell-studies.test.ts
    In: high magic and its lesser forms
    Test: calls one bounded ally on both lists and dismisses it after the last full round

  Scenario: A cleric can keep Implosion going by spending successive actions on different targets
    Spec: test/spell-studies.test.ts
    In: high magic and its lesser forms
    Test: sustains Implosion against four different bodies for one slot, until the caster breaks off

  Scenario: A cleric can use negative energy against the living or to mend the undead
    Spec: test/inflict-wounds.test.ts
    In: Inflict Wounds
    Test: touches a living foe before its Will save and mends a risen ally without attacking

  Scenario: A mass infliction has one limit across both sides of a fight
    Spec: test/inflict-wounds.test.ts
    In: Inflict Wounds
    Test: shares one mass casting between living foes and undead allies up to the caster level

  Scenario: Spells of each school and domain are compared with SRD spells available at that level
    Spec: test/small/spell-levels.test.ts
    In: Kyr spells beside their SRD peers
    Test: keeps direct harm within reach of a spell already available at the same slot

  Scenario: A word can strike friends as well as enemies
    Spec: test/high-magic.test.ts
    In: damage and defences of the two spellbooks
    Test: compares each listener with the caster and spares creatures of the word’s alignment

  Scenario: All the domains of the gods have a way and a full cycle of prayers
    Spec: test/small/divine-domains.test.ts
    In: prayers of the eighteen domains
    Test: gives each faith its sign and ten prayers through the ninth level

  Scenario: Clerics can learn the prayers of their own way as they advance
    Spec: test/small/divine-domains.test.ts
    In: prayers of the eighteen domains
    Test: lets each cleric learn and cast a prayer of every level with the slots earned

  Scenario: The Mint’s own soldiers answer the prayers of Death
    Spec: test/small/divine-domains.test.ts
    In: prayers of the eighteen domains
    Test: sends the Mint’s dead to fight beside the priest

  Scenario: Each arcane school has a complete cycle from cantrip to ninth level
    Spec: test/small/arcane-schools.test.ts
    In: eight arcane schools in the dungeon
    Test: offers each school its own ten spells from cantrip to ninth level

  Scenario: Every spell in the eight cycles can be cast with the slots a mage earns
    Spec: test/small/arcane-schools.test.ts
    In: eight arcane schools in the dungeon
    Test: casts every rung through a legal command and spends only its own slot

  Scenario: Death Ward protects against both forms of Energy Drain
    Spec: test/high-magic.test.ts
    In: damage and defences of the two spellbooks
    Test: drains two to eight levels by touch and respects Death Ward

  Scenario: An evoker can learn and cast Gravity Press
    Spec: test/spellcasting.test.ts
    In: Gravity Press, a Kyr evocation
    Test: lets an evoker learn and cast Gravity Press as a first-level spell

  Scenario: Gravity Well catches the press and makes one save per creature
    Spec: test/burning-hands-fireball.test.ts
    In: Gravity Well, a Kyr evocation
    Test: Gravity Well catches allies and foes, using one save for harm and falling

  Scenario: Scorching Ray rolls each ray's ranged touch separately
    Spec: test/magic-missile.test.ts
    In: Magic Missile
    Test: Scorching Ray rolls a separate ranged touch for each ray and spends one slot

  Scenario: Sound Burst harms its burst without stunning the deafened
    Spec: test/area-positions.test.ts
    In: where everyone stands
    Test: Sound Burst harms everyone in its burst but does not stun the deafened

  Scenario: Color Spray affects creatures by their Hit Dice after one save
    Spec: test/sleep.test.ts
    In: Color Spray
    Test: Color Spray gives each Hit Dice tier its staged effect after a single save

  Scenario: True Strike guides one attack and is spent on a miss
    Spec: test/shocking-grasp.test.ts
    In: the touch
    Test: True Strike guides one weapon or touch attack and is spent even on a miss

  Scenario: Entropic Shield turns ranged attacks without turning melee
    Spec: test/concealment.test.ts
    In: concealment
    Test: Entropic Shield protects against ranged attacks and ranged touches, not melee

  Scenario: Doom affects living foes only when they fail their fear save
    Spec: test/cause-fear.test.ts
    In: Cause Fear, by the SRD's numbers
    Test: Doom affects living foes of any Hit Dice only when they fail their fear save

  Scenario: arcane and divine casters can use first-level alignment protections
    Spec: test/protection-from-evil.test.ts
    In: Protection from Evil, by the SRD's numbers
    Test: lets arcane and divine casters cast the first-level protection family

  Scenario: Static Shock strikes the one aimed at, then leaps one and a foe each two levels, never twice
    Spec: test/features/conflict/the-storm-leaps.pin.test.ts
    In: Conflict › The storm leaps
    Test: Static Shock strikes the one aimed at, then leaps one and a foe each two levels, never twice

  Scenario: a diviner begins knowing Minor Foretelling
    Spec: test/features/character/a-diviners-cantrip.pin.test.ts
    In: Character › A diviner's cantrip
    Test: a diviner begins knowing Minor Foretelling

  Scenario: Dispel Magic checks active spell effects and can target either side
    Spec: test/effects.test.ts
    In: controlled English effect resolution
    Test: casts Dispel Magic at a selected ally or foe and spends a spell slot

  Scenario: Dispel Magic removes an ongoing spell from an ally in the field
    Spec: test/spellcasting.test.ts
    In: prepared spells
    Test: Dispel Magic lifts an ongoing spell from an ally in the field

  Scenario: A dispel check removes every effect from one casting together
    Spec: test/effects.test.ts
    In: SRD dispel casting identity
    Test: rolls once for a multi-effect spell and removes the whole casting together

  Scenario: Ability-score enhancements grant +4 for caster-level durations, singly or to the company
    Spec: test/effects.test.ts
    In: SRD ability-score enhancement spells
    Test: casts the ability-score enhancement family at SRD values and durations

  Scenario: Mass cures heal each ally with the SRD's dice and capped caster-level bonus
    Spec: test/effects.test.ts
    In: SRD mass cure spells
    Test: casts each mass cure on every ally and spends its correct slot

  Scenario: Mass Heal restores each ally by caster level up to the SRD cap
    Spec: test/effects.test.ts
    In: SRD Mass Heal
    Test: heals each ally by caster level up to 250, clears represented afflictions, and spends a ninth-level slot

  Scenario: A Life cleric learns and casts True Resurrection at ninth level
    Spec: test/spellcasting.test.ts
    In: prepared spells
    Test: a level-17 cleric learns and casts True Resurrection on a dead companion in the field

  Scenario: Resistance grants an ally +1 to every save for a minute
    Spec: test/spellcasting.test.ts
    In: prepared spells
    Test: Resistance gives an ally +1 to every save for ten rounds

  Scenario: Daze stops a humanoid of four Hit Dice or fewer for one round
    Spec: test/spellcasting.test.ts
    In: SRD school and domain spells
    Test: Daze only targets humanoids of four Hit Dice or fewer and can remove their next action

  Scenario: Divine Favor fills War 1 with the SRD's first-level prayer
    Spec: test/divine-favor.test.ts
    In: Divine Favor, by the SRD's resolution
    Test: is cast on the caster alone, a first-level War spell of evocation

  Scenario: Magic Circle Against Chaos is a third-level Law prayer
    Spec: test/spellcasting.test.ts
    In: SRD school and domain spells
    Test: Magic Circle Against Chaos wards one ally for ten minutes per caster level

  Scenario: Displacement grants half concealment for one round per level
    Spec: test/blur.test.ts
    In: SRD concealment spells
    Test: Displacement gives one ally 50% concealment for a round per level

  Scenario: Haste gives a third-level transmutation its SRD combat bonuses
    Spec: test/spellcasting.test.ts
    In: SRD school and domain spells
    Test: Haste grants its represented SRD bonuses for one round per level

  Scenario: Delayed Blast Fireball fills Evocation 7
    Spec: test/burning-hands-fireball.test.ts
    In: Delayed Blast Fireball, by the SRD's numbers
    Test: is a seventh-level evocation with a 20d6 cap and the SRD saving difficulty

  Scenario: Horrid Wilting fills Necromancy 8 and Ocean 8; Wail fills Necromancy 9 and Death 9
    Spec: test/spellcasting.test.ts
    In: SRD high-level necromancy
    Test: Horrid Wilting and Wail of the Banshee fill their eighth- and ninth-level school and domain cells

  Scenario: creature alignment projects into typed targeting
    Spec: test/spellcasting.test.ts
    In: SRD alignment and signature spells
    Test: detects alignment dimensions and targets them as creature traits

  Scenario: signature Meteor Swarm impacts exercise scale and area
    Spec: test/spellcasting.test.ts
    In: SRD alignment and signature spells
    Test: pins the four aimed Meteor Swarm impacts and their burst

  Scenario: One foe takes the impacts and everyone in the rank faces each explosion
    Spec: test/arcane-corrections.test.ts
    In: high arcane spells
    Test: bursts four times at the chosen foe and allows a save only against a missed shot or collateral fire

  Scenario: Concentration keeps a pattern on its original subjects for one slot
    Spec: test/arcane-migration.test.ts
    In: concentration after a burst
    Test: holds the original audience for an action each round and counts down only after release

  Scenario: A shared pool of Hit Dice governs every stage of Scintillating Pattern
    Spec: test/high-magic.test.ts
    In: high magic of the two spellbooks
    Test: shares the pattern across bands, spends no dice on the blind and rolls each recovery separately

  Scenario: A summons sent home leaves no corpse
    Spec: test/high-magic.test.ts
    In: high magic of the two spellbooks
    Test: banishes only timed summons in the chosen rank, counting even a creature that saves

  Scenario: Gate can call a company of archons for immediate service
    Spec: test/high-magic.test.ts
    In: calling and wishes
    Test: calls a chosen kind through the same Gate for one slot and 1000 spare XP

  Scenario: A wish can duplicate a spell beyond the caster's lessons
    Spec: test/high-magic.test.ts
    In: calling and wishes
    Test: duplicates a spell without learning it and pays the wish price and save DC

  Scenario: A symbol stays in its rank after the first death
    Spec: test/spell-areas.test.ts
    In: spells that stay in a battle zone
    Test: keeps the symbol over a fallen foe and spends only its remaining hit points on new arrivals

  Scenario: A traveller can return from the Ethereal Plane
    Spec: test/high-magic.test.ts
    In: the two sides of the veil
    Test: separates attacks, lets force reach a visible traveller and offers a return

  Scenario: A storm changes as its caster holds it
    Spec: test/high-magic.test.ts
    In: upper cleric prayers
    Test: sustains ten storm rounds for a single slot, with six distinct lightning targets

  Scenario: A divine aura answers an opposed attacker
    Spec: test/high-magic.test.ts
    In: upper cleric prayers
    Test: answers the opposed alignment on a melee hit and shares one defensive bonus

  Scenario: A prayer protects against named spells
    Spec: test/spell-lists.test.ts
    In: named immunities
    Test: blocks one spell per four levels and replaces the earlier ward

  Scenario: A miracle opens a blocked passage
    Spec: test/high-field-magic.test.ts
    In: petitions in the world
    Test: clears a real obstruction with the authored state change and keeps it open on reload

  Scenario: A conjured feast feeds the company
    Spec: test/high-field-magic.test.ts
    In: petitions in the world
    Test: resets an overdue meal for a day with the feast or a petition, without adding rations

  Scenario: A scrying window follows a willing friend
    Spec: test/high-field-magic.test.ts
    In: watching from afar
    Test: follows a consenting friend until the scrying clock expires without granting a visit

  Scenario: A location learned by magic opens a journey
    Spec: test/high-field-magic.test.ts
    In: travel by a prepared spell
    Test: learns an unvisited location only after casting and can use it for a later journey

  Scenario: A gate crosses planes
    Spec: test/high-field-magic.test.ts
    In: travel by a prepared spell
    Test: opens a Gate only to a visited open place across planes and carries the whole company

  Scenario: signature group summon exercises side-owned high-level creatures
    Spec: test/spellcasting.test.ts
    In: SRD alignment and signature spells
    Test: pins a grouped summon as side-owned high-level creatures

  Scenario: Bear’s Endurance costs a slot even when a foe resists
    Spec: test/minor-schools.test.ts
    In: lessons shared across spellbooks
    Test: waives the Endurance save for allies and spends one slot even when a foe saves

  Scenario: A resisting creature still takes a place in a group spell
    Spec: test/spell-groups.test.ts
    In: accepting or resisting a spell
    Test: counts a resisting primary against Mass Endurance and fills spare places with willing allies only

  Scenario: An alignment aura reaches the caster’s rank until its last tick
    Spec: test/spell-groups.test.ts
    In: caster-centred protections
    Test: wards the caster’s rank for exactly one round per level, counting the caster first

  @OR-13227 @P2 @requirement
  Scenario: A friend can decline a spell
    Wanted: Let a companion resist a spell from a friend. Check resistance before one save for
      the whole spell and spend one slot even if every recipient resists.
    Note: Team currently stands for willingness. Mass Endurance can include a resisting foe
      and willing allies. Selecting several unwilling subjects remains open.
    Status: open (28 Dec)
    When: M22-beta, World

  @OR-13228 @P3 @requirement
  Scenario: A thing is called back to the hand from where it lies
    Wanted: A thing put down keeps its charges, its metal and what is left of a spell on it (LooseItems), which was what
      twenty-three spells on things and fifteen on gear waited for. Next, a recall: refused while somebody else holds the
      thing, done from inside a chest, with one owner after it and nothing left where it lay (Instant Summons, Teleport
      Object); and a room that runs out giving back what is in it by the same rule (Magnificent Mansion) | the SRD
      branch's closeout, as it was brought in (28 December)
    Status: open (28 Dec)
    When: M22-beta, World

  @OR-9889 @P3 @requirement
  Scenario: Gate is a ninth-level signature portal and army summon
    Wanted: Gate is indexed in the SRD manifest but not executable until concentration and summon-capable celestial, fiend or army composition are real. The smallest proof must summon more than one high-level creature, hold the portal for concentration, dismiss or expire it, and keep the caster and summoned creatures replayable.

  @OR-11000 @P3 @requirement
  Scenario: Every SRD school and current domain has a spell at each level
    Wanted: The Kyr SRD-backed catalog has at least one mapped, playable spell at levels 0–9 for each of its eight schools and levels 1–9 for each current domain. The coverage proof counts only data/catalog/abilities.json, not generated Orsino spells; each counted spell has a play-identity proof.

  Scenario: a spell cast says what it does in the world's terms and does exactly that (casting-fiction)
    Wanted: a spell cast says what it does in the world's terms and does exactly that (casting-fiction)
    Toward: test/features/conflict/combat-and-stakes.pin.test.ts (Conflict › Spells and abilities with mechanics and
      words: it.todo)

  Scenario: reads the makers' marks under the woods by a scroll bought in the town, where the company has no lore
    Spec: test/features/world/reading-by-art.pin.test.ts
    In: World › Reading by art
    Test: reads the makers' marks under the woods by a scroll bought in the town, where the company has no lore

  Scenario: burns the embalmers' linen by a torch held to it
    Spec: test/features/world/fire-meets-things.pin.test.ts
    In: World › Fire meets things
    Test: burns the embalmers' linen by a torch held to it

  Scenario: burns it alike by Fire Bolt cast at it, from its own row
    Spec: test/features/world/fire-meets-things.pin.test.ts
    In: World › Fire meets things
    Test: burns it alike by Fire Bolt cast at it, from its own row

  Scenario: marks Fire Bolt at the linen to learn by what it would burn, and it teaches what it showed
    Spec: test/features/world/the-spell-foreseen.pin.test.ts
    In: World › The spell foreseen
    Test: marks Fire Bolt at the linen to learn by what it would burn, and it teaches what it showed

  Scenario: SRD spell durations distinguish rounds, minutes and hours and scale with the caster
    Spec: test/srd-fidelity.test.ts
    In: SRD durations and resolution grades
    Test: compares durations at four casting levels instead of calling every long duration equal

  @OR-1328 @P1 @requirement
  Scenario: The effect language cannot refer back to what a sentence did
    Wanted: The effect language cannot refer back to what a sentence did: "heal half the damage dealt" (vampiric
      touch), "the one it struck", "whoever failed the save". Drain hard-codes one such reference; a statement should
      bind what it did (the harm dealt, the ones touched, those who failed) for the next statement to read | The lead,
      from the owner's question of 27 November (what keeps Kyr from describing more abilities)
    Status: open (27 Nov)
    When: M22-beta, Instruments

  @OR-1332 @P1 @requirement
  Scenario: Verbs are hard-coded in the ability grammar (Deal, Heal, Teach…)
    Wanted: Verbs are hard-coded in the ability grammar (Deal, Heal, Teach…): a module should declare a verb, its
      phrase and what it lowers to (Assert, Set, Increase, Retract), and the kernel should forecast and infer facets
      by the lowered changes, never by the word
      (doc/design/direction-2026-11-26-ability-wishlist.md (archived: docs-prune-2026-12-28)); with the typed
      vocabulary (OR-744) | The lead, from the owner's question of 27 November (what keeps Kyr from describing more
      abilities)
    Status: open (28 Nov, verbs-1128)
    How: `Try` is declared by the fantasy rules (data/rules/fantasy.kyr: `try_on`, `try_here`, lowered to `Assert
      tried(target, verb)` with `entity` as the top kind a relation's operand may take), its grammar alternative
      deleted; the forecast (Canon.lower) and the world (Exposure, FieldUse.looses) read the lowered change, its role
      bound where it is read (EffectShadows.lowered: `it` the act's thing, `here` the place), never the word; the
      census 329 of 414, none differing; parse 98 ms median before and after (329 sentences, 15 warm passes). `Kill`
      is the fight's (data/rules/fantasy-fight.kyr, read by the fantasy verbs and installed in no world: `Measure
      hp(member)`, `Kill {target}` lowered to `Set hp(target) to 0`), executed by the fight as the effect its
      declaration binds and carrying no change for the world or the forecast; its alternative deleted, the census
      unchanged (its five entries equal). `Heal` is the fight's too (`Heal {amount} health to {target}` lowered to
      `Increase hp(target) by amount`, `number` a value type an operand may be: a figure or a Deem expression), its
      alternative deleted, its 26 entries equal. `Grant` is the fight's (`Kind resource`, `Measure
      resourceHeld(member, resource)`: `Grant {amount} {kind} to {target}` lowered to `Increase resourceHeld(target,
      kind) by amount`, the five resources a choice), its alternative deleted; no catalog entry says it. `Deal` is the
      fight's (`Kind damagekind`, `Measure damageTaken(member, damagekind)`: `Deal {amount} {kind} damage to {target}`
      lowered to `Increase damageTaken(target, kind) by amount`, its defenses answering before its hit points), its
      alternative deleted, its 115 printable entries equal; an element it lets loose is still read by its kind of
      harm, the effect's. The census after all five: 329 of 414, none differing; parse dearer by about a tenth (the
      census's 329 sentences 92–101 ms before, 102–111 after, the least of 41 passes; Deal's and Heal's match a third
      dearer), filed as OR-2110. A sentence's place is told only when it cannot be read. Not moved, each with its
      reason: `Apply` (its duration is the one clock's, OR-1331), `Remove` (`any of "a", "b"` wants a list operand),
      `Drain` (two changes, the second a result reference: OR-1328), `Revive` (two changes: hit points set and death
      lifted; and Orsino's percent), `Summon` and `Cast` (fight operations that change no store, kept in TypeScript as
      Defend and Flee are), with `Travel`. The target resolver blocked none of these: Try's `it` and `here` are bound
      by each reader as before, and the fight's verbs carry no world change. Earlier (27 Nov): the first `Teach` proof
      slice is closed on `test/small/teach-persistence.test.ts` and `test/small/kyr-symbol-table.test.ts`; remaining
      work is other verbs, conditional/save forecast context and one statement grammar under OR-1840 (OR-1333's rest)
    When: M22-beta, Instruments

  @OR-1324 @P2 @requirement
  Scenario: The effect language cannot say a delivery
    Wanted: The effect language cannot say a delivery: an attack rolled before it lands, a touch melee or ranged
      (attack 14, touch 5) | The lead, from the owner's question of 27 November (what keeps Kyr from describing more
      abilities)
    Status: open (27 Nov)
    When: M22-beta, Instruments

  @OR-1325 @P2 @requirement
  Scenario: The effect language cannot say what a summoning draws from (summon.from, by ancestry, an…
    Wanted: The effect language cannot say what a summoning draws from (summon.from, by ancestry, an amount, a level):
      13 entries | The lead, from the owner's question of 27 November (what keeps Kyr from describing more abilities)
    Status: open (27 Nov)
    When: M22-beta, Instruments

  @OR-1326 @P2 @requirement
  Scenario: The effect language cannot say durations and amounts on an applied state in every form…
    Wanted: The effect language cannot say durations and amounts on an applied state in every form (apply.duration 6,
      apply.amount 3: barkskin's +2 for an hour) | The lead, from the owner's question of 27 November (what keeps Kyr
      from describing more abilities)
    Status: open (27 Nov)
    When: M22-beta, Instruments

  @OR-1329 @P2 @requirement
  Scenario: The effect language's sets and reaches are a fight's (enemies, allies), not the world's topology
    Wanted: The effect language's sets and reaches are a fight's (enemies, allies), not the world's topology: "each
      foe in the same place", "everyone in the room", "every door of this hall" should be said by the places and ways
      Kyr already knows, never by geometry (the owner's ruling that Kyr needs only topology) | The lead, from the
      owner's question of 27 November (what keeps Kyr from describing more abilities)
    Status: open (27 Nov)
    When: M22-beta, Instruments

  @OR-1330 @P2 @requirement
  Scenario: Triggers and reactions are runtime hooks, not sentences
    Wanted: Triggers and reactions are runtime hooks, not sentences: "when an ally falls within sight, …", "the next
      time it is struck, …" should be statements of the effect language, read by the same rules as an act's
      consequence | The lead, from the owner's question of 27 November (what keeps Kyr from describing more abilities)
    Status: open (27 Nov)
    When: M22-beta, Instruments

  @OR-1331 @P2 @requirement
  Scenario: A fight's rounds and the world's hours are two clocks
    Wanted: A fight's rounds and the world's hours are two clocks: a duration should be one notion ("for an hour",
      "until dawn", "until it is struck") that the fight and the world both honour | The lead, from the owner's
      question of 27 November (what keeps Kyr from describing more abilities)
    Status: open (27 Nov)
    When: M22-beta, Instruments

  @OR-1420 @P2 @requirement
  Scenario: Astronomy is a skill with one use, reading the sky
    Wanted: Astronomy is a skill with one use, reading the sky: it wants more, in good faith. The spells where the
      heavens are the point (divinations by the stars, moon and starlight, planar summonings) carry no tag to read (no
      cosmic or astral spell in the catalog), so first a heavens tag on them, then a boost by the caster's Astronomy
      (to the save's difficulty or the duration); and the rising sign known by the sky instrument should matter, as a
      character born under it is strengthened on its nights (the sky gifts of creation), which only one who reads the
      sky knows to use | The owner, 27 November (the orrery spike)
    Status: open (27 Nov)
    When: M22-beta, World

  @OR-2154 @P2 @requirement
  Scenario: Abilities are interpreted at each use
    Wanted: Abilities are interpreted at each use: AbilityParser makes Effect records that the fight walks
      (src/ability-use.ts), and the ability grammar inherits scenario Kyr's whole grammar (KyrAbilities <: Kyr). Each
      catalog ability should be compiled once to a closure, as Deem's expressions were, the interpreter kept as the
      oracle | the owner, 28 November ("two Kyrs"; doc/design/direction-2026-11-28-two-kyrs.md)
    Status: open (28 Nov)
    How: acceptance: every catalog ability a closure, differential-tested against the interpreter over sampled fights
      (none differing), a fight round's time read before and after; the ability grammar its own superset; after
      OR-1332
    When: M22-beta, Instruments

  @OR-1327 @P3 @requirement
  Scenario: The effect language cannot say pools, counts and chains (hitDice 2
    Wanted: The effect language cannot say pools, counts and chains (hitDice 2: Sleep's four Hit Dice; count 3: so
      many random foes; chain 1; triggers 3; revive.percent 3) | The lead, from the owner's question of 27 November
      (what keeps Kyr from describing more abilities)
    Status: open (27 Nov)
    When: M22-beta, Instruments

  @OR-2158 @P3 @direction
  Scenario: Wish as a mode, Mercy's proving case
    Wanted: Wish as a mode, Mercy's proving case: under a wish the four gain a variant of every act the ontology knows
      ("… by wish", its guards lifted, the wish's own cost paid) and a composer of changes grounded against the world
      (a thing made whole, a way opened, a form changed), all derived from Mercy's vocabulary, none authored | the
      owner, 28 November, evening (doc/design/direction-2026-11-28-two-kyrs.md, Mercy's proving cases). A things or
      environment lens may focus, then contemplate, a grounded object or feature; ordinary extraordinary use first
      imitates a lower-level transition, while novel wish, miracle, dream, reality or probability manipulation is a
      validated Mercy plan with its own cost, physical admission and explicit social or political resistance, usable
      through every client rather than privileged by MCP | the owner, 25 December
    Status: open (28 Nov)
    How: a direction, after the command census (OR-2157); the remote boundary and guardrail sketch is
      doc/architecture/play-service.md, Mercy, focus and bounded adjudication
    When: M22-gamma, Instruments

  @CF-05 @P2 @requirement
  Scenario: Review the 52 calling-gated actions and the 8 bare Slay/Restore: each answers who acts, the…
    Wanted: Review the 52 calling-gated actions and the 8 bare Slay/Restore: each answers who acts, the means, whether
      it is usable now, its target, cost, resolution, what persists and what is authored, or is declared a plain
      recognition, a rite or an environmental mechanism; then a lint
    Status: open (19 Nov, re-checked): the casting audit's 8 bare Slay/Restore actions (sallowfield, tallow) and the
      52 calling-gated actions unreviewed; the ratchet holds (test/casting-audit)
    Note: moved from the buglist (29 Nov, map-1129): 29 Nov, map-1129: a review of the 52 calling-gated actions and a
      lint to follow; the casting audit's ratchet holds; no contract broken
    When: M21, authoring

  @OR-7402 @P3 @requirement
  Scenario: The phantasmal spells (Minor Image, Image, Weird) do what they say, over statuses Kyr has
    Wanted: minor_image (an arcane illusion cantrip), image and weird are refused: "Summoning with the phantasmal
      aspect is not modelled" (src/registry/orsino-effects.ts, OrsinoEffects.summon), so an illusionist has one cantrip
      fewer | the content-wiring audit's twelfth rank, 3 December (doc/architecture/audits/content-wiring-2026-12-03.md (archived: docs-compact-2026-12-28))
    Status: open (3 Dec)
    How: hand entries in data/catalog naming the same source.orsino, as SRD adaptations: minor_image → distracted on
      one foe, image → mirror_images or concealed, weird → fear on the foes; acceptance: each executable and an
      illusionist's cantrips include Minor Image
    When: M22-beta, Instruments

  @OR-7403 @P3 @requirement
  Scenario: Maze banishes a foe, never an inanimate one, and the last foe mazed is a fight won
    Wanted: Maze stays unsupported for its condition notTrait: inanimate (OrsinoTranslate.requires) although its
      status, mazed, now runs (untargetable and no actions: Targeting.candidates); and a fight whose last foe is mazed
      for its hundred turns would be waited out to the turn limit | the content-wiring work, 3 December (wiring-1203)
    Status: open (3 Dec)
    How: a negative trait condition on an ability's target (Kyr's targetTrait has only the positive); a fighter out of
      reach who cannot act counted out of the fight (Battle.finishIfEliminated); acceptance: Maze executable, a spec
      mazes the last goblin and the fight ends won
    When: M22-beta, Instruments

  @OR-7737 @P2 @requirement
  Scenario: The fragile callings helped: their perks and cantrips
    Wanted: The mystic's Cosmic attunement (+1 to all rolls), the mage's +2 to saves and against spell DCs, other perks
      for fragile callings, and problem-answering cantrips (boneskin, a lesser barkskin; lights: charming lights,
      blinding lights); the psion's arsenal built out | the owner, 5 December
    Status: open (7 Dec, register-1207)
    How: measured by the soak table: the mage's and the mystic's longest lives rise
    When: M22-beta, Game

  Scenario: four lightning spells are executable, each with its chain
    Spec: test/features/conflict/the-storm-leaps.pin.test.ts
    In: Conflict › The storm leaps
    Test: four lightning spells are executable, each with its chain

  Scenario: a stormcaller knows Static Shock and an evoker Shock Pulse from the first
    Spec: test/features/conflict/the-storm-leaps.pin.test.ts
    In: Conflict › The storm leaps
    Test: a stormcaller knows Static Shock and an evoker Shock Pulse from the first

  Scenario: the foretellings, Divine Power and Chant are executable; focus keeps all it does but the slots
    Spec: test/features/character/a-diviners-cantrip.pin.test.ts
    In: Character › A diviner's cantrip
    Test: the foretellings, Divine Power and Chant are executable; focus keeps all it does but the slots

  Scenario: a mage is not offered Focused Casting, which would do nothing
    Spec: test/features/character/a-diviners-cantrip.pin.test.ts
    In: Character › A diviner's cantrip
    Test: a mage is not offered Focused Casting, which would do nothing

  @OR-8180 @P2 @requirement
  Scenario: Spell Mastery: a known spell cast in place of a ready one, at a casting check
    Wanted: A feat: burn a ready spell as a free action to cast a known spell with mastery, the spontaneous attempt a check at DC 20 + twice the spell's level, counting as a simple change; failure loses the burnt spell. Blocked by action costs (OR-8185). Acceptance: a fragment fight where a mage with the feat burns a first-level slot for a known spell, the check rolled at the stated DC, the turn's action not spent | the owner, 10 December (asks/2026-12-10-casters.md (archived: docs-decisions-2026-12-28))
    Status: open (10 Dec)
    When: M22-beta, Game

  @OR-8181 @P2 @requirement
  Scenario: A real spellbook: an arcane caster knows what the book holds
    Wanted: The spellbook an item holding its spells (instance contents), an arcane caster's known spells read from it, a book lost or found mattering, shown as a page of the backstage; preparation stays loose until play asks more. Acceptance: a mage whose book is taken cannot learn or prepare from it, and a found book's spells can be copied | the owner, 10 December (asks/2026-12-10-casters.md (archived: docs-decisions-2026-12-28))
    Status: open (10 Dec)
    When: M22-beta, Game

  @OR-8182 @P1 @requirement
  Scenario: Spells learned from scrolls
    Wanted: An arcane caster copies a scroll's spell into their book: a scroll's use names its spell; the act takes time and an Arcana check, and spends the scroll; only an arcane tradition (classes.json's scroll proficiency read at last). Acceptance: a fragment where a mage reads a scroll of a spell they lack, copies it, and casts it; a warrior cannot copy it | the owner, 10 December (asks/2026-12-10-casters.md (archived: docs-decisions-2026-12-28))
    Status: open (10 Dec)
    When: M22-beta, Game

  @OR-8183 @P3 @requirement
  Scenario: Academician of a subschool: every spell of one subschool known
    Wanted: A perk or paragon path for a caster whose book holds every spell of one subschool (calling, summoning, teleportation…), named for it (Academician (caller)); able to teach it whole. Needs subschool data (re-extract the SRD with subschools, map to our ids; 152 divine spells have no school) and a Mercy perk form over spells known; distinct from the party trait academician (the Academy). Acceptance: the census of subschools on the catalog, and a fragment caster granted the perk on learning the last spell | the owner, 10 December (asks/2026-12-10-casters.md (archived: docs-decisions-2026-12-28))
    Status: open (10 Dec)
    When: M22-beta, Game

  @OR-8184 @P3 @direction
  Scenario: Quicken Spell and further uses of metamagic
    Wanted: Quicken once the turn has action costs (OR-8185). Cover the other variable numeric effects, allow compatible feats together and carry the choice into field casting. | the owner, 10 December (asks/2026-12-10-casters.md (archived: docs-decisions-2026-12-28))
    Status: open (25 Dec). The three fight choices above are proved in test/metamagic.test.ts.
    When: M22-beta, Game

  @OR-8185 @P2 @requirement
  Scenario: Action costs in a fight: free, move and standard
    Wanted: Combat counts actions per turn as one number; the shared blocker of Spell Mastery's free action and quicken, and of the effects pipeline's honesty about what a turn holds. Acceptance: a fight's turn offers a free action beside its standard one, and a fragment spec proves one free action does not spend the turn | the owner, 10 December (asks/2026-12-10-casters.md (archived: docs-decisions-2026-12-28))
    Status: open (10 Dec)
    When: M22-beta, Game

  @OR-8186 @P1 @requirement
  Scenario: A spell that does nothing is an error, never a row
    Wanted: Seven spells load with no effect (dispel magic, zephyrwild: a target Kyr has no form for; major image, minor
      image, weird: a phantasmal summoning; create poison, goodberry: an item conjured), labelled "(not playable)" in
      creation rather than refused. The catalog's load refuses a spell with no effect unless it is marked unsupported,
      and no caster can learn, be taught, be given or find (a scroll, a wand) an unsupported spell; the count of
      unsupported spells a ratchet that only falls (20 Orsino spells carry a note today). Acceptance: a small spec over
      the catalog, every learnable list and every item's use | the owner, 10 December (asks/2026-12-10-casters.md (archived: docs-decisions-2026-12-28))
    Status: open (10 Dec)
    When: M22-beta, Instruments

  @OR-8290 @P2 @requirement
  Scenario: The Scholar's specialisation in a school, the SRD's specialist wizard
    Wanted: Beside the mage's two paths of 10 December (the Scholar and the Elementalist, OR-8167), a Scholar may
      specialise in a school once: the Evoker, the Warden, the Summoner, the Seer, the Charmer, the Veiled, the
      Bone-Reader or the Shaper, each one more prepared spell a level of its school and one or two schools given up;
      the generalist one more spell known a level. Acceptance: a fragment for each school, its extra slot cast and its
      given-up school refused | the owner, 12 December (asks/2026-12-12-arcane-prestige.md (archived: docs-decisions-2026-12-28);
      doc/design/arcane-paths-2026-12-12.md (archived: docs-prune-2026-12-28))
    Status: open (12 Dec)
    When: M22-beta, Game

  @OR-8291 @P2 @requirement
  Scenario: The Theurge, the holy wizard: an arcane caster sworn to a god
    Wanted: Entered by a rite: contact other plane cast to swear fealty, its risk waived; commune cast as arcane; two of
      the god's domains, one domain slot a level, the granted powers, a divine focus from the fourth level, undead
      turned at theurge levels; the faithful's support held to a high standard. contact other plane and commune added
      (SRD). Acceptance: a life that swears the oath and casts a domain spell from its domain slot; one who falls from
      the standard finds the temple closed | the owner, 12 December (asks/2026-12-12-arcane-prestige.md (archived: docs-decisions-2026-12-28);
      doc/design/arcane-paths-2026-12-12.md (archived: docs-prune-2026-12-28))
    Status: open (12 Dec)
    When: M22-beta, Game

  @OR-8292 @P3 @requirement
  Scenario: Professions learned in the world, and their algebra
    Wanted: A profession taught by someone who has it (the Arcane Tinker first, in the reference town), its checks and
      makings read by play; two held together opening a third (Mechatronics + Mathematician = Technomancer; Astronomer +
      Mathematician = Orrerist; Alchemist + Physician = Iatromancer). Acceptance: one profession taught and used, one
      combination opened | the owner, 12 December (asks/2026-12-12-arcane-prestige.md (archived: docs-decisions-2026-12-28);
      doc/design/arcane-paths-2026-12-12.md (archived: docs-prune-2026-12-28))
    Status: open (12 Dec)
    When: M22-beta, Game

  @OR-8293 @P3 @requirement
  Scenario: The Technomancer: devices labored over for a week and kept for years
    Wanted: Very rare: a temporal refugee's origin, or the profession algebra carried to its end and a device made to
      prove it; a week's labor makes a device with seasonal charges, animated objects with one role, effects on chance
      itself at the top. Acceptance: a life of the origin makes a device that the world keeps and uses it a season later
      | the owner, 12 December (asks/2026-12-12-arcane-prestige.md (archived: docs-decisions-2026-12-28);
      doc/design/arcane-paths-2026-12-12.md (archived: docs-prune-2026-12-28))
    Status: open (12 Dec)
    When: M22-beta, Game

  @OR-8334 @P2 @requirement
  Scenario: The lights, a first slice: dancing, glaring, blinding, inspiring and soothing lights, and the Illuminationist start
    Wanted: The stem and four of its family as spells a caster knows and the reference game gives occasion to cast: each
      lights spell sets the place's light level; a lights effect is undone by darkness of higher level. Then the
      Illuminationist perk (dancing lights and a homologue known, a scroll of another, the place lit a step brighter)
      played through the oubliette. Acceptance: a pin for each spell's defining behaviour; the Illuminationist's
      oubliette walked to the cellar without a match struck | the owner, 12 December (asks/2026-12-12-lights.md (archived: docs-decisions-2026-12-28);
      doc/design/lights-2026-12-12.md (archived: docs-prune-2026-12-28))
    Status: open (12 Dec)
    Note: researched 14 December (doc/design/research-2026-12-14-light-sound.md (archived: docs-prune-2026-12-28)): its
      first spells color spray and glitterdust beside dancing lights and flare
      (in), on blinded mended to the SRD and fascinated added (OR-8345, OR-8346); after figments by sense (OR-8585)
    Note: 25 December (content-1225): not built. Found: a light is a level in the kernel already (data/rules/core.kyr's
      benighted: any light shows in an unlit place, sunlight alone in a lightless one), and no spell reaches its top;
      Dancing Lights is Orsino's generated entry and lays no light; no Illuminationist perk is written
      (data/rules/perks.mercy). The first step is filed with its parts (OR-11462)
    When: M23, Game

  @OR-11462 @P2 @requirement
  Scenario: Daylight is carried into a place where Light dies, and the barrow's dead shy from it
    Wanted: The kernel's light has two levels (a torch or Light in an unlit place; sunlight alone in a lightless one)
      and the jar of noonlight is the one thing at the higher. Daylight, today Orsino's 1d4 of radiant harm in a fight
      and nothing outside one, becomes the SRD's: laid on a companion for an hour, a condition that grants sunlight and
      light, so the company sees in a place where Light dies and what fears the sun goes back to its refuge, as from
      the jar. Its parts: the condition; Daylight's effect one a field takes (src/rules/outside-fight.ts takes a spell
      only when every effect of it is safe, so the fight's harm goes, a balance call); the page's light line naming it
      (src/ui/screen-model.ts's burning names lit alone, and would say "Nothing lit" under it), with its contact sheet;
      and a place where light dies on a life's road, which no generated place is (the seventhdark adventure's four
      alone), nor does any darkness spell make one. Acceptance: in a fragment, a lightless vault benights a company
      under Light and not one under Daylight; a band that fears sunlight goes to its refuge at it; the page names the
      light carried | content-1225, 25 December, from the lights' first slice (OR-8334)
    Status: open (25 Dec)
    When: M23, Game

  @OR-8335 @P3 @direction
  Scenario: The domain lights: a cantrip for each of the eighteen domains
    Wanted: The eighteen of doc/design/lights-2026-12-12.md (archived: docs-prune-2026-12-28) (soothing, corpse-, dawn,
      black, flirtatious, marshalling, capricious, signal, drowned, reading, seeking, way-, hearth and remembering
      lights; and foxfire, fireflies, will-o'-wisp and corposant, already words for a light, without the affix), each
      granted with its domain and cast as arcane by a theurge who takes it. Acceptance: each met by a caster of its
      domain in a fragment; remembering lights' past told as told | the owner, 12 December (asks/2026-12-12-lights.md (archived: docs-decisions-2026-12-28);
      doc/design/lights-2026-12-12.md (archived: docs-prune-2026-12-28))
    Status: open (12 Dec)
    When: M23, Game

  @OR-8336 @P3 @direction
  Scenario: The great lights: terrifying radiance, rectifying glare, apocalyptic lights, lumina cannon
    Wanted: The four as written, on what they need: an affliction with a daily course (radiance-sickness), alignment on
      creatures (rectifying glare's −2 to the evil-aligned), madness as a lasting confusion, vaporising by HD threshold;
      each taught by its paragon quest. Acceptance: each spell's defining behaviour pinned; the sickness's course kept
      by the world | the owner, 12 December (asks/2026-12-12-lights.md (archived: docs-decisions-2026-12-28);
      doc/design/lights-2026-12-12.md (archived: docs-prune-2026-12-28))
    Status: open (12 Dec)
    When: M24, Game

  @OR-8337 @P3 @direction
  Scenario: The Lantern: a secret school of light in the College of Dun Rì, its scrolls, quests and perk
    Wanted: Monks and theurges of light keeping a school the House of Doors does not list, found only on grounds the
      character has (a scroll's marginalia, a lit window in a wall, a priest's remark); lights scrolls on Deem treasure
      tables; the three paragon quests; the Illuminationist perk. World content: waits on the reference game's
      fifth-expedition question. Acceptance: the Lantern found on each of its three grounds by a cold-play agent, never
      handed | the owner, 12 December (asks/2026-12-12-lights.md (archived: docs-decisions-2026-12-28);
      doc/design/lights-2026-12-12.md (archived: docs-prune-2026-12-28))
    Status: open (12 Dec)
    When: M24, World

  @OR-8338 @P3 @direction
  Scenario: The Great Work: seven operations ending in a Second Dawn
    Wanted: The epic series, each operation a deed and a spell the world keeps; the seventh, Second Dawn, a season
      without night over one hex, its undead destroyed and its sky, crops, trade and creatures changed, written to the
      world. Acceptance: Second Dawn's consequences read by the world after a season, not only told | the owner, 12
      December (asks/2026-12-12-lights.md (archived: docs-decisions-2026-12-28); doc/design/lights-2026-12-12.md (archived: docs-prune-2026-12-28))
    Status: open (12 Dec)
    When: M25, Game

  @OR-8573 @P3 @direction
  Scenario: The Hologram Mage: a labyrinth only a light mage and a sound mage overcome together
    Wanted: "A paragon illusionist quest maybe where there's an illusions guru in a labyrinth (designed to resemble the
      tangled dimension that _maze_ sends you into). Only a light and sound mage working together can overcome it to
      uncover the magical path combining them -- the Hologram Mage which can cast _simulacrum_." The labyrinth a place
      the world keeps, each of its illusions deceiving one sense and leaving the other true (a false wall that looks
      solid and gives no echo; a true wall made to sound open), so that neither mage passes alone and one alone is
      turned back told why; the guru overcome, not slain, teaching that a figment of sight and one of sound held
      together are a thing; the path a prestige path of the Lantern (OR-8337) and the Bellwright (OR-8349), crowned by
      simulacrum as a ninth-level spell, "sort of a greater _illusion_" (the SRD's is seventh-level; Kyrie's departs
      on purpose), a duplicate the world keeps as a companion | the owner, 14 December (asks/2026-12-14-hologram-mage.md (archived: docs-decisions-2026-12-28))
    Status: open (14 Dec)
    How: after the light and sound first slices (OR-8334, OR-8348) and their conditions (OR-8345 to OR-8347); maze
      from the SRD and simulacrum as Kyrie's own ninth-level illusion; a companion able to be the second caster; the
      arcane prestige mechanism
    Note: the epic tier, 14 December: "Maybe epic holologers get _greater illusion_, _sublime simulacrum_ which
      increase potency (permanency, duplicate count etc)" | the owner: past simulacrum, greater illusion (an illusion
      made permanent) and sublime simulacrum (more duplicates, nearer their originals, lasting without upkeep), what
      potency buys written as the world's
    Note: first approach, 14 December (feel-1214): the labyrinth's mechanism proved alone in a tiny world
      (test/small/two-sense-labyrinth): a wall that looks solid and gives back no echo found only by one who hears
      truly, a wall that sounds open and is stone only by one who sees truly, each a passage opening on what was found;
      a company with both reaches the guru, one with a single sense is turned back where the other is wanted and told
      why, at either wall. The senses are the fragment's facts; the light and sound spells give them (OR-8334, OR-8348)
    When: M24, Game

  @OR-8339 @P3 @direction
  Scenario: Tracer lights: motes that strike far foes unrolled and trace them for the bow
    Wanted: A 1st-level evocation (wizard, sorcerer, ranger): motes to a seen creature at long range, 1d4 radiant each
      without a roll (one per two levels, at most five), the creature traced a minute (it glows, cannot hide, and ranged
      attacks ignore range penalties, concealment and darkness against it). Needs the fight to read range, not only
      positions. Acceptance: a fragment where an archer's attacks against a traced far foe lose their penalties | the
      owner, 12 December (asks/2026-12-12-lights-glares-candles.md (archived: docs-decisions-2026-12-28);
      doc/design/lights-2026-12-12.md (archived: docs-prune-2026-12-28))
    Status: open (12 Dec)
    When: M23, Game

  @OR-8340 @P3 @direction
  Scenario: The glares: witness, exposure, memory, revelation, rectifying, destiny, judgement
    Wanted: Seven glares (4th to 7th, the Mystic's and the light domain's), each laying bare one truth: speech (no lie
      spoken), seeming (illusions and disguises ended), a place's past (told as told), the true and alignments with
      their strength and source, the mind (rectifying glare), the way (find the path in large, shown on the map leg by
      leg), and deeds (radiant by the grave deeds the world keeps, never the caster's word). Acceptance: each glare's
      truth read from the world, pinned in a fragment; glare of destiny's way drawn only on the map | the owner, 12
      December (asks/2026-12-12-lights-glares-candles.md (archived: docs-decisions-2026-12-28);
      doc/design/lights-2026-12-12.md (archived: docs-prune-2026-12-28))
    Status: open (12 Dec)
    When: M24, Game

  @OR-8341 @P3 @direction
  Scenario: More lights: beacon, lamplighter's, guttering, funeral, festival, prism, mirror, passage
    Wanted: The eight of doc/design/lights-2026-12-12.md (archived: docs-prune-2026-12-28), each met on its occasion in
      play: beacon lights in the survival cycle (lost alive), festival lights as a pleasant activity in a town,
      guttering lights for stealth. Acceptance: each spell's defining behaviour pinned | the owner, 12 December
      (asks/2026-12-12-lights-glares-candles.md (archived: docs-decisions-2026-12-28); doc/design/lights-2026-12-12.md (archived: docs-prune-2026-12-28))
    Status: open (12 Dec)
    When: M24, Game

  @OR-8342 @P3 @direction
  Scenario: The Arcane Chandler: a craft prestige class that makes the coloured candles
    Wanted: Entered by an arcane caster of the 5th level after a season in the Lantern's chandlery; a candle made in a
      day of rest from wax, wick, a found reagent and a spell slot; five levels opening black and gold, blue, red,
      green, then the white and candles burning twice as long. The candles: black (6 turns, a curse a turn, no light),
      blue (protection from evil or good, secret ways revealed), red (a detection or divination without a slot; the
      followed aim shown from afar and one step past what the character knows), green (wall of fire), gold (1d6 healed a
      turn), and the lead's white (undead kept out) and grey (silence). Acceptance: a chandler's life makes each candle
      and spends it in play | the owner, 12 December (asks/2026-12-12-lights-glares-candles.md (archived: docs-decisions-2026-12-28);
      doc/design/lights-2026-12-12.md (archived: docs-prune-2026-12-28))
    Status: open (12 Dec)
    When: M24, Game

  @OR-8343 @P2 @requirement
  Scenario: A burning item: a found gold candle lit, spent by turns and snuffed
    Wanted: The candle's first proof before any chandler exists: a gold candle rolled on the barrow's treasure table;
      lit, set down, its place candlelit, each of the company's acts a turn, everyone in its light healed 1d6 a turn;
      snuffed and lit again, its turns a budget. Acceptance: a fragment with a candle burnt through its turns; the
      barrow's table draws it on some seeds | the owner, 12 December (asks/2026-12-12-lights-glares-candles.md (archived: docs-decisions-2026-12-28);
      doc/design/lights-2026-12-12.md (archived: docs-prune-2026-12-28))
    Status: open (12 Dec)
    When: M23, Game

  @OR-8348 @P3 @direction
  Scenario: The sonic caster, a first slice: ghost sound, keening, jarring and still tones, shout; the Resonant start
    Wanted: The stem and four of the family met in the reference game, each heard: a sonic spell carries through its
      place and beyond (the build that can't sneak); silence ends the family. Then the Resonant start through the
      oubliette. Needs the conditions (OR-8345, OR-8346) and hearing as a state. Acceptance: each spell's defining
      behaviour pinned; a sonic spell cast in the cellar heard in the yard | the owner, 12 December
      (asks/2026-12-12-conditions-sonic.md (archived: docs-decisions-2026-12-28); doc/design/sonic-2026-12-12.md (archived: docs-prune-2026-12-28))
    Status: open (12 Dec)
    Note: researched 14 December (doc/design/research-2026-12-14-light-sound.md (archived: docs-prune-2026-12-28)): the
      catalog holds only silence and command of sound; its first spells sound
      burst and shatter, on deafened mended to the SRD and objects as targets (shatter's broken things); ghost sound is a
      figment (OR-8585)
    Note: 25 December (content-1225): the family's two laws are met, each by one rule for every sonic spell (the
      scenarios below; data/rules/elements.kyr): sound breaks what is brittle, and a sonic spell cast in the cellar is
      heard in the yard, the row's own acceptance; and Shatter is cast at things. Open still: ghost sound, the tones,
      shout, the Resonant start, silence ending the family, Shatter at creatures and weapons (OR-11461), and a spell's
      row saying beforehand that it will be heard (OR-11460)
    When: M23, Game

  Scenario: A sonic spell cast in the cellar is heard in the yard, and whoever there comes to a noise comes down
    Spec: test/small/sound-carries.test.ts
    In: sound is heard beyond its place
    Test: brings the yard's dogs down to a sonic spell cast in the cellar, and no one from a room further off

  Scenario: A sonic spell used in a fight is heard alike, and breaks what is brittle beside it
    Spec: test/small/sound-carries.test.ts
    In: sound is heard beyond its place
    Test: is heard alike from a sonic spell used in a fight there, which breaks what is brittle beside it

  Scenario: Shatter, the SRD's, breaks the pane it is cast at and is heard as every sonic spell is
    Spec: test/small/sound-breaks.test.ts
    In: Shatter
    Test: is a second-level evocation that harms no one, and breaks the pane it is cast at

  @OR-11461 @P3 @requirement
  Scenario: Shatter harms a creature of crystal and breaks a thing in a foe's hand
    Wanted: The SRD's Shatter has three uses and one is built (a brittle thing where the caster stands). The others:
      1d6 a caster level (ten dice at most, Fortitude half) to a crystalline creature, and one solid thing of any
      stuff, ten pounds a level, a weapon in a foe's hand among them (Will negates). Blocked by what a creature and a
      carried thing are made of, which a fight cannot ask (src/rules/targeting.ts's bears reads traits and kinds, no
      stuff), and by a fight's having no broken or dropped weapon. Acceptance: in a fragment's fight, Shatter harms a
      creature its catalog says is of glass or crystal and not one of flesh | content-1225, 25 December, from Shatter
    Status: open (25 Dec)
    When: M24, Game

  @OR-11460 @P2 @requirement
  Scenario: A sonic spell's row says beforehand that it will be heard
    Wanted: A sonic spell brings whoever of the next rooms comes to a noise (data/rules/elements.kyr's sound_carries),
      and is told only after ("The sound carries."). Its row, in a fight and at a thing, says so before it is chosen,
      where someone within hearing would come: the forecast reads the rule as it reads a fight. Acceptance: in a
      fragment, Thunderclap's row with a band in the next room carries the mark of a fight to come, and without one
      does not | content-1225, 25 December, from the sound family's second law
    Status: open (25 Dec)
    When: M23, Game

  Scenario: Sound breaks what is brittle: a sonic spell cast at a sealed glass thing breaks it, and fire does not
    Spec: test/small/sound-breaks.test.ts
    In: sound breaks what is brittle
    Test: breaks a sealed glass case by Thunderclap cast at it, from its own row

  Scenario: Every sonic spell of the catalog is offered at what suits the try, by one rule
    Spec: test/small/sound-breaks.test.ts
    In: sound breaks what is brittle
    Test: offers every sonic spell of the catalog at a thing that suits the try, by one rule

  Scenario: The king-barrow keeps a gold pin behind a pane of old glass, and the singing halls a note in a niche sung shut
    Spec: test/small/sound-breaks.test.ts
    In: what sound breaks in a deep site
    Test: keeps what is in it until a sonic spell is cast at it, and then gives it up: bone

  @OR-8349 @P3 @direction
  Scenario: The Bellwright: bells that ring by turns, the Chandler's counterpart
    Wanted: Bronze (an alarm), silver (the dead turned), iron (a door, lock or chain shattered a turn), glass
      (fascinated), lead (the dead bell, silence); entered at a foundry; the bronze handbell found on a treasure table
      first, as a ringing item. Acceptance: the handbell rung through its turns in a fragment, then a Bellwright's life
      casting and ringing each | the owner, 12 December (asks/2026-12-12-conditions-sonic.md (archived: docs-decisions-2026-12-28);
      doc/design/sonic-2026-12-12.md (archived: docs-prune-2026-12-28))
    Status: open (12 Dec)
    When: M24, Game

  @OR-8350 @P3 @direction
  Scenario: The six instruments, the chords and anthems, the knell, and the Lost Chord
    Wanted: The foci (voice, bell, drum, horn, strings, pipe), each favouring a tone family with a tone of its own; the
      chords (stunning, shattering, countering, binding, resonant) and anthems; thunderclap and the knell; the Lost
      Chord's seven notes, sounded once to retune a hex for a season, written to the world. Acceptance: each piece
      pinned as it comes; the Lost Chord's season read by the world | the owner, 12 December
      (asks/2026-12-12-conditions-sonic.md (archived: docs-decisions-2026-12-28); doc/design/sonic-2026-12-12.md (archived: docs-prune-2026-12-28))
    Status: open (12 Dec)
    When: M25, Game

  @OR-8585 @P2 @requirement
  Scenario: A figment, by the senses it fools
    Wanted: An illusion as a thing in the world perceived by some senses and not others (fools(figment, sight)), at
      the place it was cast, for its duration; an act that sounds, touches or looks hard tests a sense it does not fool,
      and what is found false is written as known (what the world keeps); disbelief the SRD's Will save when it is
      interacted with. The SRD's illusions then data by their senses: ghost sound hearing alone, silent image sight
      alone, minor image both, major image every sense, permanent image for good; the Hologram Mage's labyrinth walls
      cast figments, and simulacrum the ladder's top (OR-8573). Minor image is in the catalog today marked unsupported
      ("Summoning with the phantasmal aspect is not modelled") | the lead's research of 14 December
      (doc/design/research-2026-12-14-light-sound.md (archived: docs-prune-2026-12-28)), for the
      owner's Fun Friday light and sound magic
    Spec: test/small/figments.test.ts
    In: a figment, by the senses it fools
    Test: is just as it seems to a sense it fools, and seen through by one it does not, the way it hid opened
    Status: closed (14 Dec, figment-1214): data/rules/figments.kyr, a shared package a module names (StandardRules'
      names, not every world's): fools(thing, sense) of sight, hearing and touch; tried by probing's looking,
      listening, prodding or pushing, a figment is seen through by a sense it does not fool (seenThrough, kept), its
      tries withdrawn, and a way opening on it opens; tried by a sense it fools, it is just as it seems; one fooling
      every sense is not seen through by trying. The spells that cast a figment, and the SRD's disbelief, split to
      OR-8588
    When: M23, Game

  @OR-8586 @P3 @direction
  Scenario: The maze's demiplane, a place the world keeps
    Wanted: Maze sends its target to a place, not only a status (mazed, up to ten minutes, nowhere today): the tangled
      dimension the owner's labyrinth resembles ("designed to resemble the tangled dimension that _maze_ sends you
      into"), so that a creature mazed in a fight is somewhere the company can later find, and the Hologram Mage's quest
      can begin in a spell's side effect | the lead's research of 14 December
      (doc/design/research-2026-12-14-light-sound.md (archived: docs-prune-2026-12-28); OR-8573)
    Status: open (14 Dec)
    When: M24, Game

  @OR-8588 @P2 @requirement
  Scenario: A figment cast: ghost sound and silent image, and the SRD's disbelief
    Wanted: The illusions as spells that make a figment where they are cast (data/rules/figments.kyr's fools, OR-8585):
      ghost sound fooling hearing alone and silent image sight alone, then minor and major image; lasting their
      duration and gone after it; and the SRD's disbelief, a Will save when a figment is interacted with, for one that
      fools every sense. The engine's part: a spell's effect making a thing in the world, which today's effects
      (apply, remove, gain, learn) cannot | split from OR-8585 (14 Dec)
    Status: open (14 Dec)
    Note: 25 December (content-1225): not built; the engine's part is not small. An effect can try a verb on a thing
      that is there (Knock, Shatter: `Try shattering on it.`), and ghost sound's hearers are there (whoever comes to a
      noise comes to a sonic spell: data/rules/elements.kyr's sound_carries). Still no effect's: making the figment, an
      entity at a place the caster names that is gone after its duration, and a row that takes a place for its target
    When: M23, Game

  Scenario: The families' map names only playable spells, each at its level and in one family
    Spec: test/small/families.test.ts
    In: the families of spells
    Test: name only playable spells, each at its level and in one family, their empty rungs said

  Scenario: Each playable spell's family is said, or none
    Spec: test/small/families.test.ts
    In: the families of spells
    Test: say each playable spell's family or none, and most stand in none

  Scenario: Greater Wish offers a choice of ninth-level spells
    Spec: test/minor-schools.test.ts
    In: lessons shared across spellbooks
    Test: spends one ninth-level slot and spare experience on each Greater Wish outcome

  Scenario: Oneiromancy's written ladder is the map's, a row a rung from its cantrip to Greater Wish
    Spec: test/small/families.test.ts
    In: the families of spells
    Test: hold oneiromancy's written ladder to the map, a row a rung from its cantrip to Greater Wish

  Scenario: Whim casts on a foe a cantrip its caster never learned, drawn by the cast
    Spec: test/small/whim.test.ts
    In: Whim
    Test: casts on the foe it is aimed at a cantrip its caster never learned, drawn by the cast

  Scenario: Whim is one a night: six hours' rest does not give it back, and a night does
    Spec: test/small/whim.test.ts
    In: Whim
    Test: is one a night: spent, it is refused; six hours' rest does not give it back, and a night does

  Scenario: A secret spell is in no spellbook: no draw, pick or foe's preparation takes it
    Spec: test/small/whim.test.ts
    In: Whim
    Test: is in no spellbook, so no draw, pick or foe's preparation takes it; without the word it would be in each

  Scenario: A life whose trade is dreams is offered Whims at its second level, and holds Whim for taking it
    Spec: test/small/whim.test.ts
    In: Whim
    Test: comes by Whims, a perk for a life whose trade is dreams, first among those its second level offers

  @OR-9691 @P2 @direction
  Scenario: Spells as traditions: families worked backward from their summits
    Wanted: "Generalize the successful design method of the December 12 light and sonic magic commissions (OR-8334–8338,
      OR-8348–8350), including the Hologram Mage conjunction (OR-8573). Review the entire Orsino and adopted SRD spell
      corpora through the lens of magical families. Retain the schools, domains and existing character classes as
      distinct dimensions. Families are cross-cutting traditions of practice and specialization. In particular, work
      backward from the high-level spells. Treat an extraordinary upper-level power as a possible summit of a magical
      tradition, and identify the lower-level powers, intermediate developments, equipment, teachers, feats, perks and
      world interactions that make it intelligible as the culmination of a character's life. Explore Wish as a possible
      summit of oneiromancy, with an initial cantrip concerning attention or consciousness, then dream-divination,
      shared dreams, dreamwalking, dream voyages and the eventual navigation of possibility." Acceptance: the families'
      map over the catalogue (each spell's family or none, said); oneiromancy written as the lights were
      (doc/design/lights-2026-12-12.md (archived: docs-prune-2026-12-28)), its ladder from cantrip to Wish | the owner,
      23 December
      (asks/2026-12-17-design-threads.md)
    Status: open (23 Dec)
    How: the light and sonic families' method: a design document, a first slice, a start perk, a secret school, a
      prestige conjunction; families a dimension beside the school (OR-9692)
    When: M22-gamma, Game

  @OR-10410 @P2 @requirement
  Scenario: An effect's power is rated by what it does to the odds of winning
    Wanted: Each condition and spell effect rated by an even fight between twins, one carrying it, over enough seeds to
      bound it: its change in log-odds of winning, by level and calling, and by rounds it lasts. A spell's rating the sum
      of its effects', read against the whole spell's own; where the two part, the effects feed each other and the spell
      is said to. Spells of a level ranked, and those past a band of their level's median listed: an instrument that
      reports, never a gate | the owner, 28 December (asks/2026-12-21-balance-and-sprints.md)
    How: a first trial, 80 fights a case, first-level twins with no abilities, so small differences are noise. Cleric:
      strength +0.35, heroism +0.35, endurance +1.18, insight +1.23, sum 3.1, together 2.9. Warrior: sum 1.1, together
      2.2, not additive or too few fights. scripts/srd-value-sim.ts (the SRD branch) is the harness to turn to it
    Status: open (28 Dec)
    When: gamma, Instruments

  @OR-10411 @P2 @defect
  Scenario: Divine Power does what the SRD's does
    Wanted: The SRD's (Clr 4, War 4): a fighter's base attack for the caster's level, +6 to Strength, one temporary hit
      point a caster level, a round a level. Ours lays on four of the greatest conditions at once for three rounds:
      Giant's Strength (the +6, and 1d3), Mammoth's Endurance (+6 to Constitution and forty temporary hit points, where
      a seventh-level cleric's would be seven), Heroism, and Archmage's Insight (+3 to every roll, +5 to saves), the
      last two no part of it | the owner, 28 December: "seems lopsided to me"
    How: measured: a first-level cleric under it wins 94 in 100 even fights, from 46. The SRD figures are from memory:
      check the source text before the change. Its cost and level stay as they are
    Spec: test/small/divine-power.test.ts
    In: Divine Power
    Test: strikes as a fighter does for the caster's level, and lasts and shields by it
    Status: closed (28 Dec): a condition of its own, the four gone. A first-level cleric under it at the first caster level
      wins 54 even fights in 100, from 94. The effects read from the SRD's War domain and a discussion of the spell, its
      own page not to be had; its rounds from the repository's fidelity report. How strong it is at the seventh level is
      OR-10410's to say: the trial's fighters were all of the first
    When: M22-beta r5, Game

  @OR-11101 @P1 @requirement
  Scenario: A spell that answers what an obstacle asks for is offered where it is asked
    Wanted: An act that asks for a skill nobody of the company has (lockwork, lore) stands live where it stood shut, once
      one of them has ready a spell that answers it: the act's own title, and beside it who casts what and what it
      spends. One press casts it and does the act, both in the record. What a spell answers is read from its effects,
      with no line a spell and no author's edit at the place | the owner, 24 December
      (asks/2026-12-24-content-push.md)
    Spec: test/small/spell-asked-for.test.ts
    In: a spell for what an act asks
    Test: lends the skill: the act by its own title, who casts what and what it spends beside it, one press for both
    Status: closed (24 Dec): SpellAnswers reads what a spell would write (a condition that brings the skill, a verb
      tried that wants it) and offers the act with its cast (SpellActs), tried first on a copy of the company; a cast
      that leaves the act impossible is not offered, and a spell known and not ready is said in the shut words. The
      spells themselves are OR-11120, a way's climb and a fight brought on are OR-11121
    When: M22-beta, Game

  @OR-11120 @P1 @requirement
  Scenario: What a caster of the first level knows answers what a first hour asks
    Wanted: A mage, a cleric and a bard, each as made at the first level, were led sixty moves on four countries, and not
      one of the twelve was offered a spell for an act they met; one cast a spell outside a fight. Acceptance: each is
      offered within those moves a spell row that suits it (an act that asks what nobody has, a danger or a descent
      ahead, someone hurt), and at least half take one, following the page | split from OR-11101, 24 December
      (asks/2026-12-24-content-push.md); narrowed to the first level by the lead the same day, the rest of the list OR-11123,
      the deep's own obstacles OR-11124
    Spec: test/small/first-hour-spells.test.ts
    In: a first-level caster's own spells, in a first hour
    Test: a cleric reads the letters by one prayer, and goes by a watcher in the fog of another
    Status: closed (24 Dec): the same twelve lives led again: each is offered a spell for an act met (nine) or a danger
      ahead (the other three), where none was; six cast one by following the page (four mages Mage Armor before a
      descent, a cleric and a bard a cure). What answers what, in the catalogue: letters, Comprehend Languages (now a
      prayer too); going unseen, Obscuring Mist and Silent Image; what is too heavy, Enlarge Person; a hidden catch,
      Detect Secret Doors; a danger ahead, Mage Armor, an hour a level as the SRD has it; a stranger's wound, any cure
      (suits(brother, treating)). An act open to a hand that may well fail is offered with the spell that does it
      outright too. Declined: a rite for mage or bard and Read Magic at will (the SRD gives neither), Erase (whoever
      has it has the lore), Hide from Undead (a grant does not say from whom), Find Traps (second circle), charms and
      Command for talk (their save would stand in for the check), a cure for one fallen (no cure reaches the senseless)
    When: M22-beta, Game

  @OR-11123 @P2 @requirement
  Scenario: The rest of the SRD's spells for use outside a fight, had where scrolls and lessons are
    Wanted: Beside those of the first level that answer something (OR-11120), those of the higher circles: spider
      climb, jump, levitate, feather fall, mage hand and unseen servant (whose acts say "with the pole", and want words
      of their own), find traps, water breathing, speak with animals, invisibility and the like, each defined by what it
      lends or tries, in the catalogue alone; and all of them sold, taught and found where scrolls and lessons are |
      split from OR-11120, 24 December
    Status: open (24 Dec)
    How: a condition that grants the skill for as long as the spell lasts, or a verb it tries and what that verb needs
      (Initially Assert needs(opening, lockwork)); SpellAnswers does the rest. The market's list is
      RegionMarket.spells, the finds' data/generation/scenes/wonders.json
    When: M22-beta, Game

  @OR-11124 @P2 @requirement
  Scenario: The deep has obstacles of its own that ask for a spell
    Wanted: A climb, a gap, water, and a dark that no lamp reaches, drawn from the deep's own tables, each answered by a
      spell and each with a way past for a company with no caster | the owner, 24 December
      (asks/2026-12-24-content-push.md); split from OR-11120
    Status: open (24 Dec)
    How: beside the casket and the chest in data/generation/deep/rooms.kyrt; after OR-11121 where a way asks the skill,
      and OR-11123 for the spells
    When: M22-beta, Game

  @OR-11121 @P2 @requirement
  Scenario: A way that asks a skill, and an act that brings on a fight, are answered by a spell too
    Wanted: A way that asks for a climb says what it needs on its own row and is read apart from the acts, and a fight is
      drawn up before the act that brings it on is settled, so that a cast for either would come too late; neither is
      offered with a spell yet. Acceptance: a way shut for want of a skill is gone by with the spell cast for it, at one
      press, saying who casts it and what it spends; an act that brings on a fight is offered so with the cast made
      before the first blow | split from OR-11101, 24 December
    Status: open (24 Dec)
    How: SkillAsks reads go beside the rest, as SkillReading's uses do; the cast settled before the battle is drawn up
      (Campaign.execute), not in settle
    When: M22-beta, Game

  @OR-11638 @P3 @direction
  Scenario: Held in meditation, a thing can be worked on by those who bend dream, chance or what is real
    Wanted: "once you're in meditation with an object focus, you may have access to special operations if you have
      wish-level spells or just any dream/reality/probability-manipulation abilities, skills or capabilities"; the
      meditation "might be considered a prerequisite perhaps for using certain kinds of magic outside of combat"; and
      "maybe the simplest version of wish/miracle are imitating lower-level magic" | the owner, 25 December
      (asks/2026-12-25-things-lens-and-meditation.md)
    Status: open (25 Dec)
    How: two steps. First Wish and Miracle as the SRD has them, each standing for a spell of a lower level: neither is
      in the catalogue. Then the operations on the thing held (made whole, its form changed, a chance of it turned, the
      dream of it entered), derived from the acts the ontology knows as OR-2158 asks, offered by what the caster can do
      and never by the spell's name; with oneiromancy's ladder (OR-9691). After OR-11637
    When: M22-gamma, Game

  @R10-12 @P2 @requirement
  Scenario: What six hours' rest, or an hour at a healer, gives back of a day's spells is ruled, and the page says it
    Wanted: The fights are too easy, and an at-will heal (Love's Kindle, 1d3+10, under Wait → Tend) makes hit points meaningless; warned dangers (wolves "will not wait") do nothing when walked past (R, S)
    Status: open · progress (19 Nov, audit): the at-will heal mended (src/rules/tended.ts, small/tended). Open: a six-hour rest or an hour at a healer gives back every spell (mission-21/rules/recovery.md's two proposed rules, for the lead to rule); warned dangers walked past doing nothing is OP-04's · 26 Dec (triage): "too easy" is OR-7545's, measured there; warned dangers walked past are OP-04's; the at-will heal is mended. What is left is a ruling: what six hours' rest, or an hour at a healer, gives back of a day's spells.
    When: M21, rules

  Scenario: Domination changes command and charm changes allegiance
    Spec: test/arcane-corrections.test.ts
    In: spellbook effects in combat
    Test: turns a charmed foe against its side and gives command only for domination

  Scenario: A blade on the ground keeps the unspent duration of its spell
    Spec: test/field-magic.test.ts
    In: magic on a particular weapon
    Test: keeps the blade and its remaining spell through a watch on the ground and a reload

  Scenario: A natural twenty turns a targeted spell back on its caster
    Spec: test/fight-carried.test.ts
    In: a thing that casts a spell
    Test: turns the whole spell on a natural twenty with the original save DC and one slot

  Scenario: The Wand of Wonder draws for up to five foes
    Spec: test/fight-carried.test.ts
    In: a thing that casts a spell
    Test: draws the wand’s nine wonders across seeds, up to five per charge

  @OR-13627 @P2 @defect
  Scenario: A spell that reads old letters promises no hour it does not last
    Wanted: "The old letters will read plainly to Giles Hale for the next hour", and eleven minutes later they were
      strange to him again: the spell lasts by its caster's level | impatient-presser-v3-13, 29 December
    Spec: test/small/spells-promise-no-hour.test.ts
    In: what a condition says as it begins
    Test: names no length of time, which the spell that lays it decides
    Status: closed (29 Dec, talk-ends-2-1229): the old letters read plainly for a little while, and no condition names
      an hour as it begins, the spell or the thing used deciding how long
    When: M22-beta, Game

  Scenario: Six protective scrolls carry their own power
    Spec: test/srd-scroll-protection-from-evil.test.ts
    In: the SRD scroll of Protection from Evil
    Test: reads six protective scrolls at their own level and spends each once

  @OR-13660 @P2 @requirement
  Scenario: A mage's page in a fight is as quick with the SRD's wider lists as before them
    Wanted: A level-1 mage's forecasts take 286 microseconds an act for 253, once a summoner has been met in the same
      sitting; a level-11 mage's page takes about 1.2 seconds for 0.9 to 1.0, playing out a third more acts, each a sixth
      dearer | the SRD's joining, measured in alternated rounds, 29 December
    How: first which of a summoner's choices every later forecast pays for (SummonChoices), then forecasting fewer of a
      long list's acts before they are asked for
    Status: open (29 Dec)
    When: M22-beta, Game

  @OR-13663 @P2 @defect
  Scenario: A press made while a fight's standing is reckoned waits for a step of it, not the whole
    Wanted: The danger of a fight under way is played out again after each turn, and a press made meanwhile waited for
      the whole reckoning: 1.2 seconds at the median and 3.3 at the worst for a mage of the eleventh level against three
      wolves | the SRD's joining, measured 29 December
    Spec: test/small/danger-later.test.ts
    In: a fight reckoned later
    Test: is reckoned a step at a time, and gives way to a press between them
    Status: closed (29 Dec, steps-1229): the danger is reckoned three fights a step, as what is reckoned ahead is, and a
      press made meanwhile waits for one step: 28 milliseconds at the median, 47 at the worst, for the same mage of the
      eleventh level; the whole reckoning takes as long as it did
    When: M22-beta, Game

  @OR-13661 @P3 @requirement
  Scenario: What a spell does is read of the catalog, and no code asks after one by its name
    Wanted: The engine compares ids with particular names in 76 places, for 59 before the SRD's joining: Celerity, Quick
      Stride and Mist Body among them | the SRD's joining, 29 December
    How: a property of the ability in data/catalog for each kind of question asked, the names left out one kind at a time
    Status: open (29 Dec)
    When: M22-gamma, Game

  @OR-14194 @P3 @requirement
  Scenario: The mystic's arts reach the mind past any armour, and the aura does not spare the one who bears it
    Wanted: "psionic should easily be the nastiest specimen we can imagine combat wise. Area attacks that cause insanity; psychic lances that
      detonate heads (or boil their brains if they make the save); antilife auras that don't exclude them" | the owner, 31 December
      (asks/2026-12-31-one-figure-looked-at-closely.md; DR-698)
    How: three arts, in the survival game's slots first: the lance, the wave of madness, the aura that puts out life. Acceptance: who fails
      against the lance is dead, and who holds is hurt; foes in the wave strike one another by the fight's own rules; the aura takes from
      the mystic and their friends each round; the mindless are untouched and the page says so; told by DR-589

  @OR-14301 @P1 @requirement
  Scenario: A creature goes a little quicker with each level, and much quicker only by what it wears
    Wanted: "flat 1% per level and possibly improved by certain items" | the owner, 1 January
      (asks/2027-01-01-one-in-a-hundred-and-spells-plugged-together.md; DR-712)
    How: one pace read from the creature: a hundredth more a level, added and not multiplied, and what worn things add by the
      catalogue's modifiers. Boots of Speed 5 in the hundred, beside their haste; Greater Boots of Speed 10; a Cloak of Swiftness 20,
      and harder to hit. The page of things says what raised it, and the hall goes by it
    Status: open (1 Jan)
    When: M22-beta, Game

  @OR-14305 @P3 @direction
  Scenario: Boots of speed shorten a road as they quicken a run
    Wanted: "some additional explorer/world level effect" | the owner, 1 January
      (asks/2027-01-01-one-in-a-hundred-and-spells-plugged-together.md; DR-712)
    How: a journey goes at the speed of its slowest (ActionTime), which reads no pace yet. Acceptance: what quickens the slowest shortens the
      road, and by as much as the card says; until then the card says nothing of it outside the hall
    Status: open (1 Jan)
    When: M22-gamma, Game

  @OR-14302 @P3 @direction
  Scenario: A kind of thing comes in several versions, each with something the others have not
    Wanted: "_more interesting and varied versions_ of items with different aspects over time"; "some legendary object that grants
      permanent-aura of _haste_" | the owner, 1 January (asks/2027-01-01-one-in-a-hundred-and-spells-plugged-together.md; DR-712)
    How: a greater version is more of one thing and has another besides; a legendary one holds a spell of the catalogue on whoever bears
      it, by that spell's own rule
    Status: open (1 Jan)
    When: M22-gamma, Game

  @OR-14303 @P2 @direction
  Scenario: Spells are plugged into one another, and the page shows what sets off what
    Wanted: "a _contingency_ wired up to _blink_ could have a similar evasive effect -- it's almost like we need a modular synth interface to
      show how spells could be mounted/plugged into one another" | the owner, 1 January
      (asks/2027-01-01-one-in-a-hundred-and-spells-plugged-together.md; DR-712)
    How: a slot has a socket for what changes its spell, and a spell that waits has one for the spell it lets go. Acceptance: a contingency
      with blink in it, set on the page by dragging, takes its bearer out of a blow's way in a fight by turns and in the hall, by one
      rule; what may not be joined is refused in words; the mathematician's chains (OR-14195) are set out on the same page
    Status: open (1 Jan)
    When: M22-gamma, Game

  @OR-14195 @P3 @requirement
  Scenario: The mathematician's impossible things are chains of common effects, and each can be read line by line
    Wanted: "using/chaining effects and metamagic in unusual ways (contingency+blink+echo+time step to create ten temporal clones and all of
      them fire an energy weapon for 10x radiant damage etc)" | the owner, 31 December (asks/2026-12-31-one-figure-looked-at-closely.md; DR-699)
    How: effects that take effects: one that waits, one that is done in uncounted time, and a living echo, "something like mirror image but
      it copies your spelling". Acceptance: the echo is a spell of the catalogue that a mage may learn; laid in a time step and held by a
      contingency, it repeats one shot with its metamagic, and nine shots are resolved as nine, each with its own mark; what breaks a
      mirror image breaks an echo; no step has code for the chain; the chain is written out with a line to a step; a step taken away
      makes the lesser thing that is left and no error
