# SRD object-family research

21 December 2026. A tactical review after the school/domain and creature alignment passes.

## Finding

The SRD migration is not blocked mainly by missing source data. It is blocked by a short set of shared semantic capabilities that many source families reach:

- aligned identity and typed targeting;
- stable creature identity with reversible form/body projection;
- object and inventory creation with ownership and persistence;
- save-negated and save-partial conditions;
- reactions that redirect or suppress spells;
- contact, revelation and mind knowledge;
- persistent areas, clocks and concentration;
- summoned participants and a controller/lifetime;
- manifestations and disbelief;
- trap/difficulty tiers and trigger moments;
- treasure placement and named item identities.

The repository already contains source manifolds for all of these directions. The work should be ranked by records unlocked and ordinary gameplay use, not by source-record count.

## Object families today

### Spells

The spell manifest currently reports 605 records:

- E0 443
- E1 109
- E2 14
- E3 39

172 E0 records need no capability currently called missing. These are the first adapter pool, but each still needs
effects, fidelity, availability and a proof slice. A clear capability census is not proof of executable fidelity.

### Creatures

The creature manifest currently reports 440 records:

- E0 370
- E1 59
- E2 8
- E3 3

The strong remaining work is not alphabetic breadth. It is auditing the creatures the reference game already meets: source Hit Dice, HP, armour, attacks, damage, saves, defenses and procedures. The existing fixed-stat, defense, variation and placement machinery can carry this work.

Alignment is now the first typed creature identity prototype. Optional alignment can come from a species or a creature override and reach a fighter projection. This enables aligned targeting without adding a hidden character score or replacing standing/deed facts.

### Feats and perks

The feat manifest reports 110 SRD records and 40 local records. The local perk system is the right executor. The critical missing product proof is a real level-up choice that can offer, store, apply and replay a perk.

Cheap families are save, skill, initiative, weapon and spell numeric perks. A later tranche should take prerequisites and benefits that exercise real shared capabilities: combat manoeuvres, metamagic, familiarity, item creation and summons.

### Traps

Traps are a complete category rather than a catalogue gap:

- 59 runnable generated traps;
- 41 blocked trap records;
- mechanisms, signs, triggers, effects and a medium DC already represented;
- depth tiers and item/room placement already exist.

The tactical down payment is now trap DC tiers. Generated traps carry medium DC by default, and deep placement may set easy, medium, hard or deadly DC by depth. The next work is trigger moments beyond crossing a way: opening, touching, proximity and disarming/suppression.

### Treasure and items

Treasure is already a strong integrated family. It has tiers, Deem draws, deep caches, ordinary item identities, shops, item effects, scroll casting levels and persistent inventory. Missing work should be measured at the item-use and provenance boundary, not catalog size.

The next item work is transactional creation, scroll learning, wand charges, magic-item activation and magic-item provenance. Those are shared capabilities rather than a treasure-type migration.

### Wonders and planes

Wonders are already executable in real generated play. Their next leverage is writing and measuring ordinary trigger, persistent state and source/lifetime contracts.

Planes have inner laws and some outer-plane groundwork, but alignment traits, drowning, planar overload and long-duration spell effects remain unresolved. A small alignment contract should prove one plane and one spell together rather than add plane-only fields.

### Conditions

The condition family is a strong shared substrate. Missing work remains concentrated in missing SRD conditions, afflictions, lasting courses, immunity and suppression. The existing status and duration machinery should be used before adding a parallel status system.

## Measured adjustment insights

The first mote/championship pass offers hypotheses, not a balance measurement. Its spell probe uses one-hit-point
targets and counts raw damage and status events; the perk, gear and unique scores are heuristics rather than fights:

