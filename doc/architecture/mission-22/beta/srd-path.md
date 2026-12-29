# Closing the Revised 3.5 gaps

## Closeout review · 29 December 2026

The branch is strongest at individual combat rules. The largest measured gap for players is the
choice of creatures in the world. The largest shared gap for spells already in the catalog is the
combination of saves, targeting and duration. Treat coverage of the Revised 3.5 inventory and
[beta acceptance](BRIEF.md) as separate decisions.

| Unit | Current evidence | Limit |
| --- | --- | --- |
| Creatures | 170 of 445 paired. 136 pass both structure and resolution. 50 of those have a focused identity proof. | 275 unpaired. A hydra’s bite and fast healing pass while severing and regrowing heads remain open. |
| Opponents | The kept opening and den samples contain 29 paired source records. Three pass resolution on a sampled form. One of those has an identity proof. | Every member passes structure and resolution in 3 of 88 opening groups. The den sample has 17 passes in 541 groups. These are earlier samples. |
| Summons | 107 source records have a form in a direct spell pool or named choice. 87 pass resolution on a callable form, including 32 with a proof. | Pools overlap sightings. Habitat governs the local draw. Named choices bypass the draw. The flooded hall warden is a separate seeded route. |
| Spells | 394 of 605 mapped. 292 pass resolution with a focused test, including 291 that also match list level and school. | Augury and Raise Dead pass resolution without an identity grade. Barkskin, Entangle and Hold Animal use local lists. Charm turns the target against its side. Fear uses combat penalties. A proof documents the implemented behavior. |
| Spellbooks | 305 of 377 wizard titles and 161 of 231 cleric titles are available at source level. | A shared title can count for both books. |
| Items | 51 rows cite 39 distinct source references across the item files. | No complete source inventory. A citation alone proves neither acquisition nor use. |
| Feats and conditions | 35 of 110 feats have mappings. Of 38 conditions, two are faithful and ten adapted. | Feats lack a resolution grade. Twelve conditions diverge and fourteen are absent. |

### One energy across the catalog (DR-598)

