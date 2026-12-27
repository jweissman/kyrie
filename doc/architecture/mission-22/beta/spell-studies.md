# Spell studies and the SRD lists

Each of the eight schools and eighteen domains teaches three spells per level, cantrips included.
The 780 places in data/catalog/spell-studies.json draw on 382 spells. Of those, 254 come from Orsino
and 235 have an SRD comparison. The groups overlap. The first spell can fill the specialist's first
pick at that level. The other studies lead the list of lessons on advancement. Where a domain lacks a
cantrip of its own, the first study supplies it. The test in test/spell-studies.test.ts checks each
lesson against the spells a seventeenth-level caster knows or can learn.

## The wizard list

See [high magic](srd-high-magic.md) for the wizard and cleric comparison at slots 7–9.

Of 375 Sor/Wiz titles, 189 have an arcane version at the listed level. The latest pass added
39 titles and opened seven existing spells to wizards. The wizard table in the generated
SRD manifest lists the remaining 186 by level. It includes the five universal spells. The
largest gaps by school are Transmutation (37), Illusion (29), Conjuration (27) and Divination
(24). Among the remaining titles, 15 need remote perception, 15 need object interactions
and 14 need triggers. A triggered ward needs a place to stay, a test for its victim and a
way to disarm it. Blight needs a plant creature to target.

A sixth-level wizard can Scare two creatures of at most five Hit Dice each. A successful
save leaves one round of shaking. Hypnotic Pattern rolls a single allowance for the burst.
It takes the lightest creatures first, as do Circle of Death and Undeath to Death. A save
does not return a creature’s share. Damage breaks fascination on the victim it hits. Both
patterns and Rage use the time left after concentration ends. A caster cannot prolong them.

Shield stops Magic Missile. The lesser globe stops incoming spells through level three,
the greater through four. Each protects only the bearer. Targeted dispels can end a globe.
Mage’s Disjunction clears dispellable effects in a rank, sparing ordinary conditions and
equipment. The force spells follow one target. Forceful Hand drives it to the rear,
Grasping Hand can hold it, Clenched Fist can stun it and Mage’s Sword attacks each turn.
None has a separate body or can change targets. See test/arcane-migration.test.ts.

## Metamagic

At advancement a mage, cleric or bard can be offered a feat if a spell they know and a slot
they have after rest fit it. In a fight the ordinary spell stays on offer. Each affordable
alternative has its own name and cost. Only one feat applies to a cast.

| Feat | Extra levels | Example |
| --- | --- | --- |
| Extend Spell | 1 | A ninth-level caster can spend a fifth-level slot for 18 rounds of Fire Shield. |
| Empower Spell | 2 | A cure that rolled 9 including its bonus heals 13 points. |
| Maximize Spell | 3 | A tenth-level or stronger Fireball deals 60 fire damage before saves and resistance. |

The first slot at or above the new price pays for the spell. This includes a modified cantrip.
An ordinary cantrip is still free. The spell keeps its level for saving throws and Spell Turning.
Both forms share a cooldown. A missed ray still costs the slot.

Metamagic derives casts from the fight's own abilities. A command keeps the feat and original
spell IDs for replay. The choice never becomes a second spell to learn, prepare or find in loot.
The preview and the fight use the same transformed effects. This leaves a place to vary a spell
from a rod or a creature trait later. Those sources need their own test for eligibility and
payment before they can use it.

Extend covers timed conditions and summons. A clock on the aftermath of an instantaneous spell
does not qualify. The exceptions in data/catalog/spell-durations.json distinguish those clocks
and spells with permanent or concentration durations. The test checks the SRD concordance.
Empower and Maximize affect rolled direct damage, drain and healing, including each missile and
a target-specific alternative. They leave attacks, saves, fixed amounts, conditions' own later
damage, numbers of creatures and other dice alone. No feat applies to a device, an innate power,
a sustained spell or a lingering zone. Quicken needs the action costs in OR-8185.

## Evocation

A caster can take three evocations at each level. The first spell heads the lessons.
The other two give different reasons to prepare a slot. At level zero the school teaches
all its cantrips. The table lists three examples.

| Level | Lessons | Choice in play |
| --- | --- | --- |
| 0 | Flare, Ray of Frost, Dancing Lights | Dazzle, deal cold damage or light the way. |
| 1 | Magic Missile, Burning Hands, Shocking Grasp | Guaranteed aim, a cone or a touch. |
| 2 | Scorching Ray, Shatter, Create Darkness | Aim several rays, break a device or conceal a rank. |
| 3 | Lightning Bolt, Fireball, Daylight | Strike a line, hit a cluster or lift darkness from a companion. |
| 4 | Ice Storm, Shout, Fire Shield | Strike through a strong save, deafen a cone or punish melee hits. |
| 5 | Cone of Cold, Chaos Bolt, Interposing Hand | Sweep a cone, risk a random damage type or screen one foe. |
| 6 | Freezing Sphere, Chain Lightning, Gravity Crush | Burst with cold, arc between foes or strike with force. |
| 7 | Delayed Blast Fireball, Prismatic Spray, Earthquake | Burn a rank, risk a random ray or knock creatures down. |
| 8 | Sunburst, Polar Ray, Greater Shout | Blind a rank, freeze one foe or stun a cone. |
| 9 | Meteor Swarm, Death Wave, Crushing Hand | Spread the impacts, strike every enemy or keep after one foe. |