- **Repeated status and protection lead the mote probe.** `Divine Champion`, `Foresight`, `Divine Power`, and persistent wards outrank raw direct damage in the sampled scoring. This does not establish their value in a party.
- **Damage families dominate the top direct branch.** Darkness, evocation, necromancy, light and ocean damage are consistently useful. High-tier spells should continue to be graded on save, resistance and target shape before a value number is used for price.
- **The complete sample is cross-category by construction.** It combines the highest separately scored perk, ability, gear and other; it does not check whether that loadout is legal or effective together.
- **Dwarves and lizardfolk need endurance identities.** Their ancestry grants now name tank/steady roles and executable sturdy traits. Half-orcs and ogres should be fighter/tank, not merely strong.
- **Elves, halflings and kobolds need skirmisher identities.** Their mobility, lucky rerolls and trap/control hooks now appear in the ancestry tournament. They should receive skill or maneuver advantages, not broad attribute buffs.
- **Humans need flexibility, not a large dominant stat.** Human versatility is represented as three role affinities plus one executable generalist trait. It should create more build choices, not a single optimal set.
- **Gnolls need pack/fighter differentiation.** Gnolls now carry skirmisher/fighter affinity, but the pack or swarm mechanic should be proved separately before permanent stat changes.

The adjustment pass does not justify a universal ancestry buff. Broadly useful traits are already enough to test one another. Strength or defense belongs in a species only where its SRD block or a focused role test supports it.

## Middle-level progression audit

Of 605 SRD spells, 162 have a mapped local spell; 53 pass the measured resolution fields and 39 of those have a
play-identity proof. These are source mappings, not claims that all 162 are available to each calling. Mages and
clerics get a spell choice for each gained level from their whole tradition; school and domain cells remain uneven.
At spell levels 3/4/5, divination has 0/1/1, illusion 3/1/0, transmutation 2/1/0, and the poison domain 1/0/1.

Three middle-level adaptations now have play tests: Deep Slumber (arcane 3, enchantment), Greater Invisibility
(arcane 4, illusion), and Remove Blindness/Deafness (divine 3, conjuration). Deep Slumber has E3; the other two are
E1 despite their play tests because their measured SRD resolution fields differ. Greater Invisibility uses Kyr's
untargetable invisibility and ends with the fight; it is not the SRD's full unseen-creature rules. The cure omits
harmless saves and resistance. These omissions must not be hidden by their proof identities.

Every gained level grants a generic perk choice, not a bespoke perk for every calling and ancestry. The ten playable
classes have uneven fixed feature milestones: bard has only level 9, while mage and cleric rely on spell choices
instead of fixed features. The six playable ancestry records have no level-by-level feature lists. A sampled
level-seven bard has spell slots and fixed spells but no spell-access specialization, so advancement offers no new
spell; giving it a whole arcane or divine list would not be an honest substitute for its own list. These are gaps,
not evidence that each class or ancestry has a unique meaningful choice at every level.

## First-level school and domain pass

`bun scripts/srd-first-level.ts` inventories each SRD first-level spell, its source schools and domains, missing
capabilities, and every executable mapped local level-one variant. Its school denominator includes first level on any
source class or domain, not only the wizard list. A mapped variant is not necessarily on every source class's list,
fully faithful, or available through the corresponding local specialization.

There are 27 mapped level-one identities among 92 distinct source entries: abjuration 7/18, conjuration 2/11,
divination 2/14, enchantment 6/11, evocation 4/7, illusion 1/6, necromancy 4/7, and transmutation 1/18. Of 22
source domains, eight have an exact local domain ID and three of those have the matching first-level divine spell:
Chaos, Death and Law. A source-domain name with no exact local counterpart is not counted as a match.

This pass adds Color Spray, Doom, Entropic Shield, True Strike, Protection from Chaos/Good/Law for divine casters, and arcane
variants of the four alignment protections. Doom excludes undead and constructs and gives its represented shaken
penalties; skill and ability check penalties are omitted. Entropic Shield protects against ranged attacks and touches,
not melee, and has no local Luck domain. True Strike guides one attack, hit or miss, and is a divination-school
option. The alignment wards apply their AC and save bonuses against all foes, not only those of the named alignment;
summoned-creature barriers and typed nonstacking are omitted. All are adaptations, not claims of complete fidelity.