* The six [fire elementals](https://www.d20srd.org/srd/monsters/elemental.htm)
  now check Reflex after a landed slam. The size sets the difficulty from 11 to 26.
  A failed save gives 1d4 rounds of local Burning (1d3 fire each turn). The proof
  checks contact fire, ignition, immunity and cold vulnerability. Retaliation against
  natural attacks and spending a move to extinguish the flames remain open.
* [Resist Energy](https://www.d20srd.org/srd/spells/resistEnergy.htm) and Protection from Energy
  offer five choices in each book. The old fire ids remain the preparation keys.
  Matching spell resistance to damage waits for the absorption pool to empty.
  [Lightning rings](https://www.d20srd.org/srd/magicItems/rings.htm) cover electric attacks too.
* The six [scrolls](https://www.d20srd.org/srd/magicItems/scrolls.htm) use their own caster
  levels. The two energy scrolls fix fire at creation. Water Breathing divides its ten hours
  among living companions. Darkvision, Death Ward and Freedom of Movement use the same
  rules as their spells. Any reader can activate these adaptations.
* The [minor planar traits](https://www.d20srd.org/srd/planes.htm) apply at turn end.
  Positive restores two HP. Negative deals 1d6 necrotic damage to living creatures.
  Death Ward stops it. Travel retains one point per watch. Major dominance, overload
  and draining levels on the Negative Plane remain open.
* A personal [spell save](https://www.d20srd.org/srd/magicOverview/spellDescriptions.htm)
  uses spell level and the relevant ability. The tests for Fireball now distinguish
  the ifrit's penetration check from its save DC and keep the scroll at DC 14.

### Shared senses and adoption

Run `bun scripts/srd-adoption.ts`. Count each source once per quality, including the ettin skeleton
whose block lists darkvision twice. The attack columns overlap and cover only unpaired records.

| Quality | Paired | Unpaired | No special attack listed | Improved grab | Spell-like abilities | Poison |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Darkvision 60 ft. | 95 | 186 | 26 | 33 | 40 | 29 |
| Low-light vision | 86 | 94 | 12 | 14 | 12 | 5 |
| Scent | 64 | 65 | 11 | 9 | 5 | 2 |
| Tremorsense | 7 | 20 | 4 | 10 | 1 | 11 |
| Blindsight | 6 | 8 | 1 | 5 | 0 | 0 |
| Alternate form | 0 | 26 | 7 | 2 | 4 | 2 |

A single source can have several playable forms. Of the original 101 forms paired to 60-foot darkvision,
24 fought without light. The first pass brought that to 111. All eight forms paired to blindsight can
target invisible foes on their own plane and ignore visual concealment. The audit builds rank-one
fighters. The fight tests cover the difference between those senses, summons and both sides of a fight.
The spell tests cover gaining and losing sight. These checks leave the grades above unchanged.

Seven ancestries also carry darkvision into a fight. The dwarf and kobold use the first-level
warrior entries. The goblin, gnoll, minotaur, ogre and troll use their namesake entries. These
characters can already enter play through a calling. They count separately from fixed monster
blocks. A gnoll guard now has its own fixed record. A generated gnoll commoner still uses its calling.

The company’s light determines illumination for the encounter. Each combatant supplies its own senses.
This approximation omits distances, colour, the medium carrying a signal, sensory organ failure and
lights carried by the opposing side. Exploration still uses the company’s light for reading and searching.

### Fixed opponents in generated dungeons

The adoption script counts starting groups across four dungeon purposes and 24 seeds each.
The control used this same build with each habitat’s optional `encounters` list removed in memory.
A different choice changes subsequent groups, so totals differ.

| Habitat lists | Groups | Paired | Both grades | Distinct source monsters | Sources with a passing form |
| --- | ---: | ---: | ---: | ---: | ---: |
| Base | 3,061 | 1,781 | 406 (13.3%) | 43 | 14 |
| With named forms | 3,022 | 1,831 | 628 (20.8%) | 54 | 30 |

These are grades for the species id on the plan. The audit excludes later waves and does not check
the final fighter after other variations or count encounters reached by a player. Eight of the ten
new forms appeared. The chimera skeleton and wyvern zombie still need sightings in a larger sample.

The gnoll guard’s battleaxe passes from creation through combat equipment and into the world.
In `test/deep-leaves.test.ts` two guards yield and the company picks up both distinct axes.
The same declaration covers armour and other fixed outfits.

1. Model absent ability scores. Undead still use Constitution 10 and mindless forms Intelligence 1.
2. Separate detecting a presence, locating a foe and seeing a target. Scent can warn the company
   before an ambush. Tremorsense needs shared ground and should lose a flying target. Low-light
   vision needs dim light. None of these alone should let the player read a scroll in total darkness.
3. Reuse those distinctions for hiding, targeting spells, invisibility and gear. Keep a borrowed
   body’s movement separate from special senses. All 26 alternate-form records remain unpaired.
4. Pair the next batches with limited innate casting and holds that can be broken. Together with
   darkvision these address common combinations. Count a new arrival only after proving a route to it.

### Spell closeout by school and subschool

The wizard denominator includes 375 shared Sor/Wiz entries and two Wiz entries, Mnemonic
Enhancer and Mage’s Lucubration. Both wizard-only spells now have a play test.
The 371 Core rows in the supplied list cover all 377 after splitting Protection from and
Magic Circle against into four alignments each. The other 878 rows come from supplements.
Track their editions and repeated names separately from the 605-title Revised SRD inventory.

### First supplement spells (DR-566)

The eleven orbs share ranged touch. Damage ignores spell resistance. The five lesser spells
also answer to their Miniatures Handbook names. Use the Complete Arcane dice for the
[lesser orbs](https://www.mordaedil.com/dnd/?sp=4608), [sound](https://www.mordaedil.com/dnd/?sp=4616)
and [force](https://www.mordaedil.com/dnd/?sp=4615). A hit with a full elemental orb calls
for a separate Fortitude save against one round of affliction. [Electricity](https://admin.dndtools.org/spells/complete-arcane--55/orb-of-electricity--466/)
needs metal armour for that effect.

The five ninth-level entries use the levels in the supplied list. Each has a playable combat effect.

- [Superior Invisibility](https://www.mordaedil.com/dnd/?sp=3920) conceals a creature from
  direct attacks even with blindsight or See Invisibility. True Seeing still works. There is no
  object target or separate simulation of scent and tracks.
- [Sphere of Ultimate Destruction](https://www.mordaedil.com/dnd/?sp=476) attacks one foe
  each round. Resistance applies at casting. Redirection, objects and remains need further work.
- [Prismatic Deluge](https://www.mordaedil.com/dnd/?sp=831) uses a burst and the seven
  Prismatic Spray outcomes. The cylinder and double rays remain open.
- [Frostfell](https://www.mordaedil.com/dnd/?sp=1313) freezes living foes for the encounter
  or deals cold damage on a save. Terrain, weather, possessions and thawing remain open.
- [Abyssal Army](https://new.dndtools.org/spells/abyssal-army-2146) calls the opening wave
  using dretches and the encounter limit. Later waves need timed reinforcements and the
  named demons. Summons leave at the end of battle.


### Wizard supplements (DR-595)

Run `bun scripts/wizard-list.ts` for each level or add `--json` for the matching and
remaining identifiers. The [index](../../../design/wizard-spells.md) contains 878 supplemental
rows. Ignore punctuation and case and count a title once at each level. That leaves 844
entries, or 839 after merging five alternate lesser orb names. The report checks identifiers,
school and level against the playable arcane list. It can miss unrecorded synonyms. It uses
the SRD manifest for Core availability and proof, independently of the supplement matches.

51 supplemental spells cover 69 rows. The 16 added in DR-595 cover 29 of those rows.

- [Repair Minor through Critical Damage](https://admin.dndtools.org/spells/spell-compendium--86/repair-critical-damage--4091/)
  mend a damaged construct on either side. Touch uses ordinary creature selection.
- [Jet of Steam](https://new.dndtools.org/spells/jet-of-steam-825) strikes a line without lighting objects or burning webs.
  [Blast of Flame](https://www.dndtools.org/spells/spell-compendium--86/blast-flame--3964/)
  and [Blast of Sand](https://dndtools.net/spells/sandstorm--85/blast-of-sand--3130/)
  use cones and bypass spell resistance. Both follow battle ranks.
- [Fireburst](https://dndtools.net/spells/miniatures-handbook--75/fireburst--1969/) and
  [Greater Fireburst](https://new.dndtools.org/spells/fireburst-greater-502) use the
  Miniatures Handbook dice and share a radius of one rank. Both spare the caster.
  [Lingering Flames](https://dndtools.net/spells/complete-mage--58/lingering-flames--827/)
  burns on casting and at two round boundaries. Passing through between pulses is safe.
- [Summon Undead I–V](https://dndtools.net/spells/spell-compendium--86/summon-undead-v--4282/)
  offers six bestiary entries, one or more per tier. A lower tier gives two or four
  creatures. The caster's usual summon limit applies. Other kinds and the separate
  caster-level limit on each creature's Hit Dice remain open.

**Twelve candidates and seven more (DR-597).** All nineteen are adaptations. Each
matches one supplemental row. See test/wizard-supplements.test.ts for the combat and field proofs.

- Mass Darkvision, Mass Fly and [Mass Resist Energy](https://new.dndtools.org/spells/resist-energy-mass-4096)
  use battle ranks. Travellers share one rank for sight and energy wards. One choice of
  energy covers the group. [Mass Charm Person](https://new.dndtools.org/spells/charm-person-mass-3039)
  takes the named humanoid first, then the lightest others within twice the caster level in Hit Dice.
- Power Word Fatigue, [Sicken](https://new.dndtools.org/spells/power-word-sicken-3092),
  Deafen and Petrify use current hit points up to 100. Timed effects use the encounter
  clock. Petrification needs a named victim in combat and lasts until removed.
- Animalistic Power and its mass version use the strongest enhancement to each score.
  [Blinding Color Surge](https://new.dndtools.org/spells/blinding-color-surge-2983)
  hides the caster even on a successful save. Shadow Binding shares a save for dazing
  and entangling. Its separate escape check and daylight cancelling Veil of Shadow remain open.
- [Dimension Hop](https://new.dndtools.org/spells/dimension-hop-2921), Dimension Step
  and Regroup change the occupants of later bursts. Group members share a destination.
  Per-creature destinations would support Shuffle and Tactical Teleportation. Jumper
  and Greater Jumper need repeated moves during the spell. Ranks omit distances in feet.
- [Whelm](https://dndtools.net/spells/players-handbook-ii--80/whelm--2957/), Whelming
  Blast and Mass Whelm use [nonlethal damage](https://www.d20srd.org/srd/combat/injuryandDeath.htm#nonlethalDamage).
  Matching current HP limits actions. Exceeding HP knocks the creature out. Healing
  reduces the tally even at full HP. The tally ends with the encounter. Carrying it
  into the world needs hourly recovery and a ruling on custody of unconscious opponents.

**Interrupt rehearsal (DR-601).** Battle.pendingBlow identifies the foe's selected
command before Battle.done keys its draws. HeavyBlow.lands requires the same striker,
attack and target. The test in test/small/heavy-blow.test.ts reads the command repeatedly,
changes a returned copy and lets the original proceed. The ordinary and active clocks
each reproduce their own uninterrupted events and states. On a detached copy, Defend
can still brace the target and leave the attacker open. The live fight stays untouched.
An owner-turn condition now ticks at turn end even if it prevented the turn. A one-turn
daze skips exactly one action window, including under active time.

**Celerity remains open.** Reactions.provoke answers automatically inside an action.
ApparentTime continues the current actor's turn. A voluntary interrupt needs a choice
before a different actor's action resolves. Start with one telegraphed heavy blow.

1. Hold the declared command with its actor, target, initiative cursor, active clock
   and draw key. Offer pass or interrupt before the blow rolls. Opening the choice costs nothing.
2. On acceptance spend one slot, suppress nested prompts, take the permitted action
   and record the caster's daze through the next turn. Distinguish a move, a standard
   action and a full round before offering the three versions.
3. Recheck the original actor and target, resume once if legal and advance once.
   Test an invalidated blow and slot use across a save and replay in both initiative modes. ReadyClock must preserve turns owed during windup.

Of 377 wizard titles, 219 have a strict match on the wizard list. A further 86 are available
with a measured difference, conversion or proof still open. The other 72 are absent at the
source level. Even at ninth level, with all 24 present, 14 pass the stricter check.
For clerics, 103 of the 161 available titles meet that check.

Run `bun scripts/srd-manifest.ts` for both tables. One title counts once even when several books
teach it. A passing comparison can include a documented conversion. Check the behavior itself
before claiming full alignment. Nightmare, for example, has a test for a waking foe's save,
damage and fatigue. A sleeping recipient at a distance and the next day's lost recovery remain open.

The manifest lists converted fields and every mapped version still needing a correction, conversion
review or proof. Its strict count requires a matching school, list level, resolution without conversions
and a named identity test on the same version. Of 605 titles, 269 meet that bar on a version,
238 on every mapped version. Of the 291 proved structural and resolution passes, 22 still use
a conversion. These counts leave material costs and rules outside the ten fields unassessed.

### The two books and their studies (DR-570)

Both books teach every title on their source list already playable in another tradition.
All eleven ninth-level cleric spells are available. Five pass the strict check.
The fourteen corresponding domains have 85 of 126 printed lessons available at the
published rank. Keep the local lead lesson and offer a shared spell among the three.
Wind Wall costs a second-level slot in Air and a third-level slot on the ordinary cleric
list. The class comparison still flags the difference. Borrowed prayers are open to
their own domain and any other domain with an explicit lesson at that rank. For example,
Light and Hospitality both teach Prismatic Sphere. There is no separate daily domain slot.

The play check in test/spell-lists.test.ts builds a level seventeen character in each
specialization. Each counted title must be known or offered for a lesson at its printed
level in at least one of those books. A wizard can learn universal cantrips after creation.
Opponents draw battle spells without spending a pick on a field-only ritual.

Flame Strike keeps the divine half through fire resistance. Guidance helps attacks,
Greater Command orders a fall and Remove Paralysis frees one creature. Poison deals its
first injury only. Break Enchantment clears selected conditions without a caster check.
Augury reads immediate dangers along adjacent routes. Its uncertainty and the longer
consequences of the proposed act remain open.

### Twenty more wizard titles (DR-593)

The wizard list reaches 305/377 (80.9%). Flaming Sphere clears the ten measured fields.
Its repeat costs a combat action.

* Hold Portal and Arcane Lock seal doors. Walls of Ice, Force, Iron and Stone bar routes
  from both sides. Passwall opens a temporary route, Phase Door spends a charge per company
  crossing and Stone Shape opens a stone partition permanently. Physical locks survive.
  Check material, thickness and individual passage next. Wall of Force rounds
  up to whole minutes. Locate Creature gives a bearing along visible adjacent routes only.
* Ghost Sound distracts one foe. Ventriloquism and Veil help companions pass watchers.
  Animate Rope binds one foe. Sound placement, chosen appearances and rope custody remain open.
* Gust of Wind disperses fog. Wall of Fire burns one rank. Black Tentacles grapples that rank.
  Telekinesis trips one foe. Chill Touch harms the living and frightens undead. Add wind by
  size, crossing damage, other maneuvers and Strength injury before treating these as complete.

### Field targets, delayed saves and spell clocks (DR-594)

The catalog gives 28 field spells a delivery and a duration. Other books inherit these when
they teach the same spell. The delivery admits a spell to a world action and supplies the
handbook target. The action checks the actual route, person or place. Count a single wall as
one target even when the spell's header limits its size. Keep a whole site distinct from a
radius. The comparison measures shape only. A single target match cannot prove every legal
material or the number of eyes summoned.

A field deadline includes the casting time and the full duration, in minutes. Inspect the
clock after crossing a watch boundary and after restoring the game. Arcane Sight follows a
moving caster. Prying Eyes watches routes from the launch site until departure. Phase Door
uses a finite pool of crossings. Its remaining uses survive a save.

Each attacker checks Will once against a figment. The caster's score at casting sets the DC.
Minor and Major Image, Wall of Fire and Veil start counting their remaining time after the
caster releases concentration. Veil also checks resistance and Will for an unwilling subject.
The save audit reads binding checks and shadow disbelief, including a second save on a copied
attack. Grease and Animate Rope take their Reflex saves from the spell text.

These changes take the mapped titles failing resolution from 120 to 100. The remaining
differences overlap. Targeting occurs on 65 titles, duration on 36, saves on 28 and DC on 28.

### Wizard work remaining (DR-569)

Of the 86 wizard titles under review, 59 have a targeting difference or conversion and 33 a
duration difference or conversion. The sets overlap. Measure the subjects and clocks of field
actions from their rules. An empty combat effect list cannot establish either. Among 72 missing
titles, the manifest assigns nine first to objects, eight to shelters, six to messages and seven
to triggers. Follow a portable object from acquisition through enchantment and transfer first.

* **See a place without visiting it.** Arcane Eye and Clairaudience/Clairvoyance chart one
  adjacent place. The mobile sensor follows visible open routes. Both last one minute per level after the
  ritual. Detect Scrying notices a sensor here. False Vision masks occupants. Range in feet,
  listening, a chosen false scene and a check to identify the viewer are still open.
* **Change a fight.** Fire burns the whole rank of a Web and deals 2d4 to those it held.
  Grease repeats a Reflex save with a combat penalty for falling. Sleet Storm hides a rank
  and Wind Wall stops missiles. Check footing, walls between ranks and wind next. Blight
  needs a plant body. Its test supplies one. Hypnotism uses living Hit Dice and a separate
  duration roll. Disguise Self and Seeming grant stealth without a chosen identity. Mount
  and Phantom Steed use the light horse in combat. Riding and travel still need a mount.
* **Divide a volley.** One slot buys the usual missiles or rays. Split alternates them
  between the chosen foe and the first other visible foe. Arbitrary allocations remain open.
  Flare affects one subject and the direct Freezing Sphere bursts. The latter still lacks the
  delayed globe. True Strike ends on the next attack or at the end of the next round.
* **Keep a permanent change.** Soul Bind, Temporal Stasis, Baleful Polymorph, Permanent
  Image and Trap the Soul use the removal clock. A condition needs a continuing subject.
  A discarded encounter body still has no independent prison, gem or place in the world.
* **Prepare and recall.** Mnemonic Enhancer prepares three temporary levels for a day.
  Kyr spends them on the next eligible spells. Its retain option, components and casting delay
  remain open. Mage’s Lucubration records actual casts while known, excludes item and innate
  powers and freezes the eligible names at casting. The next eligible use within a day picks
  the spell. Cantrips already cost no slot.
* **Use a route or make one.** Spider Climb, Levitate and Gaseous Form cross climbing
  obstacles. Mist passes through cracks and resists ordinary blows. Jump adds to a jumping
  check. Water Breathing divides one pool of watches among living recipients. Expeditious
  Retreat improves escape odds. Tongues permits parley with a thinking foe across a language
  barrier. Test these at authored obstacles. Flight speed, currents, changing armour and
  the weight of lifted objects remain open.
* **Read a signature.** Arcane Mark persists until dismissal or Erase by another reader.
  Detect Magic reveals the writing and Read Magic keeps the reader’s recognition of the
  signature. Detect Magic surveys a site for up to a minute per level.
  A cone and sustained concentration remain open. Loose objects, pages and graded aura strength are still open.
* **Enchant one weapon.** Keen Edge, Align Weapon and Disrupting Weapon share the custody
  rules of Magic Weapon and Greater Magic Weapon. Each cast targets one wielded manufactured
  weapon. Its bearer supplies Will and spell resistance. Separate item saves, loose targets
  and groups of projectiles remain open. Keen Edge uses the game’s base threat of 20.
  A second blade gets no benefit. A handoff preserves the priest’s original save difficulty
  and caster level. Against a balor or marilith, good alone still leaves the cold iron requirement.
* **Follow the bearer.** Four circles and Invisibility Sphere use the chosen creature’s rank.
  A successful save or blocked cast prevents the entire ward. Recipients are selected at casting.
  Movement, separation, objects, inward binding diagrams and perception inside a sphere remain open.
  Mass Invisibility reaches both ranks. Remove Fear counts one extra ally per four levels and ends
  fear outright. Rage keeps its duration until concentration ends. Animal Growth still lacks reach.
* **Resolve the remaining conversions in batches.** Eighteen spells now use spell level and the casting
  score modifier plus any explicit bonus. The audit retests a match at caster level twenty.
  Entangle and Hold Animal use local cleric lists, so their source DC comparison stays open.
  The ten callings now use base save tables at the current effective level. A direct spell save
  against a named harm such as fear or disease keeps its immunity and can succeed every time.
  The catalog uses fighter for warrior, wizard for mage, rogue for thief, psion for mystic and
  aristocrat for noble. Classless bodies without printed saves still add level. Check racial
  Hit Dice next. Multiclass base saves will need the levels of each calling separately.
  The touch check now distinguishes willing and dead recipients from a resisted curse. Raise
  Dead still restores half health and lacks the source costs. Keep its identity grade open.
  Cure and Heal mend living allies or harm undead foes. The four mass cures share a count
  between both sides. Mass Heal can cleanse every living ally and harm every undead foe.
  Encounter order and allegiance decide recipients. Choice and spacing remain open. Keep the
  two branches visible in the audit because the source headers describe a harmless touch.
* **Name an ally.** Both books share 94 entries across the nine Summon Monster lists.
  Choose one ally at the spell’s tier, 1d3 of one kind a tier below or 1d4+1 of one kind
  from a still lower tier. The lower list supplies the encounter level. The higher spell
  pays the slot and sets the duration. The plain command keeps the local draw. The encounter
  limit still applies. Check aquatic forms, templates, arrival time, placement and dismissal
  next. The new beasts have their attack routines. Two claw hits can rend the same victim
  once per routine. Pounce, rake and stampede remain open.
* **Test both outcomes of a save.** Shout, Greater Shout and Sunburst retain damage on
  a successful save. Antipathy leaves discomfort on a successful save against flight.
  Entangle still needs reduced movement on success and repeated checks.
* **Repair the common cases first.** Of 100 mapped failures, 5 differ only on save and
  difficulty, 29 only on target, 5 only on duration and 12 only on target and duration.
  Eight of those twelve are Symbols. Each battle mark has a trigger and its own clock.
  Area dispelling checks the mark separately from spells on each occupant. Disjunction ends
  the mark outright. A lasting injury can survive either. The next proof is a world inscription
  with a dormant state, a chosen trigger and a clock that survives leaving the site and reloading.
  The current rank and battle clock do not meet that requirement.
  The four alignment auras now count their casters first and skip allies in another rank.
  Hypnotic Pattern and Rainbow Pattern keep the original cast on its subjects while the
  caster spends actions concentrating. A failed injury check releases the spell. Damage to
  a fascinated creature frees only that creature. Rainbow Pattern still stays in one rank.
  For Scintillating Pattern, time the display independently of each victim’s rolled recovery.
  Freezing unconsciousness, stunning or confusion would extend the wrong effect.
* **Review the 62 unmapped titles with no flagged dependency.** Read the source text for each.
  Start with transmutation (23), evocation (12) and enchantment (11). Reject a close name when
  the effect is wrong. For the rest of the 211, use the manifest's primary tasks. Object custody
  and equipment come first, followed by area delivery and summons.
* **Prove one subschool end to end.** Blink is the Gatekeeper's course. Of eleven source
  teleportations, four pass with proofs. Check Dimension Door's destination, Plane Shift's
  unwilling target, Refuge's token and Teleportation Circle's trigger and lifetime. Then use
  the object work for Teleport Object. Tree Stride and Transport via Plants need real trees,
  a legal exit and a failed journey that leaves the party in place.
* **Keep lessons distinct from source classifications.** A first study leads each school or
  domain rank. A minor school also offers other eligible spells of its subject. Blink itself is
  motion. It bridges third level without changing its classification. For Light, test the same
  hidden target before illumination, under a revealing light and after darkness returns. For
  Sound, test the same cast in a quiet room, through a door and under Silence. For Dreams, connect
  the sleeper to the next rest. Greater Wish is a local ninth-level summit outside the 605.

### Read a character back from paper

The first printed spider had Dexterity 17, a check bonus of +1 from the original 13, and climbing attributed
to gear. The field check and carrying capacity now read the same physical body as combat. The character sheet
credits Spider Form for climbing. Keep comparing the record with an action a player can take.

1. **Equipment and attacks.** The spider now bites and the sheet shows its dagger stowed. Next suppress
   incompatible armour and worn item effects at the source so a hidden blade's passive gifts and hooks
   cannot affect a bite. Compare burden, armour class and a triggered effect before and after dispelling.
2. **Durations and sources.** The record can say a form has 134 rounds left or two watches remaining.
   Field time rounds up when the first watch passes. Preserve the unspent fraction when moving between
   clocks. Show each change of score with its source, bonus type and suppressed alternatives.
3. **Scouting and movement.** Distinguish a spider's climb from a trained climber's equipment and an
   eagle's view from ordinary wayfinding. Print movement modes and prove them at an obstacle.
4. **Spellbooks.** Rows carry the prepared names and per-spell DC. Include the caster level and actual
   duration at that level beside the scaling rule. Multiple callings will need separate sources of slots.

### One transformation through the five shared rules (OR-9878)

1. **Choose the recipient.** Fourth-level Polymorph accepts the caster or a living ally.
   Heteraeos turns a humanoid foe into a sheep on a failed Will save. Baleful Polymorph
   uses Fortitude. A successful save preserves the current form. Explicit consent remains open.
2. **Borrow a body.** Polymorph reads physical scores from the bestiary. A black bear takes
   3 Hit Dice, a wolf or spider 2 and an eagle 1. The spell costs one slot for the chosen form.
   The bear and eagle strike three times in a melee action. The wolf and spider bite once.
   The subject keeps its attack progression. Secondary bites have −5 to hit and half the positive
   Strength bonus. Forecast and execution use the same sequence. Poison and trip remain open.
3. **Keep custody.** The weapon stays with the subject. Its enhancement stays on that instance,
   keeps running during the change and returns for the remaining duration. Extend this to armour,
   shields and the use of items that require hands.
4. **Resolve the new body's actions.** A bear should be able to maintain or escape a hold.
   A mouse should have a way to flee. Check limbs, speech and movement before offering an action.
   Today hostile sheep and mouse forms lose their actions. Dragon and bear bonuses cannot stack.
5. **Cross the encounter boundary.** Polymorph survives a save and a fight projection. The road
   spends the remaining rounds on the watch clock. A spider can fix a rope before the spell ends
   (test/field-magic.test.ts). Dragon flight ends with Shapechange while an independent flight
   spell keeps its own duration. Still to check are footing at expiry, death and revival.

Metamorphosis follows the transformation subschool from Mending through Polymorph to Shapechange.
The first four bodies use the company's existing skills. A spider answers climbing, including the old
wall in Quittance. An eagle grants wayfinding and flies in combat. A wolf grants woodcraft and a bear
grants brawn. These skills are broad adaptations. A mouse under a locked door needs a narrower rule.
Check the aperture against the individual body, keep companions on their side, then let the scout
open the door from within. Likewise a view from the air should reveal a route without transporting
the company. Both need a place for a scout away from the company.

### From a catalog to play

Run `bun scripts/census/srd-content.ts` for the room and item samples and
`bun scripts/census/content-flow.ts` for the whole local catalog. The earlier sample counted 521 things,
655 spell entries and 137 base creature kinds. Of those, 486 things and 299 spells pass its
usefulness checks. Three or more files name 234 integrated things, 11 integrated spells and
52 integrated creature kinds. A mention in several files remains a proxy for integration.

* The DR-598 census found 4,434 resident groups in 160 plans. Of these, 4,314
  name a species, 2,664 match a mapped form, 968 pass resolution and 706 also have
  a focused proof. These are planned groups, separate from the kept encounter sample
  above. The most frequent mapped gaps include bat (177), xill (137) and bear (105).
  Compare warnings, defences and ways around the fight before changing placements.
  Leave the 157 hollow_stalker groups outside the SRD target pending a source match.
* All 51 cited items have a loot tier and pass the local usefulness check. Of these,
  27 lack a named placement and four meet the integration threshold. The town's innkeeper
  now sells the six protective scrolls alongside the earlier stock.
* The Ring of Spell Turning follows the owner's targeted save rule. Its additional die and
  natural twenty are separate from the Revised 3.5 ward's finite reserve. The Ring of Reprisal
  keeps Orsino's percentage and damage rules. The Wand of Wonder uses Orsino's nine spells
  at the user's level. Keep all three outside the Revised 3.5 count.

### Recommended order and finish lines

1. **Put proven forms in front of players.** OR-13226. The creature manifest now lists 19 sampled source
   records with a passing alternative and no sampled resolution pass. Start with zombie versus
   zombie/mound (12 opening groups, 34 den groups), spider/great/cave versus spider/medium_spider
   (3 and 35), then rat versus rat/cellar (5 and 29). Compare each pair against the same low-level
   company before changing a placement. Test a warning, an available counter or way around, and
   recovery after a loss. Keep the old body where the replacement would make a required fight unfair.
   Refresh the encounter sample in CI and compare the exact forms and whole groups. Keep player
   observation of the warning and choice separate from automated success.
2. **Repair mapped spells before adding more tests alone.** OR-13227. Of 100 titles failing
   resolution, 93 differ on save, difficulty, target or duration. Of 31 differing on a save
   or its difficulty, 3 are marked harmless in the source.

   Team stands in for willingness. Allies accept the spell and lower resistance for that cast.
   A chosen foe checks spell resistance first where applicable and gets one save for the whole
   cast. In a group the primary costs a place even on success. Spare places go to allies in
   the same rank in encounter order. See `test/spell-groups.test.ts` for both Mass Endurance
   versions, Regenerate, the restorations and the four alignment auras. Enlarge Person still
   lends brawn in the field. Wish copies use the paying slot for their save difficulty.

   Open limits include declining an ally’s spell, choosing several unwilling targets, hostile
   touch attacks, recalculating hit points with Constitution and targeting objects separately.
   Keep object spells on the custody path below.
3. **Prove recall next.** OR-13228. A loose item now keeps charges, material and the unspent duration
   of a weapon spell across a reload. The first dependency of 21 object and 12 equipment spells
   has a test in field-magic and small/state-kinds. Next test an attempted recall while another
   creature holds the item, then a successful one from a container. Verify a unique owner and
   the disappearance of the old location. Use the same custody rule to empty an expiring room.
   Pin the source item inventory and grade acquisition, activation, depletion and transfer separately.
4. **Expand the bestiary by mechanic.** OR-13229. Starting at 153, the 55 remaining records without special
   attacks, 51 with spell-like abilities and 45 with improved grab would bring the ceiling to 304.
   Each record counts in its first matching group only. A further 21 list poison. These are
   opportunities, not migration estimates. Seventy unpaired records lack an ability score and 198
   list darkvision at 60 feet. Test absent scores, a sustained grapple and escape, and detection
   through changing light before giving those mechanics credit. Exercise a feat in the same action.
5. **Keep long-lived identities separate.** Test a death and a single willing return after reload
   before Clone. Give a created creature its own inventory and a controller who can disappear.
   Prove Simulacrum and Create Greater Undead with loss of control. Keep hourly powers, conditional
   healing, remote communication and weather in the remaining work until an actual clock or journey
   changes the outcome.

For each source record keep a mapping, a rules comparison, an executable proof, and a route a player
can take. Record a deliberate adaptation with its divergence and rationale. Leave missing behavior
open. A closeout report should account for every record in the agreed scope, name every exception,
and include recent seeded walks and observed player choices. The 300-monster target measures breadth.

Regenerate the local counts with the five manifest and fidelity scripts below. The expensive
`bun scripts/srd-fidelity.ts --encounters` run belongs in CI. The rest of this document records
earlier measurements and the order in which the branch reached the current state.

## Historical baseline and implementation notes

Baseline at f3d23fe03e, 28 December 2026. Regenerate with the five scripts under scripts/
(srd-manifest.ts, srd-fidelity.ts, srd-creature-manifest.ts, srd-condition-manifest.ts and
srd-feat-manifest.ts). Keep the [5.2.1 glossary comparison](srd-core.md) separate.

| Unit | Coverage | Remaining evidence |
| --- | --- | --- |
| Distinct spells | 330 of 605 mapped | 159 miss a measured field, 22 pass without a named proof, 149 pass with one. Of 275 unmapped, 84 have no gap flagged by the field scan. Review those manually. |
| Books at source level | Wizard 255/375, cleric 129/231 | Wizard 7–9 has 84/94, cleric 38/46. Shared titles count once in the spell inventory. |
| Monster source records | 124 of 445 paired | 87 pass resolution including four with identity proofs. Across saved groups, every member passes both structure and resolution in 3/88 opening encounters and 17/541 den encounters. |
| Conditions | 2 faithful, 10 adapted | 12 divergent, 14 absent. |
| Feats | 35 of 110 have counterparts | The manifest stops at a mapping. Add resolution checks before assigning higher grades. |
| Items | 39 local rows cite 27 distinct SRD references before this scroll | Count source.srd35 under data/catalog/items/*.json. Variants share references. There is no pinned source item list here, so no coverage percentage. |

### Initial order of work

1. **Separate a spell from its user.** Start with the [item save rule](https://www.d20srd.org/srd/magicItems/magicItemBasics.htm#savingThrowsAgainstMagicItemPowers).
   The Fireball scroll and Lightning wand in test/fight-carried.test.ts use caster level five and DC 14. Local prices and unrestricted use remain.
   Next compare the same spell from a prepared slot, a wand and an innate power against one resistant target.
   Check the save, duration, spell resistance and exact resource spent. Keep staff rules separate.
   Build the item source inventory alongside this proof, distinguishing charges, activation, worn effects and crafting.
2. **Track an object across owners and places.** Lead with Teleport Object and Instant Summons.
   Move one marked instance, preserving charges and enchantments. Test contested custody, reload and failed recall without duplication.
   Reuse that identity for the 23 object interaction and 15 gear enchantment first tasks in migration-paths.json.
   Add temporary entrances with safe expiry for Phase Door and Magnificent Mansion.
3. **Keep a creature through changes of body.** Bind Clone to the original soul. Test death, refusal and a single return after reload.
   Use separate identities for Simulacrum and Create Greater Undead, with explicit control and equipment rules.
   That leaves Demand, Vision and Control Weather on the [upper wizard list](upper-arcane.md).
   Test a refused message, an unknown fact and a weather change observed on a later journey.
4. **Prove monster actions and feats together.** Among the 321 unpaired source ids, 52 list spell-like abilities,
   51 improved grab and 51 poison. Their union is 132, counting exact lowercased specialAttacks labels in monsters.json
   after excluding creatures cited in concordance.json. These are candidates, often with additional blockers.
   Reuse step 1 for innate casts. Extend the [owlbear proof](creature-review.md) through reciprocal restraint,
   escape and release on death. Exercise a grapple feat on the same opposed roll. Then carry a bite through
   initial and delayed poison saves, attribute loss, immunity and recovery across combat exit.
   Test perception separately before granting detection through darkness (217 unpaired records list darkvision 60 ft.).

Close a rule with a source comparison, a reachable positive case, a refusal or expiry case and a replay.
Record deliberate adaptations separately from matches. Rerun the manifests and the encounter comparison after
each batch. A new pairing alone cannot establish parity. The [mission](BRIEF.md) keeps full SRD coverage outside beta acceptance.

### Monster pipeline after the venom proof

Read the local form table in the creature manifest alongside the source grades. The opening and den
samples contain 29 mapped source records. Only three have a resolution pass on a form actually sampled.
The previous count of 19 allowed an unseen breed to supply the grade. For example, the sample has
the ordinary spider, while the pit breed has the play proof. The samples are historical and omit
authored encounters elsewhere. Summon pools show a separate route, subject to terrain and spell access.

Seventeen breeds cover fourteen previously unpaired titles. The [centipede](https://www.d20srd.org/srd/monsters/monstrousCentipede.htm),
[spider](https://www.d20srd.org/srd/monsters/monstrousSpider.htm) and [viper](https://www.d20srd.org/srd/monsters/snake.htm)
use one venom rule. Each penetrating bite rolls an immediate save and leaves a separate dose.
Cleanse can stop the second roll. Heal also clears the attribute loss. The second roll comes a watch later.
Loss clears after a day, scores stop at one, and Constitution loss leaves maximum health unchanged.
Local poison saves, spider Ensnare, senses and vermin Intelligence remain adaptations.

Both books can call nine of the breeds at tiers [II](https://www.d20srd.org/srd/spells/summonMonsterII.htm),
[III](https://www.d20srd.org/srd/spells/summonMonsterIII.htm), [VI](https://www.d20srd.org/srd/spells/summonMonsterVI.htm)
and [VIII](https://www.d20srd.org/srd/spells/summonMonsterVIII.htm). The local roll chooses a single ally
without the fiendish template. Test a cave call against a living foe, then a poison-immune one.
A useful next play test is whether players can anticipate the difference and choose a better spell.
Before stocking dens, measure each breed against a lone adventurer, give a sign of the danger before
contact and verify that a player can avoid it or treat the wound. Automated proof leaves enjoyment open.

### Candidates beyond 300

Of the remaining 307 records, group by the first applicable label in specialAttacks (case insensitive).
These counts measure demand. Each candidate still needs an appropriate local body and individual review.

| First group | Additional titles | Cumulative ceiling | Next proof |
| --- | ---: | ---: | --- |
| Mapped | 138 | 138 | Verify the actual form at each placement. |
| Empty special attack list | 69 | 207 | Try a hydra. Distinguish fast healing from regeneration and prove its full routine. |
| Spell-like abilities | 52 | 259 | Cast an innate power with a fixed caster level and daily uses, then verify resistance and recovery. |
| Improved grab | 45 | 304 | Keep a paired hold through turns. Check escape, release and a follow-up attack. |
| Poison | 21 | 325 | Try a sting with a separate attack bonus and different losses at each stage. |

Across these groups, 70 unpaired creatures lack at least one ability score. Teach saves and effect
eligibility about absent scores before claiming parity for constructs, vermin or undead. For perception,
207 specify darkvision at 60 feet. Test a changed detection outcome in darkness before expanding that list.

### Shared rules tested on the branch

| Boundary | Evidence | Next failure to test |
| --- | --- | --- |
| Personal and stored spells | fight-carried compares a mage’s Fireball, an ifrit’s Fireball, a scroll and a Lightning wand against a pixie. daily-uses checks the smaller of the innate pool and an individual power’s allowance. | Author a per-kind level and daily allowance independent of encounter rank. Check two powers on the same monster across rest. |
| Objects | field-magic reloads a fallen carrier, raises them and hands off a three-charge wand and an enchanted blade. The blade loses a watch as usual. | Items.drop ends the enchantment and Items.take rebuilds from the definition. Give a loose world object one durable instance before recall or teleport. Test theft and failed recall. |
| Temporary places | high-field-magic tests a saved circle through its final watch. The exit and crossing disappear. | Keep one traveller inside an expiring room. Move occupants and loose gear to a safe existing place exactly once, then reload. |
| Creature identity | raised checks Animate Dead through a battle commit. field-magic checks the same carrier after shrine revival. | Soul binding lasts one fight. Persist the soul separately from the body, with a release path. Exercise simultaneous claims on one soul before Clone. Simulacrum needs its own inventory and controller. |
| Physical holds | fell-owlbear tests rank independence, Ox-Shouldered and release on death. A spell grip uses a separate clock. | The defender still uses Hit Dice plus Strength as an approximation. Add size and base attack, reciprocal restrictions, escape and constriction on a maintained grip. |
| Darkness | long-centipede tests a mixed party at muster. The long centipede, fire beetle and sound-sighted bat avoid the combat penalty. | Only members marked by the encounter are affected. Test a foe outside detection range, then inside, with cover and changing light. Keep invisibility and shared illumination separate. |

These tests add no monster mappings. Keep the placement and grade counts above until a source comparison
or an actual encounter changes them. The most reusable next monster proof is a spell-like ability with
its own limits. The next world proof is loose-item custody, shared by summoning an object and by emptying
a temporary room.

### Horizontal sweep after the shared rules

* Six animal records bring the total to 144 of 445. All six pass structure and resolution at ranks
  one and seventeen. Both spellbooks can call a baboon at tier I, an ape or a monitor lizard at III.
  The summoning test follows each ally through a melee action, including both claws and the ape’s bite.
  The mule, donkey and porpoise remain available to authors. A placement needs a use for each animal
  and a check of the surroundings. No new den sighting is claimed.
* The census now counts 110 creatures passing resolution, including 24 with a named identity proof.
  Of the 301 unpaired records, 63 have no special attack listed. A fresh set of openings and dens
  would test whether the player meets more of these forms. The saved sample still has three passes.
* Darkvision brings the spell count to 331 of 605. The field clock, dispel rule and darkness penalty
  operate on the same subject. Thirteen more spider and centipede breeds can fight without light.
  No detection distance or visibility through magical darkness is inferred.
* Thirteen existing proofs now count in the concordance. The checks in test/effects.test.ts cover
  seven score enhancements, four mass cures and Dispel Magic. Divine Power has its own small spec.
  Fox’s Cunning now raises a mage’s save difficulty through Intelligence. The stored spell keeps its
  own difficulty. Resurrection has a new field proof of a full return with the same charged item.
  Of 331 mapped spells, 164 now pass resolution with a named proof, eight pass without one and
  159 still miss a measured field.
* The item files now have 45 references to 33 distinct source ids. The Magic Missile wand fires one
  dart. Burning Hands, Dispel Magic, Disintegrate and Cure Critical Wounds scrolls cast at levels
  one, five, eleven and seven. These keep local prices and access rules. A ray still needs a hit.

* The dretch brings the total to 145 of 445 distinct source creatures. The 110 resolution passes
  and 24 identity proofs hold steady. Summon Monster III can call a dretch and IV can call ooze
  and water mephits from either book. Their daily Stinking Cloud lasts two and six rounds respectively.
  The dretch can also cast Scare once each day. The tests in test/daily-uses.test.ts check resistance,
  independent use, save and reload, and recovery at night. The saved encounter sample is unchanged.

* Eight hydras bring the distinct creature counts to 153 mapped, 118 passing resolution and 32
  with identity proofs. Each heals before acting and bites once per head. The seven-headed form
  uses the printed 77 hit points for listed encounters and rolls 7d10+38 for rolled encounters.
  The five-headed form can guard the flooded halls (test/srd-defenses.test.ts, pool-13).
  The other seven are catalog forms. Head loss and regrowth remain open. The saved opening
  and den samples do not measure this warden.

The next sweep should distinguish hourly powers from daily ones and check conditional fast healing
on the mephits. The dretch still lacks a good weapon bypass, telepathy and demon summoning.
Keep direct spell calls, observed encounters and player preference separate in the results.


### Multiclassing and the spell path

Keep total character level for experience and track the class taken at each advance. Advancement
currently reads one class for hit dice, features and slots. Level drain needs the same history
to remove and restore the right benefits. The first useful test is a fighter 2 / wizard 1 who
casts a one-round-per-level spell for one round. Repeat after rest, reload and level loss.

For two casting classes, identify the book on each preparation and cast. A wizard / cleric
must spend the selected book’s slot and use its attribute and caster level even if both books
teach the spell. Verify the forecast, actual save, duration and dispel level together.
Offer the class at advancement and distinguish books only where the command is ambiguous.
This is a design direction. Existing characters still have one class.
