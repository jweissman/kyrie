# High magic against the Revised 3.5 SRD

The [engine audit](srd-core.md) traces shared rules that change spell outcomes,
including the corrected fourth collateral save against Meteor Swarm.

## Content review after Dimensional Lock

The [manifest](../../../../scripts/srd-manifest.ts) now asks the same spellbooks that
character creation uses. Run `bun scripts/srd-manifest.ts` to rebuild both lists. Each row
counts distinct SRD titles available at their listed level. The last column in the
generated report identifies gaps with a playable implementation elsewhere.

| Book | Before this pass | After | Levels 7–9 now |
| --- | ---: | ---: | ---: |
| Wizard | 201 / 375 | 201 / 375 | 56 / 94 |
| Cleric | 108 / 231 | 117 / 231 | 30 / 46 |

Across all lists, 268 of 605 titles have a mapping. Of those, 141 pass the resolution
checks and have a named test, 22 pass without a named test and 105 have discrepancies.
The cleric gain includes eight existing titles and one new title, Miracle. Borrowing a
spell through a wish adds a choice in battle and leaves the book count unchanged.

### Results through the content pipeline

- [Shared lessons](../../../../data/catalog/spell-versions.json) supplied the blindness
  option of Blindness/Deafness, Contagion, the circles against Evil, Good and Law,
  Remove Curse and Undeath to Death. The [casting tests](../../../../test/spell-studies.test.ts)
  check the new slot and Wisdom DC, targets and removal. These retain the existing
  adaptations, including the single disease and the rank used for a circle.
- [Plane Shift](../../../../test/high-field-magic.test.ts) now has a fifth-level prayer
  alongside the seventh-level wizard spell. Both check Dimensional Lock at each end.
  The current journey carries the whole company to a plane’s threshold.