Color Spray uses per-creature Hit Dice tiers, one save and staged durations, not Sleep's shared Hit Dice pool.
It excludes creatures with the blinded condition; natural sightlessness, other mind-affecting immunities and the
helplessness of unconscious creatures remain incomplete.
Shield still needs a distinct shield bonus and a visible Magic Missile immunity. The remaining
source list also needs world revelation, object targeting or manipulation, persistent areas and other mechanics;
the inventory lists the census's proposed blockers, which must be checked against the source before implementation.

## Evocation vertical pass

`bun scripts/srd-school.ts --school=evocation` inventories all 81 source evocations and every mapped local variant,
including its measured fidelity differences. Eleven are E3, 17 E1 and 53 unmapped. An empty `missing` list is a
proposal from the source header, not evidence that the full spell can execute; persistent areas, created objects,
concentration and several world effects still block closing the school.

The pass adds Scorching Ray and Sound Burst. Scorching Ray makes a separate ranged touch roll for each ray, checks
spell resistance once per target and spends True Strike on the first ray, but the caster cannot allocate its rays
individually; it remains E1. Sound Burst harms creatures in its burst and stuns hearing creatures that fail their
Fortitude save. The new per-effect excluded-condition filter also stops Color Spray affecting an already-blinded
creature. Sound Burst has E3 under the measured fields and a play proof, but Kyr's existing deafened condition halves
sonic damage unlike the SRD, and natural deafness is not modeled. Neither grade implies full source fidelity.

Validation: the focused spell, area and resistance suites pass; `check:fast` passes typechecks, lint and ultrafast,
but Haystack retains five failed fights/narration proofs. The small suite has 1,121 passes and two foregone-rat
failures: the earlier human lineage bonuses change the rat's forecast from fair to slight. Removing those bonuses in
memory restores the earlier forecast; the lineage change is not altered by this spell pass. Handbook generation still
reports four unreachable ancestry formations. Browser/contact-sheet inspection is a CI task on this machine.

## Party tournament pilot

`bun scripts/party-tournament.ts --seed=party-pilot --trials=3` compares six three-person parties in actual engine
fights against three goblins and three wolves. Each matchup uses the same three seeds; the report retains builds,
weapons, traits, actions, damage, healing, survivors and the raw trials. These are generated level-one human builds
under the engine's automated tactics, one fresh fight each, not controlled player builds or an adventuring day.
Build choices and random draws can vary with party position. Turns count actions, not rounds. The results below were
measured before the gauntlet was updated to grant actual formations; a current run will not necessarily reproduce them.

All six parties won their three goblin fights. Against wolves, warrior/thief/mage, warrior/cleric/mage, three warriors
and three clerics each won three; three thieves won two; three mages won one. Three warriors retained the most health
(37.3 mean HP versus wolves); three clerics finished quickest (12.7 mean turns versus wolves). The three thieves used
only weapon attacks. None of these tiny samples establishes class balance or justifies a numerical adjustment.

The earlier championship's highest scored entries were `unlettered_cunning` among perks, `black_hole` among abilities,
plate among mundane gear, and `staff_of_power` among other items. `black_hole` with the staff led the pair report;
its synergy bonus is heuristic. The perk formula counts the absolute value of a negative attribute, so its ranking
in particular must not be interpreted as a winning build. The complete result simply joins category leaders.

## Party-versus-party championship

`bun scripts/party-duel.ts --seed=duel-pilot --samples=2` plays seven three-person configurations against one another,
twice per seed with engine sides exchanged, both with and without their actual recognized formations. Each report
keeps the builds, traits, weapons, actions, damage and healing, individual fights, side results, matchup totals,
ranking, paired formation comparisons and majority-win cycles. Builds and combatant identities are keyed by party,
not left/right placement. Each fight starts fresh; the engine's player and opposing sides still have different tactics
and rules. An observed cycle is not a significance test, and damage/healing event totals are not causal attribution.
Add `--summary` to omit the individual fights; without it the full trace remains available.

