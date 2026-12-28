# How closely Kyrie implements the SRD rules glossary

Review of `d18780879c` on 27 December 2026. The unit is one of the 150 supplied glossary entries.
The reference is [SRD 5.2.1, Rules Glossary, pp. 176–191](https://media.dndbeyond.com/compendium-images/srd/5.2/SRD_CC_v5.2.1.pdf#page=176)
and the [playing rules, pp. 5–18](https://media.dndbeyond.com/compendium-images/srd/5.2/SRD_CC_v5.2.1.pdf#page=5).
Kyrie also uses Orsino and [Revised 3.5](../../../../data/sources/srd35/spells.json).
Keep those comparisons separate. Adopting the new edition would change the game.

**18 entries match the core behavior examined, 67 have a shared rule with different outcomes,
24 have a narrower example, and 41 lack a counterpart in the reviewed rules.** Thus 85/150
have a shared implementation. Counting a single related spell or scenario brings that to 109/150.
Neither figure estimates the fraction of play that follows the SRD.

Eleven of the 18 matches describe the world, actors and their relationships. Among the first
eight families below, only 7 of 130 meet the core test. Those seven are the score modifier,
ordinary DC comparison, damage application, damage type vocabulary, healing cap, HP accounting
and slot-free cantrips. That is a conservative reading of those mechanics. It says nothing
about every exception, every creature or the percentage of the entire rulebook implemented.

## Critical path for the 38 missing wizard spells

The smallest useful change in combat is to let a fighter make an individual skill check.
The largest remaining group of missing high spells needs a spell that stays at a place.
These are different priorities. The first fits an existing action and event. The second
requires the world to remember a new consequence.

### Training in combat

[The reference catalog](../../../../data/sources/srd35/spells.json) has 605 records. Searching
the duration field for “concentration” without regard to case finds 32. Only two of the 94
Sor/Wiz titles at levels 7–9 qualify, Gate and Scintillating Pattern. Those numbers miss
**casting under adverse conditions**, which matters even for instantaneous spells.

[Combat projection](../../../../src/combat-projection.ts) now brings the fighter's training
into battle. [Combat checks](../../../../src/rules/combat-checks.ts) read current scores,
conditions, proficiency and trait bonuses at the time of the roll. They reuse the existing
check event. This gives three outcomes that can be verified independently.

- A mage can [spend a development](../../../../test/advancement.test.ts) on Concentration.
  The same skill works with Skill Focus and on the sheet. The progression uses Kyrie's
  proficiency, a deliberate approximation of 3.5 ranks.
- [Casting while entangled](../../../../test/entangle.test.ts) tests the acting caster
  once after spending the slot, before placing an area, testing spell resistance, or
  applying damage. An eighth-level Incendiary Cloud requires 23. A roll of 17 with
  Constitution 10 fails without training and succeeds with +6 proficiency. The same
  check machinery handles [injury during Implosion](../../../../test/spell-studies.test.ts).
  [Entangled](https://www.d20srd.org/srd/conditionSummary.htm#entangled) also applies
  −2 to attacks and −4 Dexterity. Movement and escape remain open.
- The [call to yield](../../../../test/small/parley.test.ts) uses the speaker's
  Intimidation training. Its forecast includes certain and impossible outcomes.
  Kyrie's choice of Strength or Charisma remains in place.

The next concentration task is **ownership of an ongoing cast**. The duration list in
[spell-durations.json](../../../../data/catalog/spell-durations.json) only excludes spells
from extension. [Dispel](../../../../src/rules/dispel.ts) already groups conditions by cast.
Use that identity to maintain or release all recipients together. Prove it first on Calm
Emotions, then on Hypnotic Pattern, which keeps two rounds after concentration ends.
An image already dispersed must stay dispersed. A second caster's effects must survive.

### Remaining spells grouped by first dependency

Take the Sor/Wiz titles at levels 7–9 with no corresponding value in
[the spell concordance](../../../../data/sources/srd35/concordance.json). This gives 38 at
this revision. Each title appears once under the first behavior I would test. This is a
planning judgment. Several will require additional rules before they are playable.

| First dependency | Count | Titles |
| --- | ---: | --- |
| A spell anchored at a place | 9 | Antipathy, Sympathy, Teleportation Circle, Screen, Prismatic Wall, Prismatic Sphere, Mage’s Magnificent Mansion, Phase Door, Control Weather |
| Observe or address a distant subject | 7 | Greater Arcane Sight, Discern Location, Demand, Project Image, Greater Prying Eyes, Greater Scrying, Vision |
| Suspend or transform a particular subject and restore it | 7 | Binding, Sequester, Statue, Polymorph Any Object, Imprisonment, Temporal Stasis, Trap the Soul |
| Preserve individual identity through creation, calling or death | 6 | Clone, Create Greater Undead, Simulacrum, Soul Bind, Astral Projection, Greater Planar Binding |
| Track an individual object across owners and places | 3 | Refuge, Instant Summons, Teleport Object |
| Decide whether a body can cross a boundary | 3 | Reverse Gravity, Forcecage, Telekinetic Sphere |
| Resolve an existing spell under a disbelief rule | 3 | Shades, Greater Shadow Conjuration, Greater Shadow Evocation |

**Prototype — [Dimensional Lock](https://www.d20srd.org/srd/spells/dimensionalLock.htm).**
[The shared rules](../../../../data/rules/canon.kyr) keep one active spell per place,
caster and lesson. A separate measure holds its expiry in watches. The campaign already
saves these records, ticks rules at empty places and rechecks action requirements before
execution. A stale Gate command therefore faces the same test as a new offer. Plane Shift,
both Gates, both Greater Teleports and Word of Recall check the departure and arrival places.

[The field tests](../../../../test/high-field-magic.test.ts) cover both books, walking away,
an unrelated destination, expiry and independent wards. A [targeted dispel](https://www.d20srd.org/srd/spells/dispelMagic.htm)
by the original caster spends a spell and removes only that caster’s ward. A second cast of
the same lesson by the same member here waits until the first ends. Independent copies by
one caster would need a cast identifier. Dispersing another caster’s spell needs a check.

This prototype uses the current place for a 20-foot emanation and character level for
duration. Individual spell resistance, battle movement and calling through Gate remain
outside this rule. The next proof is Teleportation Circle. Add a destination to the same
key, check both ends on entry and guard against a second crossing on the same arrival.
A symbol can then share that entry event. [SpellAreas](../../../../src/spell-areas.ts)
already handles battle zones separately.

A full tactical map can wait. Of the 94 high titles, 50 have Close, Medium or Long range
and 35 mention feet in their target text. These sets overlap. Range to the point of aim and
membership in an area are separate tests. A rank and an explicit origin suffice to test
several entry and duration rules before tackling exact geometry.

## Follow-up on the Revised 3.5 rules

The counts, matrix and original probe results below describe the baseline at `d18780879c`.
The follow-up changes the following outcomes. It does not rescore the 5.2.1 glossary.

- [Fortitude, Reflex and Will](../../../../src/rules/saving-throws.ts) are independent.
  The fourth Will total of 10 now passes DC 3. All four [Meteor Swarm](../../../../test/arcane-corrections.test.ts)
  collateral saves pass, including 120 against 25. Immunity spends no roll. Local categories
  such as death still have the Orsino limit. Unclassified ability checks retain their own rules.
- [Weapon and touch attacks](../../../../src/rules/fighting.ts) and the three saves use the
  [3.5 automatic outcomes](https://www.d20srd.org/srd/combat/combatStatistics.htm).
  Both attacks in the probe hit on 20. The attack preview now also accounts for Blind-Fight's
  melee concealment reroll. Critical confirmation and damage still follow Kyrie's rules.
- [Resist Fire](../../../../test/resist-energy.test.ts) now uses
  [caster levels 7 and 11](https://dndtools.net/spells/players-handbook-v35--6/resist-energy--2357/)
  to advance from 10 to 20 and 30 in both books. A matching absorption ward takes priority
  for the entire hit that exhausts it. Resistance resumes on the next hit. The probe's Orsino
  fractions remain additive. Flat energy resistance and fractional modifiers are different
  systems. The pools still spend overlapping temporary grants together.
- [Implosion](../../../../test/spell-studies.test.ts) uses a Constitution-based Concentration check
  to [maintain concentration after injury](https://www.d20srd.org/srd/skills/concentration.htm).
  The DC is 10 plus the spell level and HP lost. Fully absorbed hits need no roll. Failure
  ends further attempts and the spent slot stays spent. Continuous damage still uses the full
  amount. Training now uses Kyrie's proficiency scale. The channel covers successive castings
  of one sustained spell. Duration-only effects do not acquire a concentration check.

### Remaining dependencies

[Command's Fall option](https://www.d20srd.org/srd/spells/command.htm) allows action on
the ground. The [current test](../../../../test/command-fall.test.ts) requires a lost turn.
The [battle loop](../../../../src/battle.ts) also cancels a gathered blow and sustained magic
on a skipped turn. [Pit hazards](../../../../test/small/held-then-fought.test.ts) rely on this
behavior. Nine direct applications of Prone in the hand-authored ability catalog share it.
Separate forced loss of action from posture before changing those encounters. A proving case
should keep the victim's turn, apply the [melee and ranged modifiers](https://www.d20srd.org/srd/combat/combatModifiers.htm)
to the forecast and blow, and allow standing when the effect permits it.

[Formation reach](../../../../src/rules/formations.ts) can identify a long reach trait, but
ordinary melee legality does not consult it. A rank changes when the last front fighter
falls, even if no survivor moved. [Area occupancy](../../../../src/spell-areas.ts) and a
voluntary departure from reach therefore need separate events. Start with a front casualty,
a deliberate move past a guard, and entry into a symbol. Only the second should provoke a
movement reaction. Preserve the shared area preview and replay each event before adding
distances or new targeting controls.

## How to read the counts

- **K** means the defining behavior named in the row matches in the stated scope.
- **D** means a shared procedure exists and differs in a consequential way.
- **L** means a local effect, action or authored situation supplies a narrower example.
- **N** means no equivalent general rule was found in the inspected paths. The linked code
  shows the nearest place to check. An adventure could still script an isolated example.

Each term has equal weight. Parents and children each count, including Jumping, High Jump and
Long Jump. The last family includes the character sheet as a projection of engine data.
The grades are a manual review of the runtime, installed domain, shared Kyr rules and catalog
effects. A matching label, source tag or test name alone earns no credit. The probes and
specs exercise selected paths. They do not independently certify all 150 judgments.

| Family | Entries | K | D | L | N |
| --- | ---: | ---: | ---: | ---: | ---: |
| Rolls and character math | 13 | 2 | 6 | 1 | 4 |
| Turns and actions | 19 | 0 | 9 | 3 | 7 |
| Attacks, gear and defense | 14 | 0 | 9 | 1 | 4 |
| Harm, survival and recovery | 17 | 4 | 10 | 1 | 2 |
| Space, movement and areas | 21 | 0 | 5 | 3 | 13 |
| Conditions | 17 | 0 | 12 | 5 | 0 |
| Senses and hazards | 15 | 0 | 3 | 5 | 7 |
| Spells and supernatural effects | 14 | 1 | 6 | 4 | 3 |
| World, actors and social rules | 20 | 11 | 7 | 1 | 1 |
| **All** | 150 | 18 | 67 | 24 | 41 |

## Where a spell changes its outcome

### 1. A saving throw depends on earlier saves

[The save resolver](../../../../src/effects.ts) checks immunity, adds the ability modifier,
level and bonuses, compares with the difficulty and consults a per-kind counter. The
[installed rules](../../../../data/catalog/vocabulary.json) cap successes at three.
[Fixed creatures](../../../../src/rules/fixed-stat-block.ts) adjust the bonus to recover a
printed save, but still encounter the cap.

For four independent same-kind saves with a 50% chance each, an unbounded defender saves
against all four 1 time in 16. With this cap the chance is zero. The fourth roll can still
succeed if at least one earlier save failed. This matters for repeated blasts such as
[Meteor Swarm](../../../../test/arcane-corrections.test.ts). A correct spell DC and four
separate rolls can still give the wrong joint result. In the probe below the fourth
collateral save failed with a total of 120 against DC 25. This example uses the
[3.5 spell’s separate bursts](https://www.d20srd.org/srd/spells/meteorSwarm.htm).

### 2. Two attack paths give different answers on the same die

[Attack resolution](../../../../src/rules/fighting.ts) uses descending armor and a level-based
threshold. A fixed weapon attack bonus activates a special rule for natural faces. Ordinary
attacks and [touch attacks](../../../../src/rules/touch.ts) can miss even on a natural 20.
A spell touch also strips armor and uses a physical score. Reversing the sign of the displayed
armor class would leave all those decisions intact.

The [fixed-foe test](../../../../test/small/foes-hit-as-the-srd.test.ts) compares hit chances
against a reference formula across armor and Dexterity values. That is real evidence for a
specific path. It cannot establish that a player’s ray, a natural weapon and an ordinary sword
all follow the same rule.

### 3. Mitigation and survival are separate decisions

[Defenses](../../../../src/rules/defenses.ts) supports typed immunity, fractional and flat
resistance and bypassable reductions. [Pools](../../../../src/rules/pools.ts) then spends
barriers, absorption and temporary HP. [Lethal harm](../../../../test/small/death-save.test.ts)
can produce an immediate recovery to one HP. In the field, [binding wounds](../../../../data/rules/care.kyr)
and [rest](../../../../src/campaign/field-use.ts) decide the fate of fallen members.
A spell can roll exactly the expected damage and leave a different survivor.

### 4. Where the engine puts a creature determines which rules can work

[Positions](../../../../src/rules/positions.ts) uses a shared front and a rear for each side.
[Area tests](../../../../test/area-positions.test.ts) establish meaningful friendly fire and
formation changes. [Persistent symbols](../../../../test/spell-areas.test.ts) can follow
entry into a rank. The same abstraction cannot answer whether a creature crossed a specific
reach boundary, has room to land or is ten feet above a sphere. Thirteen of the 21 space
entries have no general counterpart. They share a dependency on distance, movement or occupancy.

### 5. A condition name can conceal the largest difference

Compare [Prone](../../../../data/sources/orsino/registry.json), which denies actions,
with [Stunned](../../../../data/catalog/conditions.json), which also denies actions.
A prone character in the reference can still act, crawl or spend movement to stand.
Several spells therefore trade away different amounts of an opponent’s turn even if their
labels and durations look right.

### 6. Gate crosses several systems

The [combat test](../../../../test/high-magic.test.ts) exercises a 3.5 calling from both
spellbooks. It checks command eligibility, the displayed cost, the slot and XP actually spent,
and the allies who join the battle. A level 17 caster can call two archons. Level 18 permits
a third. The [field test](../../../../test/high-field-magic.test.ts) follows the travel option.
Those are two distinct playable uses. [The 3.5 spell](https://www.d20srd.org/srd/spells/gate.htm)
also raises questions about a specific creature's identity, its willingness to serve, bargains
and the duration of a passage. The ordinary temporary ally and company travel rules cannot
answer those questions yet. A spell count cannot reveal that distinction.

## Separate check against Revised 3.5

[The existing ledger](../../../../data/sources/srd35/conditions.json) grades 38 conditions
against [the 3.5 summary](https://www.d20srd.org/srd/conditionSummary.htm). Counting the
stored grades gives 2 faithful, 10 adapted, 12 divergent and 14 absent. Its
[manifest check](../../../../test/small/srd-condition-manifest.test.ts) verifies coverage and
bounds on drift. It does not replay all 38 rules. Petrified illustrates the difference between
editions and grading scopes. The ledger credits its immobilization and immunities. The 5.2.1
row also checks the bodily and damage consequences.

| Decision | Relevance to the ongoing 3.5 work |
| --- | --- |
| Natural attack faces | Both references make a natural 20 hit. Test all attack paths against [3.5 combat statistics](https://www.d20srd.org/srd/combat/combatStatistics.htm) before tuning bonuses. |
| Save counters | Neither baseline exhausts saves after three successes. In 3.5 natural ones and twenties have special save outcomes. Keep those separate from the 5.2.1 comparison. |
| Turn order | [3.5 initiative](https://www.d20srd.org/srd/combat/initiative.htm) also normally preserves the initial ordering. The active clock is an additional local choice. |
| Spell attacks | Ignoring armor on a touch is appropriate to [3.5 touch attacks](https://www.d20srd.org/srd/combat/combatStatistics.htm). A migration to the newer spell attack formula would change those odds. |
| Advantage, bonus actions, cantrips | These are edition decisions. More 5.2.1 matches here would not establish progress against [3.5 actions](https://www.d20srd.org/srd/combat/actionsInCombat.htm). |

## Recommended first changes

1. **Use four forced high rolls on the same save in one encounter.** Repeat with another
   kind, an immune target and a fixed-stat creature. Check the roll log, preview and replay.
   Decide explicitly whether the Orsino cap belongs in the installed rules for SRD play.
2. **Run every d20 face through weapon, fixed and touch attacks.** Include unreachable
   thresholds and modified natural ones. Compare predicted chance with the fraction that lands.
   Use the chosen edition’s critical rule independently of the hit decision.
3. **Trace one knockdown through the victim’s next turn.** Check legal actions, melee and
   ranged odds, standing and expiry. Then repeat with stun and paralysis. This exposes the
   shared condition and turn rules before adding more spell records.
4. **Choose the spatial questions worth answering.** Test whether one mover can leave
   reach, enter a persistent effect and end in a legal place during a turn. Preserve the
   compact rank presentation wherever it can express those outcomes.

The first two changes have direct leverage on existing high magic and avoid a prerequisite
rewrite of battlefield movement. [The high-magic inventory](srd-high-magic.md) remains a
separate measure of spell availability and field comparisons.

## Reproducing the checks

The focused run passed 158 tests in 22 files. These tests protect existing behavior.
For example, the Meteor Swarm test counts the bystander’s saves. The following probe
also checks their results. The deliberately extreme Dexterity isolates the counter from
the chance of a low roll. The target and the bystander are different creatures.

| Input | Observed result |
| --- | --- |
| Ability scores 1–30 and trained skill levels 1–20 | No modifier errors. Skill bonus rises from +2 to +6 every four levels. |
| Natural 20 requiring 22 | Ordinary attack misses. Weapon with explicit +0 hits critically. |
| DC 3, four Will saves then Reflex | Totals of 5, 15 and 16 pass. A 10 fails with the limit set. Reflex still passes on 17. |
| 11 fire damage | One 50% resistance leaves 5. Two leave 0. A −50% resistance leaves 16. |
| Temporary grants of 8 and 5, then 3 damage | 5 remain available. Removing the larger grant exposes 2 from the smaller one. |
| One Meteor Swarm, four collateral saves against DC 25 | 124, 126 and 113 pass. **120 fails with the limit set.** |

Run from the repository root with dependencies and catalog installed.

```sh
scripts/machine/heavy.sh bun -e '
import { Checks } from "./src/rules/checks";
import { Fighting } from "./src/rules/fighting";
import { Defenses } from "./src/rules/defenses";
import { ModifierSet } from "./src/rules/modifiers";
import { Pools } from "./src/rules/pools";
import { Effects } from "./src/effects";
import { Expressions } from "./src/rules/expressions";
import { adept, foe, trial } from "./test/support/spell-trial";

const range = n => Array.from({ length: n }, (_, i) => i + 1);
console.log("score errors", range(30).filter(n => Fighting.statMod(n) !== Math.floor((n - 10) / 2)));
console.log("skill proficiency", range(20).map(n => Checks.proficiency(n)).join(""));
const f = { strength: 10, dexterity: 10, armorAc: 0, level: 1, modifiers: {}, weapon: {} };
for (const weapon of [{}, { attackBonus: 0 }]) {
  const a = Fighting.attack({ ...f, weapon }, { ...f, armorAc: 12 }, () => 20);
  console.log("natural 20", a.need, a.success, a.critical);
}
const defender = { ...foe(), wisdom: 14, dexterity: 14 }, { context } = trial(adept([]), [defender]);
context.expressions = new Expressions("core");
for (const kind of ["will", "will", "will", "will", "reflex"]) Effects.save(defender, kind, 3, context);
console.log("saves", context.events.map(e => [e.kind, e.rolled, e.success, !!e.limit]));
const half = { resistances: { fire: 0.5 } };
for (const list of [[half], [half, half], [{ resistances: { fire: -0.5 } }]]) {
  console.log("fire", Defenses.mitigate({ amount: 11, type: "fire", physical: [], bonus: 0 },
    ModifierSet.sum(list)).amount);
}
const layers = [{ tempHp: 8 }, { tempHp: 5 }];
Pools.take(layers, 3);
console.log("after damage", Pools.standing(layers, "temporary"));
layers.shift();
console.log("after larger grant expires", Pools.standing(layers, "temporary"));
const mark = foe("mark"), bystander = { ...foe("other"), dexterity: 220, team: "fighters" };
const scene = trial(adept(["meteor_swarm"]), [mark, bystander]);
scene.cast("meteor_swarm", mark.id);
console.log("collateral", scene.context.events.filter(e => e.type === "save" && e.target === bystander.id)
  .map(e => [e.rolled, e.difficulty, e.success, !!e.limit]));
'
```

```sh
scripts/machine/heavy.sh bun test \
  test/attributes.test.ts \
  test/skill-qualities.test.ts \
  test/small/check-measured.test.ts \
  test/small/armour-class-one.test.ts \
  test/small/death-save.test.ts \
  test/small/pools.test.ts \
  test/small/foes-hit-as-the-srd.test.ts \
  test/small/srd-condition-manifest.test.ts \
  test/reactions.test.ts \
  test/area-positions.test.ts \
  test/daily-uses.test.ts \
  test/srd-defenses.test.ts \
  test/high-magic.test.ts \
  test/spell-areas.test.ts \
  test/spellcasting.test.ts \
  test/features/conflict/bare-hands.pin.test.ts \
  test/features/conflict/going-in-unseen.pin.test.ts \
  test/features/conflict/out-of-reach.pin.test.ts \
  test/advancement.test.ts \
  test/darkness.test.ts \
  test/fighting-objects.test.ts \
  test/fixed-stat-block.test.ts
```

## All 150 entries

The links identify code or data to inspect for each judgment. The row text gives the scope
of the match or a concrete reason to withhold it. Orsino links point to the source registry.
The [catalog builder](../../../../src/cli/orsino-catalog.ts) derives the local files in
`data/catalog/orsino/` from that snapshot. Hand entries may supersede generated ones.

### Rolls and character math

| Concept | Grade | Engine behavior | Evidence |
| --- | :---: | --- | --- |
| Ability Check | D | A d20 adds the relevant modifier and trained skill against a DC. The company selects its best maker, tools add a flat bonus and some skills override the usual threshold. | [checks.ts](../../../../src/rules/checks.ts) |
| Ability Score and Modifier | K | Six scores feed a shared modifier formula. Every score from 1 through 30 gives the expected modifier. Generation and maximum scores are separate questions. | [fighting.ts](../../../../src/rules/fighting.ts) |
| Advantage | N | A reroll of a natural one exists. No general two-die keep-high rule or cancellation with disadvantage was found. | [fighting.ts](../../../../src/rules/fighting.ts) |
| D20 Test | D | Checks, attacks and saves use a d20 but apply different level, automatic result and reroll rules. | [checks.ts](../../../../src/rules/checks.ts), [fighting.ts](../../../../src/rules/fighting.ts), [effects.ts](../../../../src/effects.ts) |
| Difficulty Class | K | A numeric threshold can be authored or computed. Meeting it succeeds on an ordinary check. The named local difficulty presets differ. | [checks.ts](../../../../src/rules/checks.ts) |
| Disadvantage | N | Flat penalties and a second concealment roll do not supply a shared keep-low rule. | [fighting.ts](../../../../src/rules/fighting.ts) |
| Expertise | N | Training adds one proficiency bonus. Tool and ancestry bonuses are separate additions. | [checks.ts](../../../../src/rules/checks.ts) |
| Heroic Inspiration | N | No player-held, expendable reroll of a die was located. | [fighting.ts](../../../../src/rules/fighting.ts) |
| Passive Perception | D | A watch uses ten plus Perception, taking the keenest living observer. Active searching has a separate Wisdom and perk calculation. The advantage adjustment is missing. | [checks.ts](../../../../src/rules/checks.ts), [searching.ts](../../../../src/rules/searching.ts) |
| Proficiency | D | The trained check bonus follows the level progression. Equipment eligibility and attacks use other rules. | [checks.ts](../../../../src/rules/checks.ts), [creation.ts](../../../../src/rules/creation.ts) |
| Round Down | L | Modifiers and fractional damage floor their result. No universal rule across all divisions was established. | [fighting.ts](../../../../src/rules/fighting.ts), [defenses.ts](../../../../src/rules/defenses.ts) |
| Saving Throw | D | A save adds level and a mapped ability modifier. Three successes exhaust a category for that encounter. Immunity is checked first. | [effects.ts](../../../../src/effects.ts), [vocabulary.json](../../../../data/catalog/vocabulary.json) |
| Skill | D | A skill names an ability and training changes its checks. The skill list, tools and group selection follow Kyrie. | [checks.ts](../../../../src/rules/checks.ts), [skills.json](../../../../data/catalog/skills.json) |

### Turns and actions

| Concept | Grade | Engine behavior | Evidence |
| --- | :---: | --- | --- |
| Action | D | The engine offers legal commands, resolves them and advances turns. Its turn economy includes cooldowns and optional active time. | [battle.ts](../../../../src/battle.ts), [fight-options.ts](../../../../src/fight-options.ts) |
| Attack | D | A command can resolve weapon attacks and riders. Full routines and additional attacks follow local rules. | [ability-use.ts](../../../../src/ability-use.ts), [fighting.ts](../../../../src/rules/fighting.ts) |
| Dash | N | No command adds movement equal to speed for the turn. | [ready-clock.ts](../../../../src/ready-clock.ts), [positions.ts](../../../../src/rules/positions.ts) |
| Disengage | N | Flee can end participation. There is no turn-long protection from movement-triggered attacks. | [flight.ts](../../../../src/rules/flight.ts), [reactions.ts](../../../../src/reactions.ts) |
| Dodge | L | A named technique grants three turns of armor and evasion. The attack and Dexterity save benefits differ. | [Orsino abilities](../../../../data/sources/orsino/registry.json), [Orsino conditions](../../../../data/sources/orsino/registry.json) |
| Help | N | Selecting the best check maker does not spend another actor’s action to assist a check or attack. | [fight-options.ts](../../../../src/fight-options.ts), [checks.ts](../../../../src/rules/checks.ts) |
| Hide | L | A timed hidden status and a separate stealth check exist. The action lacks the shared cover, detection and reveal procedure. | [Orsino abilities](../../../../data/sources/orsino/registry.json), [Orsino conditions](../../../../data/sources/orsino/registry.json) |
| Influence | D | Checks, dialogue and parley can change decisions. Willingness and attitude are resolved by individual rules. | [parley.ts](../../../../src/parley.ts), [people.kyr](../../../../data/rules/people.kyr) |
| Magic | D | Casting and item effects resolve in battle and in the field. Casting times and action costs vary from the reference. | [ability-use.ts](../../../../src/ability-use.ts), [field-use.ts](../../../../src/campaign/field-use.ts) |
| Ready | N | Readiness meters and automatic triggers provide no player declaration of a trigger and held response. | [reactions.ts](../../../../src/reactions.ts), [ready-clock.ts](../../../../src/ready-clock.ts) |
| Search | D | The best searcher can discover hidden things. Search uses a local score and threshold. | [discovery.kyr](../../../../data/rules/discovery.kyr), [searching.ts](../../../../src/rules/searching.ts) |
| Study | L | Knowledge checks can be authored. No common Study action routes a subject to the appropriate skill. | [discovery.kyr](../../../../data/rules/discovery.kyr), [checks.ts](../../../../src/rules/checks.ts) |
| Utilize | D | Using gear can consume charges or resolve effects. Object interactions have no common free-use allowance. | [items.ts](../../../../src/campaign/items.ts), [ability-use.ts](../../../../src/ability-use.ts) |
| Bonus Action | N | Extra turns and follow-up effects do not provide an independently spent bonus action. | [battle.ts](../../../../src/battle.ts), [fight-options.ts](../../../../src/fight-options.ts) |
| Initiative | D | Ordinary combat orders living fighters by d20, Dexterity and modifiers each round. The reference normally keeps the initial order. | [battle.ts](../../../../src/battle.ts) |
| Opportunity Attacks | N | Leaving reach is not a general reaction trigger. | [reactions.ts](../../../../src/reactions.ts), [positions.ts](../../../../src/rules/positions.ts) |
| Reaction | D | Status hooks can answer attacks and spellcasting. They fire automatically without a common once-per-turn-cycle budget. | [reactions.ts](../../../../src/reactions.ts) |
| Simultaneous Effects | D | Ordered effects and initiative resolve ties deterministically. The active player has no general choice of simultaneous order. | [battle.ts](../../../../src/battle.ts), [ability-use.ts](../../../../src/ability-use.ts) |
| Surprise | N | No general surprise penalty to initiative. A story ambush alone does not establish that rule. | [battle.ts](../../../../src/battle.ts) |

### Attacks, gear and defense

| Concept | Grade | Engine behavior | Evidence |
| --- | :---: | --- | --- |
| Armor Class | D | Lower armor class is better. Armor, hide, Dexterity and effects feed a descending attack threshold. | [fighting.ts](../../../../src/rules/fighting.ts) |
| Armor Training | D | Class and loadout control equipment eligibility. The penalties for wearing untrained armor are different. | [creation.ts](../../../../src/rules/creation.ts) |
| Attack Roll | D | Ordinary and fixed attacks use separate natural-face rules. A natural 20 can miss on the ordinary path. | [fighting.ts](../../../../src/rules/fighting.ts) |
| Attunement | N | Equipping and using items exist. No shared bond, slot cap and ending procedure for attunement was found. | [items.ts](../../../../src/campaign/items.ts), [creation.ts](../../../../src/rules/creation.ts) |
| Breaking Objects | L | Authored obstacles can be overcome and constructs can be hit. Ordinary objects lack general material armor and durability rules. | [discovery.kyr](../../../../data/rules/discovery.kyr), [fighting-objects.test.ts](../../../../test/fighting-objects.test.ts) |
| Carrying Capacity | D | Inventory mass competes with ten plus twice Strength and carrying gear. These are local weight units. | [burden.ts](../../../../src/rules/burden.ts) |
| Cover | D | A specific attacker can face a four-point penalty from cover. The three cover grades and Dexterity saves are missing. | [fighting.ts](../../../../src/rules/fighting.ts) |
| Critical Hit | D | Critical range and bonus damage are local. The ordinary weapon bonus scales a rolled amount by level. A modified die can affect the critical. | [fighting.ts](../../../../src/rules/fighting.ts) |
| Damage Threshold | N | Flat damage reduction subtracts from each blow. It does not admit a qualifying blow at full damage. | [defenses.ts](../../../../src/rules/defenses.ts) |
| Improvised Weapons | N | Weapon profiles and fists exist. No rule assigns attacks to arbitrary held objects. | [creation.ts](../../../../src/rules/creation.ts), [fighting.ts](../../../../src/rules/fighting.ts) |
| Reach | N | Reach caches lists of candidates by relationship. There is no common melee distance from an occupied space. | [reach.ts](../../../../src/rules/reach.ts), [positions.ts](../../../../src/rules/positions.ts) |
| Unarmed Strike | D | Bare hands deal weapon-style dice and Strength damage. The shared damage, grapple and shove choice is missing. | [bare-hands.pin.test.ts](../../../../test/features/conflict/bare-hands.pin.test.ts), [fighting.ts](../../../../src/rules/fighting.ts) |
| Weapon | D | Equipment has damage, type and attack properties. Weapon properties, mastery and training follow a different catalog. | [creation.ts](../../../../src/rules/creation.ts), [fighting.ts](../../../../src/rules/fighting.ts) |
| Weapon Attack | D | Melee and missile weapons use different abilities, with local hit and damage formulas. | [fighting.ts](../../../../src/rules/fighting.ts), [ability-use.ts](../../../../src/ability-use.ts) |

### Harm, survival and recovery

| Concept | Grade | Engine behavior | Evidence |
| --- | :---: | --- | --- |
| Bloodied | L | Half hit points or less can affect parley. No general Bloodied state for actions and traits was found. | [parley.ts](../../../../src/parley.ts) |
| Damage | K | Resolved damage reduces current HP, stops at zero and records the amount applied. Defenses and dying are graded separately. | [effects.ts](../../../../src/effects.ts) |
| Damage Types | K | All thirteen reference damage types are expressible and feed typed defenses. Kyrie supports additional types. | [vocabulary.json](../../../../data/catalog/vocabulary.json), [defenses.ts](../../../../src/rules/defenses.ts) |
| Dead | D | Foes usually die at zero. Party members have a fall and recovery path, with separate slain and revival rules. | [effects.ts](../../../../src/effects.ts), [care.kyr](../../../../data/rules/care.kyr) |
| Death Saving Throw | D | A qualifying lethal blow can trigger an immediate save against 25. There is no three-success and three-failure sequence. | [effects.ts](../../../../src/effects.ts), [field-use.ts](../../../../src/campaign/field-use.ts) |
| Healing | K | Ordinary healing restores current HP up to the maximum and reports the actual increase. Revival is separate. | [effects.ts](../../../../src/effects.ts) |
| Hit Point Dice | D | Hit Dice determine growth and creature statistics. Characters lack the general spendable recovery pool. | [advancement.ts](../../../../src/rules/advancement.ts), [fixed-stat-block.ts](../../../../src/rules/fixed-stat-block.ts) |
| Hit Points | K | Current and maximum HP are distinct and persist across encounters. Damage and healing change the current value. | [effects.ts](../../../../src/effects.ts), [creature.ts](../../../../src/creature.ts) |
| Immunity | D | Typed immunity zeroes ordinary matching harm. Condition immunity depends on the effect and save kind, with bypasses. | [defenses.ts](../../../../src/rules/defenses.ts), [effects.ts](../../../../src/effects.ts) |
| Knocking Out a Creature | N | Some effects leave one HP. There is no general melee choice to knock a target out instead of killing it. | [effects.ts](../../../../src/effects.ts) |
| Long Rest | D | A field rest takes six hours and a ration. Recovery varies with shelter and the condition of the fallen. | [care.kyr](../../../../data/rules/care.kyr), [field-use.ts](../../../../src/campaign/field-use.ts), [daily-uses.ts](../../../../src/rules/daily-uses.ts) |
| Per Day | D | Use counters persist and can recharge on the first qualifying night of a day. Recovery depends on its source. | [daily-uses.ts](../../../../src/rules/daily-uses.ts) |
| Resistance | D | Flat and fractional reductions coexist. Two half resistances can add to full protection. | [defenses.ts](../../../../src/rules/defenses.ts), [modifiers.ts](../../../../src/rules/modifiers.ts) |
| Short Rest | N | No distinct hour-long rest with a Hit Dice spending choice. Per-rest recharges use the existing rest system. | [care.kyr](../../../../data/rules/care.kyr), [daily-uses.ts](../../../../src/rules/daily-uses.ts) |
| Stable | D | Binding wounds uses a Medicine check against ten and prevents later death at rest. Waking follows the local rest clock. | [care.kyr](../../../../data/rules/care.kyr), [field-use.ts](../../../../src/campaign/field-use.ts) |
| Temporary Hit Points | D | Only the largest pool protects at once, but smaller grants remain underneath. The recipient cannot choose which grant to keep. | [pools.ts](../../../../src/rules/pools.ts) |
| Vulnerability | D | Negative resistance scales damage by its magnitude. A 50 percent weakness increases damage by half instead of doubling it. | [defenses.ts](../../../../src/rules/defenses.ts) |

### Space, movement and areas

| Concept | Grade | Engine behavior | Evidence |
| --- | :---: | --- | --- |
| Area of Effect | D | The same rank model determines who is caught by multiple spells, including friendly fire. Origins, dimensions and obstructions differ. | [positions.ts](../../../../src/rules/positions.ts) |
| Cone | D | Reaches ranks between source and aim. There is no expanding width. | [positions.ts](../../../../src/rules/positions.ts) |
| Cube | N | No cubic volume or originating face. | [positions.ts](../../../../src/rules/positions.ts) |
| Cylinder | N | No circular base and height. | [positions.ts](../../../../src/rules/positions.ts) |
| Emanation | N | Stationary areas remember a rank. No shared moving area centered on its bearer. | [spell-areas.ts](../../../../src/spell-areas.ts) |
| Line | D | Strikes the aimed creature and a representative in other crossed ranks. Width and measured length are absent. | [positions.ts](../../../../src/rules/positions.ts) |
| Sphere | L | Burst is a one-rank substitute. No radius or vertical reach is computed. | [positions.ts](../../../../src/rules/positions.ts) |
| Burrow Speed | N | No tunneling distance or material restrictions. | [positions.ts](../../../../src/rules/positions.ts), [ready-clock.ts](../../../../src/ready-clock.ts) |
| Climbing | L | A trained capability or gear can clear a passage. No climbing movement cost. | [skills.json](../../../../data/catalog/skills.json), [passages.kyr](../../../../data/rules/passages.kyr) |
| Crawling | N | Prone prevents action. There is no crawl cost. | [positions.ts](../../../../src/rules/positions.ts), [Orsino conditions](../../../../data/sources/orsino/registry.json) |
| Difficult Terrain | N | Travel time and hazards exist. No common per-distance movement surcharge. | [journey.ts](../../../../src/campaign/journey.ts), [positions.ts](../../../../src/rules/positions.ts) |
| Flying | L | Fly gives a timed flight status with armor and evasion benefits. No altitude, flight speed or landing rule. | [abilities.json](../../../../data/catalog/abilities.json), [Orsino conditions](../../../../data/sources/orsino/registry.json) |
| Hover | N | No airborne support or falling exception. | [positions.ts](../../../../src/rules/positions.ts) |
| Jumping | N | No jump distance integrated with a movement budget. | [positions.ts](../../../../src/rules/positions.ts), [passages.kyr](../../../../data/rules/passages.kyr) |
| High Jump | N | No vertical distance derived from Strength or a running start. | [positions.ts](../../../../src/rules/positions.ts) |
| Long Jump | N | No horizontal leap allowance or landing test. | [positions.ts](../../../../src/rules/positions.ts) |
| Occupied Space | N | Many bodies share each rank. No footprint or occupancy constraint. | [positions.ts](../../../../src/rules/positions.ts) |
| Size | D | Body size influences equipment and traits. The full footprint, carrying and grapple scale is missing. | [catalog-schema.ts](../../../../src/rules/catalog-schema.ts), [creation.ts](../../../../src/rules/creation.ts) |
| Speed | D | Speed can affect turn frequency in active time. It is not a distance that can be spent on movement. | [ready-clock.ts](../../../../src/ready-clock.ts) |
| Swimming | N | No general swim speed or movement cost through water. | [positions.ts](../../../../src/rules/positions.ts), [passages.kyr](../../../../data/rules/passages.kyr) |
| Unoccupied Space | N | No destination vacancy test against a creature footprint. | [positions.ts](../../../../src/rules/positions.ts) |

### Conditions

| Concept | Grade | Engine behavior | Evidence |
| --- | :---: | --- | --- |
| Condition | D | The engine applies, times, removes and persists statuses. Stacking, save categories and interactions use the local catalog. | [effects.ts](../../../../src/effects.ts), [conditions.json](../../../../data/catalog/conditions.json) |
| Blinded | D | Attack and evasion penalties plus specific exclusions. No shared sight-based failure or paired advantage rules. | [Orsino conditions](../../../../data/sources/orsino/registry.json), [targeting.ts](../../../../src/rules/targeting.ts) |
| Charmed | D | Changing allegiance alters legal targets. Charm does not generally switch teams under the reference rules. | [Orsino conditions](../../../../data/sources/orsino/registry.json), [targeting.ts](../../../../src/rules/targeting.ts) |
| Deafened | D | Sonic resistance and combat penalties, with spell-specific exclusions. No general automatic failure of hearing checks. | [Orsino conditions](../../../../data/sources/orsino/registry.json), [targeting.ts](../../../../src/rules/targeting.ts) |
| Exhaustion | D | A fixed Strength and Dexterity reduction replaces cumulative levels, test penalties, speed loss and lethal progression. | [conditions.json](../../../../data/catalog/conditions.json) |
| Frightened | D | Fear penalizes rolls and initiative. It lacks the source-relative movement and line-of-sight rule. | [Orsino conditions](../../../../data/sources/orsino/registry.json) |
| Grappling | L | A magical hand makes a contested roll. There is no standard unarmed initiation and escape procedure. | [strike-magic.ts](../../../../src/rules/strike-magic.ts) |
| Grappled | L | A magical hand can hold a foe. No common linkage to a grappler, movement or reach-based release. | [strike-magic.ts](../../../../src/rules/strike-magic.ts), [conditions.json](../../../../data/catalog/conditions.json) |
| Incapacitated | L | Many conditions skip actions. Speech, concentration, reactions and initiative are not governed by one incapacitation state. | [modifiers.ts](../../../../src/rules/modifiers.ts), [battle.ts](../../../../src/battle.ts) |
| Invisible | D | Unseen enemies cannot normally be picked out. The complete targeting, initiative and roll consequences differ. | [targeting.ts](../../../../src/rules/targeting.ts), [Orsino conditions](../../../../data/sources/orsino/registry.json) |
| Paralyzed | D | Denies actions and reduces attributes. Missing automatic failures and nearby critical hits. | [Orsino conditions](../../../../data/sources/orsino/registry.json) |
| Petrified | D | Denies actions and grants selected immunities. No full transformation with weight and general damage resistance. | [Orsino conditions](../../../../data/sources/orsino/registry.json) |
| Poisoned | D | Deals periodic poison damage. The reference condition impairs checks and attacks. | [conditions.json](../../../../data/catalog/conditions.json) |
| Prone | D | Denies actions and reduces Dexterity. No standing cost or distinction between near and distant attackers. | [Orsino conditions](../../../../data/sources/orsino/registry.json) |
| Restrained | L | Entangled penalizes statistics. No common restrained state with the full movement and roll consequences. | [Orsino conditions](../../../../data/sources/orsino/registry.json) |
| Stunned | D | Stops actions and penalizes rolls. No automatic failure of Strength and Dexterity saves or advantage for attackers. | [conditions.json](../../../../data/catalog/conditions.json) |
| Unconscious | L | Sleep and fallen states cover separate cases. Neither implements the complete unified combat condition. | [conditions.json](../../../../data/catalog/conditions.json), [care.kyr](../../../../data/rules/care.kyr) |

### Senses and hazards

| Concept | Grade | Engine behavior | Evidence |
| --- | :---: | --- | --- |
| Blindsight | N | Sound-sighted changes susceptibility to sound. No radius-based sight independent of vision was found. | [traits.json](../../../../data/catalog/traits.json), [targeting.ts](../../../../src/rules/targeting.ts) |
| Bright Light | L | A light source can remove darkness restrictions. No general bright radius. | [core.kyr](../../../../data/rules/core.kyr), [flames.ts](../../../../src/rules/flames.ts) |
| Darkness | D | Unlit places restrict actions. Magical darkness and fighting without light apply separate modifiers. | [core.kyr](../../../../data/rules/core.kyr), [conditions.json](../../../../data/catalog/conditions.json) |
| Darkvision | N | No general per-creature range that changes darkness to dim light and dim light to bright. | [core.kyr](../../../../data/rules/core.kyr), [targeting.ts](../../../../src/rules/targeting.ts) |
| Dim Light | N | No intermediate illumination band linked to sight checks. | [core.kyr](../../../../data/rules/core.kyr) |
| Heavily Obscured | L | Darkness and fog can bar actions or impair targeting without a common rule for seeing into an area. | [core.kyr](../../../../data/rules/core.kyr), [spell-areas.ts](../../../../src/spell-areas.ts) |
| Lightly Obscured | L | Concealment can cause attacks to miss. There is no general sight-check disadvantage for light obscurity. | [fighting.ts](../../../../src/rules/fighting.ts) |
| Tremorsense | N | No location detection based on shared surface and range. | [targeting.ts](../../../../src/rules/targeting.ts) |
| Truesight | L | True Sight sees invisible targets and bypasses mirror images. No general recognition of transformations and illusions at range. | [conditions.json](../../../../data/catalog/conditions.json), [images.ts](../../../../src/rules/images.ts) |
| Hazard | D | Authored triggers identify victims and apply harm or conditions. Environmental procedures differ by hazard. | [passages.kyr](../../../../data/rules/passages.kyr) |
| Burning | L | Periodic fire damage exists. The condition uses its own damage die and lacks the standard extinguishing options. | [Orsino conditions](../../../../data/sources/orsino/registry.json) |
| Dehydration | N | Meal tracking exists. No shared water requirement and dehydration schedule was found. | [needs.kyr](../../../../data/rules/needs.kyr) |
| Falling | N | A drop can be scripted as a hazard. No distance-to-dice, cap and prone procedure was found. | [passages.kyr](../../../../data/rules/passages.kyr) |
| Malnutrition | D | Shared rations, meal timing and hunger replace individual food requirements and exhaustion progression. | [needs.kyr](../../../../data/rules/needs.kyr) |
| Suffocation | N | No breath clock based on Constitution and escalating exhaustion. | [needs.kyr](../../../../data/rules/needs.kyr) |

### Spells and supernatural effects

| Concept | Grade | Engine behavior | Evidence |
| --- | :---: | --- | --- |
| Cantrip | K | A learned level-zero spell requires no spell slot. Other action restrictions still apply. | [spellcasting.ts](../../../../src/rules/spellcasting.ts) |
| Concentration | L | Sustained castings, timed effects and extension exclusions exist. No common one-spell limit with damage checks and interruption. | [ability-use.ts](../../../../src/ability-use.ts), [spell-durations.json](../../../../data/catalog/spell-durations.json) |
| Curses | L | Specific curse and removal effects exist. No common rule for curses across spells, items and afflictions. | [abilities.json](../../../../data/catalog/abilities.json), [dispel.ts](../../../../src/rules/dispel.ts) |
| Illusions | D | A probe using a sense the figment cannot fool exposes it. Mirror images have a separate combat procedure. No general Investigation roll against spell DC. | [figments.kyr](../../../../data/rules/figments.kyr), [images.ts](../../../../src/rules/images.ts) |
| Magical Effect | D | Spell metadata supports dispelling, turning and wards. There is no single uniform classification of every supernatural source. | [dispel.ts](../../../../src/rules/dispel.ts), [spell-wards.ts](../../../../src/spell-wards.ts) |
| Possession | N | Domination and changed allegiance do not implement a possessor entering, leaving and relinquishing a host. | [targeting.ts](../../../../src/rules/targeting.ts) |
| Ritual | N | No ritual mode trades extra casting time for retaining the slot. | [spellcasting.ts](../../../../src/rules/spellcasting.ts), [field-use.ts](../../../../src/campaign/field-use.ts) |
| Shape-Shifting | L | Polymorph and Shapechange apply specific forms and bonuses. No general replacement and restoration of a stat block. | [abilities.json](../../../../data/catalog/abilities.json), [conditions.json](../../../../data/catalog/conditions.json) |
| Spell | D | Level, school, availability, slots, saves and effects resolve. Preparation, timing, range and components differ. | [spellcasting.ts](../../../../src/rules/spellcasting.ts), [ability-use.ts](../../../../src/ability-use.ts) |
| Spell Attack | D | Melee and ranged touch attacks use adjusted defenses and physical attack statistics. The standard spell attack bonus is absent. | [fighting.ts](../../../../src/rules/fighting.ts), [touch.ts](../../../../src/rules/touch.ts) |
| Spellcasting Focus | N | No common substitution for eligible material components was found. | [spellcasting.ts](../../../../src/rules/spellcasting.ts) |
| Target | D | Team, status, creature type, group budgets and rank govern legality. No general measured range or unobstructed path. | [targeting.ts](../../../../src/rules/targeting.ts), [spell-targets.ts](../../../../src/rules/spell-targets.ts) |
| Telepathy | L | A discipline and individual mind-reading powers exist. No common two-way communication channel with range and language rules. | [traits.json](../../../../data/catalog/traits.json), [minds.kyr](../../../../data/rules/minds.kyr) |
| Teleportation | D | Spell-specific travel moves a company to eligible destinations. Tactical placement, vacancy and general teleport rules are missing. | [canon.kyr](../../../../data/rules/canon.kyr), [field-use.ts](../../../../src/campaign/field-use.ts) |

### World, actors and social rules

| Concept | Grade | Engine behavior | Evidence |
| --- | :---: | --- | --- |
| Adventure | K | A playable scenario can supply places, characters, challenges and outcomes within a campaign. | [module-assembly.ts](../../../../src/campaign/module-assembly.ts), [campaign.ts](../../../../src/campaign/campaign.ts) |
| Alignment | K | The nine alignments are expressible and rules can test both full alignment and individual axes. | [catalog-schema.ts](../../../../src/rules/catalog-schema.ts), [targeting.ts](../../../../src/rules/targeting.ts) |
| Ally | K | Team and allegiance determine friendly candidates, with separate self and dead-ally cases. This is the ordinary combat relationship. | [targeting.ts](../../../../src/rules/targeting.ts) |
| Attitude | D | Standing, gratitude, hostility and temperament affect interactions. They do not resolve to one three-way attitude. | [regard-consequences.ts](../../../../src/campaign/regard-consequences.ts), [inhabitants.kyr](../../../../data/rules/inhabitants.kyr) |
| Friendly | L | Helpful behavior arises from relationships and willingness. No common favorable Influence adjustment. | [regard-consequences.ts](../../../../src/campaign/regard-consequences.ts), [people.kyr](../../../../data/rules/people.kyr) |
| Hostile | D | Hostility can end conversation and enable conflict. Its social-roll consequences differ. | [core.kyr](../../../../data/rules/core.kyr), [people.kyr](../../../../data/rules/people.kyr) |
| Indifferent | N | No explicit neutral baseline with a general Influence procedure was found. | [regard-consequences.ts](../../../../src/campaign/regard-consequences.ts), [people.kyr](../../../../data/rules/people.kyr) |
| Campaign | K | A durable world links adventures, party members and their consequences. | [campaign.ts](../../../../src/campaign/campaign.ts), [creature-store.ts](../../../../src/creature-store.ts) |
| Challenge Rating | D | Challenge values inform awards. Local level scaling and party arithmetic differ from the reference tables. | [advancement.ts](../../../../src/rules/advancement.ts), [challenge.json](../../../../data/catalog/challenge.json) |
| Character Sheet | K | A common projection exposes a character’s statistics and resources. Individual rules on the sheet are graded separately. | [character-sheet.ts](../../../../src/presentation/character-sheet.ts), [creature.ts](../../../../src/creature.ts) |
| Creature | K | Characters and monsters have identities, statistics and mutable state under common rules. | [creature.ts](../../../../src/creature.ts), [creature-store.ts](../../../../src/creature-store.ts) |
| Creature Type | D | Types and traits gate effects. The categories and living checks follow local species and traits. | [catalog-schema.ts](../../../../src/rules/catalog-schema.ts), [targeting.ts](../../../../src/rules/targeting.ts) |
| Encounter | K | An encounter brings participants into a shared situation and commits the result back to the campaign. | [encounters.ts](../../../../src/campaign/encounters.ts), [battle.ts](../../../../src/battle.ts) |
| Enemy | K | Opposition is evaluated from the acting creature’s side, including changed allegiance. | [targeting.ts](../../../../src/rules/targeting.ts) |
| Experience Points | D | Awards accumulate and trigger level growth at rest. Thresholds and timing differ. | [advancement.ts](../../../../src/rules/advancement.ts) |
| Monster | K | Bestiary entries become playable opponents with statistics, attacks and defenses. Individual stat fidelity is separate. | [monsters.json](../../../../data/catalog/monsters.json), [fixed-stat-block.ts](../../../../src/rules/fixed-stat-block.ts) |
| Nonplayer Character | K | The world controls independent characters who can interact, take sides and fight. | [people.kyr](../../../../data/rules/people.kyr), [encounters.ts](../../../../src/campaign/encounters.ts) |
| Object | D | Inventory objects and world things support possession and interaction. There is no uniform target and damage model for both. | [items.ts](../../../../src/campaign/items.ts), [passages.kyr](../../../../data/rules/passages.kyr) |
| Player Character | K | The player directs persistent characters with advancement and equipment, including a party. | [creature.ts](../../../../src/creature.ts), [campaign.ts](../../../../src/campaign/campaign.ts) |
| Stat Block | D | Fixed bodies have explicit Hit Dice, armor, attacks and saves. Many bodies are generated and the full reference schema is absent. | [fixed-stat-block.ts](../../../../src/rules/fixed-stat-block.ts), [catalog-schema.ts](../../../../src/rules/catalog-schema.ts) |