- [Miracle](https://www.d20srd.org/srd/spells/miracle.htm) uses the local Magic domain.
  The ordinary petition lifts Feeblemind and Insanity. Fourteen selected copies share
  [the casting choices](../../../../src/rules/spell-modes.ts) with the wishes. A cleric
  can copy an eighth-level prayer or a seventh-level wizard spell and uses a ninth-level
  save DC. No XP is charged for these choices. Deity adjudication, costly requests and
  component accounting remain open.
- [Wish](https://www.d20srd.org/srd/spells/wish.htm) and Limited Wish gained Chain
  Lightning and Remove Curse. Wish also gained Horrid Wilting and Banishment.
  [Combat tests](../../../../test/high-magic.test.ts) check two victims, save difficulty
  and XP expenditure. Only the named choices are supported.
- Four [worked wands](../../../../data/catalog/implements.json) cast the existing
  circles. The [item tests](../../../../test/fight-carried.test.ts) check a warrior
  invoking the ward, the enemy staying unwarded and one charge spent. The
  [catalog test](../../../../test/small/content-cycles.test.ts) checks the shelf
  and loot tier. Three charges and a value of 540 are local balance choices.

### Next decisions

1. **For another catalog entry**, try [Slay Living](https://www.d20srd.org/srd/spells/slayLiving.htm).
   Combine the melee touch used by Contagion with Destruction’s living-target death
   effect. Prove a miss, a failed save and survival for 3d6 plus caster level.
2. **For high wizard magic**, the [38 remaining titles](srd-core.md#critical-path-for-the-38-missing-wizard-spells)
   have no playable counterparts on another list. Reuse spell copying for Greater
   Shadow Evocation, Greater Shadow Conjuration and Shades. First prove that two
   victims of one cast can disagree about the illusion and still make the copied
   spell’s normal saves. [Greater Shadow Conjuration](https://www.d20srd.org/srd/spells/shadowConjurationGreater.htm)
   and [Shades](https://www.d20srd.org/srd/spells/shades.htm) also need different
   chances for nondamaging effects against disbelievers.
3. **For place magic**, an arrival or interaction trigger would serve Teleportation
   Circle and inscribed glyphs. The two remaining cleric gaps with executable
   counterparts warrant review. Glyph of Warding currently travels with its caster
   and frightens an attacker. Augury grants combat bonuses without judging a proposed
   course of action. Copying either would inflate coverage.
4. **For creatures and feats**, the manifests still find 19 encountered creature
   discrepancies and 35 mapped feats. Start with an encountered creature whose attack
   uses a supported rider, then test the full attack and save together. Check a
   trained caster’s Skill Focus against the existing Concentration roll before adding
   more skill bonuses. No creature or feat mappings changed in this pass.

## Second implementation pass

Every available wizard title in this table has a focused test. The census below still
reports 21 with at least one difference, and 39 more have no playable version.

| List | Slot | Source | Book | Pass | Pass with spec |
| --- | ---: | ---: | ---: | ---: | ---: |
| Sor/Wiz | 7 | 35 | 20 | 11 | 11 |
| Sor/Wiz | 8 | 35 | 18 | 11 | 11 |
| Sor/Wiz | 9 | 24 | 17 | 12 | 12 |
| **Sor/Wiz** | **7–9** | **94** | **55** | **34** | **34** |
| Clr | 7–9 | 46 | 28 | 13 | 10 |

- [Gate](https://www.d20srd.org/srd/spells/gate.htm) has one lesson per book. The
  [travel test](../../../../test/high-field-magic.test.ts) covers the company crossing.
  The [combat test](../../../../test/high-magic.test.ts) covers choosing a kind and
  paying 1,000 XP for immediate service. One servant can have twice the caster's
  level in Hit Dice. A group shares one caster level. At level 17 two archons can
  answer. At 18 three can. The local bestiary supplies the bodies, with the battle's
  ordinary summon limit and departure rules. Named creatures, uncontrolled calls,
  contracts and a portal held open between turns remain outside this version.
- [Limited Wish](https://www.d20srd.org/srd/spells/limitedWish.htm) and
  [Wish](https://www.d20srd.org/srd/spells/wish.htm) duplicate a selection of spells
  for 300 and 5,000 XP respectively. The save uses the wish's level. The duplicate
  keeps its own effects and spell resistance. Freeform wishes, item creation,
  inherent bonuses and material components remain outside this selection.
- [Symbol of Death](https://www.d20srd.org/srd/spells/symbolOfDeath.htm) and
  Symbol of Stunning each share 150 current hit points. The chosen creature goes
  first and encounter order resolves distance ties. Each exposure reserves its
  share before saves. Weakness and Insanity have no such limit. All four activate
  immediately in a rank and [check for arrivals](../../../../test/spell-areas.test.ts)
  at round boundaries. The caster is spared. Inscription, attunement, material
  components and dormant runes that survive the encounter still need world rules.
- [Ethereal Jaunt](https://www.d20srd.org/srd/spells/etherealJaunt.htm) and
  [Etherealness](https://www.d20srd.org/srd/spells/etherealness.htm) separate combat
  targets by plane. Force can reach a visible ethereal target from the material side.
  Companions return individually. The encounter has no solid terrain to move through,
  no shunting on return and no special handling for gazes or abjurations.

## First implementation pass

The same census now finds 48 of 94 wizard titles at levels 7–9. Of these, 33 pass the fields
and have a focused spec. The other 15 still have a discrepancy. A pass can include a conversion.
For example, all four meteors still share one point of aim.

| List | Slot | Source | Book | Pass | Pass with spec |
| --- | ---: | ---: | ---: | ---: | ---: |
| Sor/Wiz | 7 | 35 | 16 | 11 | 11 |
| Sor/Wiz | 8 | 35 | 17 | 11 | 11 |
| Sor/Wiz | 9 | 24 | 15 | 11 | 11 |
| Clr | 7–9 | 46 | 23 | 12 | 9 |

- [Meteor Swarm](https://www.d20srd.org/srd/spells/meteorSwarm.htm) rolls each touch and
  explosion separately. A miss still bursts. A direct hit skips the fire save for that sphere
  alone. The census checks both damage rolls and the HP bands of Power Word Blind and Stun.
  [Irresistible Dance](https://www.d20srd.org/srd/spells/irresistibleDance.htm) already used
  a melee touch. The reader now recognises its armour penalty as hostile under the
  [touch spell rules](https://www.d20srd.org/srd/combat/actionsInCombat.htm).
- Banishment spends two Hit Dice per caster level on timed summons. Native planes for
  other creatures and opposed objects remain open. Gate carries the company once to a
  visited open place on another plane. Calling a creature and holding a portal open remain open.
  Both spells also enter the cleric book.
- Scintillating Pattern shares a pool across the stages of one exposure. It does not keep
  drawing creatures under concentration. Moment of Prescience spends its bonus on the next
  attack. Choosing the roll or using the bonus in defence remains open.
- Mind Blank blocks the listed mental spells. Divination outside combat still needs its own
  test. Energy Drain grants temporary hit points to an undead ally. Living victims keep
  recoverable negative levels without the next day's Fortitude checks.
- Insanity persists through dispelling. Symbol of Insanity still fires on casting. The next
  shared world rule is a rune that survives a save and reload and fires on a later entry.
  The next combat tests should cover separate meteor destinations and fire resistance.

## Baseline before implementation

Review of `5512079211`, 26 December 2026. See also [spell studies](spell-studies.md).

**Start with Meteor Swarm for combat and Symbol of Insanity for the world.** The first has
a test that locks in a different outcome for a direct hit. The second already exists in both
books and fires on casting. Giving the rune a place and a trigger would also serve three
missing symbols in both books. These are proposals. The catalog documents both simplifications.

## The two books

Count each [source title](../../../../data/sources/srd35/spells.json) once per list at its listed
slot. Book means an executable entry in [Creation.spellbook](../../../../src/rules/creation.ts)
without a school or domain restriction. This measures selection, before any particular
character's training, score or remaining slots.

Pass requires the same variant to clear structure and resolution in the
[fidelity census](../../../../src/cli/srd-spell-fidelity.ts). It allows recorded conversions.
The last column also requires a focused spec named in the
[concordance](../../../../data/sources/srd35/concordance.json). A spec can prove an adaptation.

| List | Slot | Source | Book | Pass | Pass with spec |
| --- | ---: | ---: | ---: | ---: | ---: |
| Sor/Wiz | 7 | 35 | 15 | 9 | 9 |
| Sor/Wiz | 8 | 35 | 15 | 8 | 8 |
| Sor/Wiz | 9 | 24 | 14 | 10 | 8 |
| **Sor/Wiz** | **7–9** | **94** | **44** | **27** | **25** |
| Clr | 7 | 18 | 11 | 5 | 3 |
| Clr | 8 | 17 | 6 | 3 | 2 |
| Clr | 9 | 11 | 5 | 4 | 4 |
| **Clr** | **7–9** | **46** | **22** | **12** | **9** |
| Sor/Wiz | 0–9 | 375 | 189 | 105 | 90 |
| Clr | 0–9 | 231 | 100 | 64 | 50 |

At slots 7–9, evocation has 10 of 12 titles. Divination has 1 of 7 and illusion 2 of 9.
Conjuration has the largest absolute gap, with 9 of 16 missing. Clerics have none of
their eight high abjurations. A school ladder can still give a specialist a legal cast
at every level through original spells and studies.

## All 44 high wizard titles

Two ninth-level spells pass without a recorded spec. For Dominate Monster,
check control of a nonhumanoid and the return of its turn after release. For Foresight,
check the promised +2 to AC, Reflex and initiative before and after the world clock
expires the ward.

| Slot | Pass with spec | Pass without recorded spec | Fields to review |
| --- | --- | --- | --- |
| 7 | Control Undead, Delayed Blast Fireball, Finger of Death, Grasping Hand, Mass Hold Person, Mage’s Sword, Spell Turning, Summon Monster VII, Greater Teleport | — | Duration for Insanity, Power Word Blind, Prismatic Spray and Waves of Exhaustion. Saves and DCs for Mass Invisibility and Plane Shift, plus targeting for the former and resistance for the latter. |
| 8 | Mass Charm Monster, Clenched Fist, Horrid Wilting, Incendiary Cloud, Iron Body, Maze, Polar Ray, Summon Monster VIII | — | Touch for Irresistible Dance. Saves and DCs for Mind Blank and Protection from Spells. Duration for Power Word Stun. Saves and duration for Greater Shout and Sunburst. Targets and duration for Symbol of Insanity. |
| 9 | Crushing Hand, Mass Hold Monster, Power Word Kill, Shapechange, Summon Monster IX, Time Stop, Wail of the Banshee, Weird | Dominate Monster, Foresight | Saves and DCs for Energy Drain, Freedom and Mage’s Disjunction. Meteor Swarm also flags dice and targeting. |

### Three ways the grade can mislead

- **A discrepancy can come from extraction.** [Power Word Stun](https://www.d20srd.org/srd/spells/powerWordStun.htm)
  uses 4d4, 2d4 and 1d4 rounds across the three HP bands. The local effects have those
  rolls and [the spec](../../../../test/spell-studies.test.ts) exercises the bands. The
  source duration says only “See text”. Compare band endpoints and dice before changing play.
- **A pass can conceal a narrow choice.** [Shapechange](https://www.d20srd.org/srd/spells/shapechange.htm)
  permits changing form each round. The [local entry](../../../../data/catalog/abilities.json)
  supplies one dragon form. A bounded next test would change between two supported forms,
  discard the old benefits, then restore the original body on expiry.
- **A single field can mix two rules.** The extracted [Meteor Swarm](https://www.d20srd.org/srd/spells/meteorSwarm.htm)
  attaches fire to 2d6. The impact deals 2d6 bludgeoning and the explosion deals 6d6 fire.
  Kyr already has both amounts. Its [test](../../../../test/arcane-corrections.test.ts)
  expects all four targets to save. First resolve one aimed meteor against a direct hit,
  a miss and a bystander. Only the direct hit loses its fire save for that meteor.
  Then prove repeated aim and overlapping explosions, with fire resistance per explosion.
  Keep the forecast and combat events on the same resolution path.

## Work shared with clerics

Fourteen titles are absent from both high lists. These account for 28 missing list entries.

| First behaviour to prove | Shared titles |
| --- | --- |
| Leave a rune, return after a save and reload, trigger it once on valid entry | Symbol of Stunning, Symbol of Weakness, Symbol of Death |
| Observe a distant place without moving the party or revealing unrelated rooms | Greater Scrying, Discern Location |
| Check travel restrictions on departure and arrival, preserve the return location | Dimensional Lock, Ethereal Jaunt, Etherealness, Astral Projection, Gate, Refuge |
| Keep a change beyond the scene and let later play read it | Control Weather, Create Greater Undead, Soul Bind |

Refuge costs wizard 9 and cleric 7. Each other pair shares a level. Test both lists.
The [carried glyph](../../../../test/arcane-corrections.test.ts) already responds to a wound.
A placed symbol needs its own location, detection and disarming. For [Symbol of Death](https://www.d20srd.org/srd/spells/symbolOfDeath.htm),
also check nearest-first selection, skipping an oversized victim, and the remaining 150 HP
budget on later entry. A creature staying in the area should not save again every round.

[Energy Drain](https://www.d20srd.org/srd/spells/energyDrain.htm) demonstrates the risk of
fixing a field in isolation. The Fortitude saves come a day later, one per negative level.
An immediate save would be wrong. [Both spells](../../../../test/high-magic.test.ts) already
roll 2d4 levels and respect Death Ward. [LevelDrain](../../../../src/rules/level-drain.ts)
also serves monsters and deliberately allows restoration. Preserve that ruling. Any experiment
with delayed saves should retain the source DC and elapsed time across a save and reload,
and cancel pending checks on restoration. Permanent loss would change the recovery rule.

## Monsters, items and feats at the earlier audit

- The [creature manifest](../../../../scripts/srd-creature-manifest.ts) maps 71 of 440 source
  records. Eleven pass resolution and three of those have identity evidence. In the kept
  opening and den encounters, 29 source records have a counterpart and ten pass resolution.
  Prioritise the 19 encountered discrepancies before extending the roster.
- Across the JSON files in [catalog/items](../../../../data/catalog/items), 39 of 516 distinct
  local keys declare an SRD source, spanning 27 distinct references. This measures provenance.
  Fifteen resistance rings share three references. The [item test](../../../../test/item-gaps.test.ts)
  checks damage before and after equipping, an unrelated energy and two rings together.
  Reuse that setup for overlapping meteors.
- The [feat manifest](../../../../scripts/srd-feat-manifest.ts) maps 35 of 110 records,
  including three of nine metamagic feats and zero of eight item creation feats.
  It awards at most E1. Test Empower and Maximize separately on impact and fire dice
  before extending metamagic to more spells.

## Reproduce the book counts

Run from the repository root in a bootstrapped worktree. The output columns follow the table.
Sum levels 0 through 9 for the whole list.

```sh
scripts/machine/heavy.sh bun -e '
import { SpellFidelity as S } from "./src/cli/srd-spell-fidelity";
import { Creation } from "./src/rules/creation";
const rows = S.rows();
for (const tradition of ["arcane", "divine"]) {
  for (let level = 0; level <= 9; level++) {
    const book = new Set(Creation.spellbook(tradition, level));
    const titles = Object.entries(S.spells).filter(([, s]) => S.listed(s, tradition) === level);
    const variants = titles.map(([key]) => rows.filter(r => r.srd === key && book.has(r.id)));
    const count = predicate => variants.filter(group => group.some(predicate)).length;
    console.log(tradition, level, titles.length, count(() => true), count(S.faithful),
      count(r => S.faithful(r) && r.grades.identity === "proved"));
  }
}'
```