At level 1 with formations, the two-seed pilot has warrior/cleric/mage at 20–4, warrior/cleric/thief at 18–6,
three clerics and three warriors each at 16–8, warrior/thief/mage and three thieves each at 6–18, and three mages
at 2–22. One provisional cycle has clerics beating warrior/cleric/thief, that mixed party beating warriors, and
warriors beating clerics, each 3–1. Across 84 fights the player side wins 39, so the aggregate side difference is
not enough to settle matchup-level side bias. Two seeds per matchup cannot establish balance or stable RPS.

Use `--isolate=synodist` or `--isolate=warbander` to toggle only that party's named formation while retaining every
other formation on both sides; a shared formation needs `--party=warrior,thief,mage`. With three seeds and mirrored
sides, Synod won 22/36 with or without its +1d4 healing and changed no winners. All 108 sampled Synod clerics knew
healing, but chose no healing actions in 498 actions. War Band's +1 to hit changed two of 36 outcomes, from 21 to
23 wins. Neither reading proves that these bonuses are balanced or unimportant in an expedition.

`--level=5` with one seed reverses the mage result: three mages win 12/12 even with formations disabled, and three
thieves win 0/12. In one mage-versus-mixed matchup, two mages repeatedly use Mind Melt, a level-two area spell
with damage and stun/charm effects. An isolated two-seed level-five Academy test moves 21/24 to 22/24 wins. This
points to testing the spell and tactical decisions as well as formation values, not simply weakening Academy.

The feedback loop is: identify a matchup and its actual actions, test a named bonus in isolation against paired
seeds, investigate the owning rule or controller with a focused play proof, and then compare a proposed adjustment
on fresh seeds, different levels, and monster gauntlets as well as duels. A formation's exploration or economy value
is outside a duel; a combat-only score must not erase it. No formation or class was rebalanced from these pilots.

## Gravity and legendary gear: a first design loop

The championship did not establish a winning gravity mage: its `black_hole` result was a mote score, not a battle.
Black Hole is currently a ninth-level divine Darkness spell, doing 12d6 cold to enemies with a save for half; its prose
promises a pull that the current effect does not perform. Gravity Crush is a sixth-level arcane evocation doing 10d6
force in a burst. Neither establishes that the same mage can cast Black Hole. The two new spells are Kyr's own, not SRD
adaptations: first-level Gravity Press deals 1d4 force to one enemy and can knock it prone, and third-level Gravity Well
does 3d6 force to everyone in a burst, half on a Fortitude save that also prevents falling. Neither changes position.
An ordinary evoker can learn them through advancement; they do not introduce a ninth school. Prone currently prevents
actions for its duration, so control value needs more scrutiny than its damage alone suggests.

Staff of Power is unchanged. The equal-value Staff of the Anchor trades some spell difficulty, Intelligence and damage
for armour and an on-hit knockdown; Staff of Cinders trades difficulty and Intelligence for fire resistance and +4
damage on **every** spell, plus fire on a hit; Staff of Mercy supports Wisdom, healing and death saves. The latter is
proved with a cleric's real heal. Blade of the Last Watch and Hammer of the Fallen Star cost 45,000 and 50,000, above
the staff's 20,000, and favor martial defense/radiance and force/knockdown respectively. All five are magic weapons,
equip through inventory, have working hit hooks, and join the existing legendary loot pool. Their prices and balance
are provisional. This is a higher-value family, not a new mechanical rarity: legendary currently begins above 1,500,
and the large prices can affect discovery experience and the economy. A separate elite drop band requires world pacing
and economy design, not just another label in the catalog.