Chaos Bolt, Gravity Crush and Death Wave come from Orsino. Earthquake uses Earth 7 and combines
cave-in damage with the open-ground knockdown. The two Reflex saves stay at DC 15 on both lists.
Darkness follows the recipients in one rank. Daylight removes it from the chosen ally, leaving
Blur untouched. Fire Shield uses the warm form, including spell resistance on retaliation. It omits
reach, emitted light and full protection on a successful cold save.

The hands keep one opponent throughout the fight or until they expire or are dispelled. Interposing
Hand gives the caster cover against that opponent. Crushing Hand rolls contact and an opposed grapple
on each turn of its target. The defender adds level and Strength modifier. A successful hold deals
2d6+12 force damage. The hand has no separate body, redirect, restraint or push. The damage comparison
reads the dice for one successful trigger. The tests in test/evocation.test.ts exercise the trigger.

## Changes to the draw (OR-9875)

Compared with the Inflict Wounds pass, 39 spells moved levels and nine changed school. The opening
cantrip sets changed for five specializations. Comparing the old and new legal pools with the same
ranked draws (keys study-0 through study-49 for each specialization, 1,300 draws per level), 319
first-level hands changed, 570 second-level hands and 382 third-level hands. Each hand takes the
specialist pick first, then the remaining open picks without replacement. These figures include the
new spells and changes to the first eligible pick.

Six moves affect creatures with the spell on their own list. The level gate uses the creature's level
in that encounter. Curse now needs level five (16 kinds), Heal eleven (five kinds), Animate Dead seven
and Death seventeen (the lich), Earthquake thirteen (the titan) and Slow five (the spirit). The march
companies now prepare Owl's Wisdom in the second slot. Prayer uses the third. Raise Dead needs the
fifth slot, available at level nine. test/small/raise-afield.test.ts checks both sides of that boundary.

## Reading the comparison

The 331 spell entries in the concordance cover 255 distinct SRD records. Both traditions can teach a spell.
The comparison uses the wizard or cleric level where available. For 41 local adaptations
test/srd-spell-structure.test.ts also checks the named alternative list. Those rows still fail the
class-list comparison. The remaining catalog has no such match. The duration comparison samples
caster levels 1, 5, 10 and 20. A match on the clock alone says nothing about an effect's other rules.
A fight can end before an encounter-only effect expires. Field time advances in ten-minute watches.

In data/sources/families.json the short hold, the lesser turning ward and the single borrowed action
use the same rules as their greater forms. Phantasmal Killer and Weird ask for disbelief first and
Fortitude only on failure. Weird omits Strength damage. Time Stop gives private actions. Shapechange
offers one dragon form. Turning handles whole spells. Implosion breaks on a skipped turn or another
action, with no concentration check for injury. The summoned creatures come from Kyrie's bestiary.

Run bun scripts/srd-fidelity.ts for the field comparisons and bun scripts/census/spell-pipeline.ts
for the spells available to play. The Orsino registry has 285 entries in its two spell families.
Chant and Meditate are techniques. The other 283 have playable spells. The registry check in
test/high-magic.test.ts covers both families. A playable spell can still omit a source rule.

## The first rule to prove

Run `bun scripts/srd-manifest.ts` to regenerate the task table and its title lists in
`doc/architecture/mission-21/rules/srd-manifest.md`. The assignments in
`data/sources/srd35/migration-paths.json` pick one starting point per title. A spell can need
several rules. The report drops mapped titles from each task automatically. The authoring pools
use the same groups, for example `path:route`.

The clouds took the unmapped count from 401 to 398 of 605. Six field spells took it to 392.
Fire Shield, Interposing Hand and Crushing Hand took it to 389.
The wizard pass took it to 350. Of these, 264 appear on the wizard or cleric lists,
60 at level seven or higher on either list.
The other 86 appear only on other lists. The field scan flags no missing rule for 111, yet the text
can still require new behaviour. Of the 255 mapped titles, 99 still fall short on resolution,
25 pass the measured fields and 131 also have play evidence. These checks cannot certify every
clause of a spell.

The journeys in test/field-magic.test.ts use one slot for the whole company. Greater Teleport
offers visited open-air stops in settlements on the same plane. Word of Recall remembers one
sanctuary per priest, named in a settlement while the prayer is ready. Both count each companion
as one willing Medium passenger, up to one per three caster levels. A group following at the same
place blocks departure. Neither spell takes a passenger across planes.