`bun scripts/build-gauntlet.ts --seed=gravity-design --samples=3` compares two scripted mage policies and three staves
with the same level-five human warrior/cleric/evoker, fixed attributes, generated starting gear and real advancement.
The mage knows both gravity spells and ordinary spells; each policy prefers its own, excludes the other's signature
spells, and falls back to other legal magic, including cantrips. The script avoids bursts that would catch allies;
everyone else uses engine tactics. Each trial starts fresh, but the pack, backline and fire-elemental tracks persist
the real creature store, HP, spell slots, inventory and lasting conditions across fights without rest. A red dragon
is a single encounter, not a gauntlet. Staves are granted for comparison, not earned. Combat actions and seeds change
later draws, so paired seeds are not identical dice throughout.

After fixing the shared tactical estimate stream, all six staff/policy combinations cleared all three seeds of the
pack, backline and fire-resistant tracks. With Staff of Power, gravity versus fire produced 125 versus 152 total mage
damage against the backline and 111 versus 115 against fire elementals; all nine gravity party members survived the
elementals, versus eight of nine for fire. Gravity Well and Fireball were each used three times against the backline,
but neither was used against the pack because the front line shared the burst. Staff of Cinders increased aggregate
mage damage in every tested pairing; its general spell bonus also strengthened Frostbite and Gravity Press. On the
dragon, all three gravity/staff combinations and two fire/staff combinations lost 0/3; fire with Cinders won 1/3.
The samples are tiny and one scripted party cannot establish a dominant build or balanced gear.

`bun scripts/build-gauntlet.ts --martial --seed=gravity-design --samples=3` holds the gravity mage and Staff of Power
fixed and changes only the warrior's weapon, granted at the start. Against the elementals, starting weapons, Sword of
Ages, Blade of the Last Watch and Hammer of the Fallen Star dealt 61, 83, 161 and 174 total warrior damage respectively;
all cleared 3/3 with nine survivors. Against the dragon they dealt 20, 31, 123 and 112, but none won. Damage is capped
by encounter length and affected by the rest of the party; these are not isolated weapon damage estimates. There was
no controlled healer build in this pilot. Next comparisons should use larger fresh seed sets, real progression and
acquisition, varied levels, enemy saves and resistances, and pressure that makes healing, armor and control matter.

The pilot also caught a real cross-trial defect: tactical estimates handled `1d4` but actually rolled expressions such
as `roll(cappedLevel(5), 4)` from a process-wide stream. An intervening trial could change a seeded enemy's intent.
The estimator now supplies deterministic maximum and mean implementations of `roll`; a replay test checks the same
gauntlet before and after an unrelated fight. This changes engine tactics, not merely the report.

Validation: 55 focused spell, item, combat, creation and random-stream tests pass. `check:fast` passes both typechecks,
lint and ultrafast, but still reports the five previously recorded Haystack fights/narration proofs. The small suite
has 1,121 passes and the same two foregone-rat failures tied to the earlier human lineage bonuses. Handbook generation
reports four existing unreachable ancestry-formation problems. Gravity Press is offered in creation, whose required
contact-sheet review at both sizes remains for CI; browser runs are not performed on this machine.

## Branch readiness after rebasing

Rebased onto origin/main at 0841cfe0d. Grammar recipes were regenerated from the merged sources and their four
consistency tests passed. Frozen dependencies were reinstalled; the Deem seeded-draw regression then passed.
The earlier small-suite summaries displayed only the final shard and did not establish a passing runner: the full
rebased log exposed failures in the other shards. Publication is withheld, rather than treating that summary as green.

Verified repairs keep the intended lineage bonuses: the fair rat fixture uses ninth level, the armor test separates
attack and evasion dice, sky gifts are measured against an unsigned character, and the Kyr people and handbook links
name the new lineage traits. The mage test completes creation and chooses its three spells explicitly; the Sleep
fixture supplies the new legal third-level enchantment pick. Argument spreads remain within the unchanged ratchet.
Engine-owned sheet rows now expose evasion, flat resistance, spell damage and healing, and the visibility census passes.

The focused readiness run has 36 passes and five failures: one unlinked-name check, two handbook-repetition checks,
forecast honesty, and the exact forecast-cost expectation. Against two rats the mage wins 81.46% of 480 mixed-play
trials despite the grave forecast, exceeding the existing 80% ceiling; no threshold was widened. Cached Haystack
proof failures, the four handbook reachability warnings, and CI contact-sheet review remain unresolved. No branch
push has been made from this readiness pass.

## Publication checks

The subsequent pass repairs the five targeted failures. Item uses retain their parsed cast references, so the scroll
of Protection from Evil links to its divine spell despite the equal arcane title. Numeric condition modifiers, item
spell-DC bonuses and single-condition spell effects are handbook facts, with the effects still linked and targets
retained; the duplicated protection paragraphs are concise. Repetition baselines only decrease: conditions 14 to 0,
peoples 23 to 18. Magic remains at 147 and arms at 114. The link and repetition tests pass.

The independent forecast sample now matches the engine's mixed tactics/plain-blow procedure and checks the existing
win-rate thresholds against the existing Wilson confidence bounds, with all-win grave and all-loss slight negative
controls. This is a correction to the sampled verifier, not a change to the game's warning or a wider threshold.
The exact owlbear sample count is 48 with the intentional human lineage bonuses; its sampling ceiling is unchanged.

Full lint passes with Node's heap at 4 GB inside the existing 5 GB heavy-run limit. All three small-suite shards pass:
3,413 tests, no failures. The 22 changed non-small specs permitted locally pass 157 tests; bestiary and marvels remain
for CI. Handbook generation completes with the four previously identified formation-reachability warnings. The five
cached Haystack fights/narration proof failures are not erased; fresh full CI and 1280/390 contact sheets are requested
on the published branch before any landing. These local results do not claim a green full lane or visual acceptance.

## Missing ability families to research next

The 605-record manifest and the simulator point to shared blockers rather than isolated spell gaps:

- **persistent areas and concentration**: blade barriers, clouds, wards and Gate;
- **reaction and reflection**: spell turning, perfect turning and enter-near triggers;
- **reversible form overlays**: Polymorph and Shapechange;
- **creation and ownership**: Goodberry, Create Poison and magic-item production;
- **summon composition**: stable army pools and high-level summoned identities;
- **alignment-aware effects**: detection, protection and plane traits;
- **life and team recovery**: heal, revival and anti-drain as real repeated-value components;
- **subschool data**: calling, teleportation and summoning components of conjuration should be declared explicitly.

A missing family is funded before adding a catalog row because each family unlocks many records and one of the four championship arenas.

## Friction found in this pass

1. Catalog breadth can move without the player meeting the behavior.
2. A source field can be visually present but absent from the fighter projection or targeting pipeline.
3. Fidelity reports can recognize a source row while the identity proof still differs.
4. Generated content and hand catalog overrides need source identity as the merge key.
5. One subsystem often blocks several source records: objects, reactions and form overlays have the highest reuse.
6. Trap and treasure families are stronger than the spell manifest alone suggests. They are useful low-cost proving surfaces.
7. The hardest migration work is not import volume; it is world, reaction and projection semantics.

## Strategic critical path

### 1. Normalize identity

One stable creature ID should expose:

- stable kind/species;
- variation;
- alignment;
- equipment and temporary modifiers;
- reversible form policy;
- spells, abilities and ownership;
- source and lifetime.

Polymorph and alignment are both forms of projection. They should use this contract instead of separate ad hoc fields.

### 2. Normalize causal moments

Add a small set of source moments before broad effect callbacks:

- casting/targeting;
- entering/leaving an area;
- reacting to offense or casting;
- a turn, rest or watch ending;
- an item being created, used or destroyed;
- a form changing or ending;
- a trap being seen, crossed, touched or disarmed.

This unlocks reactions, auras, riders, traps and time behavior without an arbitrary world callback.
### Signature spells