A repair names the object and the states before and after it in `repairTo`. A `smallBreak` admits
Mending as well as Make Whole. In the Mint, solving the room exposes the coffer’s vent. The upper
two floors have one break. Deeper down, only Make Whole can seal all three. The spike and the
thief’s skill still work. The author judges size and material. There is no contested object save.

Magic Weapon and Greater Magic Weapon take one ordinary weapon in hand. The strongest bonus
applies to blows and lets them pass a monster’s guard against ordinary steel. A handoff preserves
the time left, stowing the weapon suspends its benefit and releasing it from inventory ends it.
Natural attacks, batches of ammunition and already magical weapons are outside this rule. Field
items share the combat reader for spell level and charges. The check uses a low-level wand in
the hands of a high-level mage.

- Of 16 remaining travel titles, 13 are on the two lists and seven are high level. A portal
  still needs a return path. Defensive reactions have five high-level titles. Test a reflected
  spell against another reflector and prove that a single casting terminates.
- The 23 object interactions and 15 gear enchantments need object ownership and resistance
  rules. Test a locked possession against the will of its owner. Try the same lock again.
- A scan of nearby facts (17 titles) can share filters with remote perception (16). Test that
  discovering a chest from afar gives no means to open it. Only three of the 15 summon-table
  candidates occur on the two lists.

Fog Cloud, Acid Fog and Incendiary Cloud now leave an area in the chosen rank. The Water domain
also has the first two. Casting counts as the first round. Each new round checks the occupants
again, using the original caster's values and fresh saves. The caster is spared, companions are
exposed and concealment is a flat 20%. The clock ends with the fight. Distance, wind, drift,
slowed movement and damage to objects remain outside this model. Solid Fog blocks missiles.
Stinking Cloud checks each living occupant until a save fails. Nausea then lasts through
exposure and another 1d4 + 1 rounds. Mind Fog still needs to remember a successful save
for the lifetime of the area. Grease and Web need movement rules.

## Checks for the spells already in play

Read the Spells table from `bun scripts/srd-fidelity.ts` by SRD title. Count a title as passing
resolution if any of its local versions passes. Among the 99 with no passing version, 25 appear at
level seven or higher for wizards or clerics. The ninth-level cases are Meteor Swarm, Mage’s Disjunction,
Energy Drain and Freedom. Across all levels 58 have a save or difficulty discrepancy in every version. Check
the list used to compute the difficulty and the timing of the save before changing a number.

For 33 titles a version differs on just one resolution field. These are triage leads. The scan
does not count clauses it cannot represent.

- Blink has one damage discrepancy. The SRD describes materializing inside a solid object.
  The battle has no such movement.
- Sixteen differ on duration. Compare the spell clock and the lasting consequences separately.
  For example, the first condition in Prismatic Spray has a clock, even though the spray is
  instantaneous. For Power Word Stun, check each hit point band against its own dice.
- Twelve differ on targeting. Test Scorching Ray against both one target and several, with separate
  attack rolls. For Knock check the number of closures opened on a single object.
- Four differ on attack delivery. Check Bestow Curse, Polymorph, Raise Dead and Irresistible Dance
  against the recipient's willingness. A touch range alone does not establish an attack roll.

## The high levels

Among spells listed at levels seven through nine for wizards or clerics, the concordance has the
following coverage. Count an SRD title once per list, even if its playable version uses another list.

| Level | Sorcerer or wizard | Cleric |
| --- | --- | --- |
| 7 | 15 of 35 | 11 of 18 |
| 8 | 15 of 35 | 6 of 17 |
| 9 | 14 of 24 | 5 of 11 |

The four words now compare each creature’s Hit Dice with the actual caster level. They can catch
friends. Aimed bursts stand in for the spread around the speaker. Banishment needs a home plane
for each creature. Energy Drain uses the same lasting drain as a wraith and omits the next day's
saving throw. Greater Dispel Magic raises the targeted check's cap to twenty. It lacks area and
counterspell modes. Freezing Sphere explodes at once and leaves water surfaces unchanged.

Twelve ninth-level titles across the two lists still lack a comparison. Gate, Astral Projection,
Etherealness and Teleportation Circle need travel and return rules. Imprisonment, Soul Bind and
Refuge need persistent custody or a destination. The remaining titles are
Miracle, Prismatic Sphere, Shades, Storm of Vengeance and Wish.

## The cycles

The 260 steps across the schools and domains now share source spells. Of the original cycle spells,
55 remain for minor school lessons, light, sound, dreams, the three lesser forms and the two Mint
summons. The other 205 have left the catalog. The first-hour and advancement tests exercise all 26
paths. The spell pipeline counts individual spells, so the branch's floors for the catalog, usable,
reachable and useful spells were measured again after the cut. All remain above main's floors.