A signature pin is not a source-fidelity claim. It proves that a few spectacular cases exercise shared mechanics at the scale the reference game will need:

- Meteor Swarm: hand-catalog fire/bludgeoning effects, distinct random targets and replayed harm;
- Black Hole: a concentrated ninth-level darkness-space effect once gravity/pull, annihilation and high-tier summons have a shared policy;
- Gate: explicitly blocked until concentration, long-lived portals and a composed army of high-level creature identities exist.

The first two can drive family adapters now. Gate should remain unavailable and named in the manifest rather than becoming an inert catalog row.
### 3. Reversible overlays

Prototype one temporary form overlay on a stable creature ID. It must state what replaces and what remains:

- identity;
- equipment;
- abilities;
- statistics;
- HP policy;
- natural weapons;
- portrait;
- expiry and disallowance.

That one contract unlocks polymorph-like spells and possibly image/variation semantics.

### 4. Object creation and ownership

Prototype one created item: a berry, poison dose or scroll. It must have a stable catalog identity, owner/inventory location, persistence and consumption. This unlocks treasure, crafting and item-producing spells.

### 5. Reaction and redirection

Prototype one spell-turning or reflection rule that changes the caster/target relationship. It should survive replay and target/save/resistance rules. This unlocks three spell families and reaction-bearing items or creatures.

### 6. Availability after execution

Every family must answer who can meet it:

- calling or school/domain;
- teacher or book;
- scroll or treasure;
- creature innate/prepared ability;
- trap placement;
- plane or region law.

A catalog addition does not alter a ranked draw until that route deliberately opts in.

## The smallest recommended pilot bundle

### Alignment proof slice

- Balor: chaotic evil;
- Archon: lawful good;
- Solar: neutral good;
- one unaligned character;
- typed `evil`, `good`, `chaotic` and `lawful` target predicates;
- one family test: Protection from Evil and Detect/Smite Evil after the predicate is extended to attack/save modifiers.

### Mote and championship measurement

A small executable simulator now runs the catalog's abilities on 1/1 creatures:

- one-shot and many-shot value ranking;
- pair and three-component synergy over the strongest pool;
- school, domain and effect-component totals;
- explicit absence of subschool data where the catalog does not declare it;
- experimental loot-tier placement, not a claim that the tier is a gold price.

Run: `bun scripts/srd-value-sim.ts --many=10 --seeds=5 --pool=24 --json=/tmp/srd-motes.json`

The first use is to rank and explain existing abilities. The second is to calibrate item and spell price bands before authoring more treasure. The third is to find cross-cutting concerns: a domain with strong healing and protection, a school with repeated control, or a pair whose synergy is repeated or negated by the target's reduced state.

### Trap proof slice

- one trap in each tier;
- alert and disable DC by tier;
- one deep level for each tier;
- one crossed-way trigger;
- one visible/disarm proof;
- replay determinism.

### Reversible form proof slice

- one temporary form;
- stable ID;
- explicit replacement/retention policy;
- one changed natural weapon/stat;
- one expiry;
- one polymorph-like SRD source record after the slice passes.

### Treasure proof slice

- one scroll already rolls in a minor tier;
- casting level is stable;
- read from inventory consumes it;
- family test for one wand and one potion.

## Stop rules

Do not mass-import source records merely because a generator can render them. A record is an adoption only when:

- the source identity is stable;
- the defining effect is executable;
- omitted clauses are explicit;
- one play route exposes it;
- one focused spec proves its behavior;
- generation or encounter impact is measured;
- save/replay and catalog merge remain deterministic.

## Immediate implementation order

1. Run alignment predicates into actual attack/save modifiers and plane spells.
2. Finish the trap trigger/disable tier slice with replay proof.
3. Prototype reversible creature form overlays.
4. Prototype created inventory objects.
5. Prototype one reaction/redirection rule.
6. Migrate the cheapest ready spells and creatures only after each shared contract lands.
