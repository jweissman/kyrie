# Content-wiring audit: what is already here and needs a little wiring

Read-only audit of origin/main 8e66bf780 (3 Dec), in /var/tmp/kyrie/2026-12-03-warm. The only runs were python
over the catalog JSON, `bin/kyrie bestiary report s0` (through heavy.sh, about 30 s) and one Explore subagent
that read 12 stalled adventures statically. Nothing was played, and no census shard was run. Findings I did not
verify are marked **guess**.

Effort: **S** is under half a day, with a spec. **M** is one to two days. **L** is more.

---

## Top 20, ranked by player-visible value × ease

| # | Finding | Where | Missing | Effort | Why easier now |
|---|---|---|---|---|---|
| 1 | **Three playable ancestries' lineage traits do nothing.** Human "Fast Learner" (`adaptable`), Catfolk "Not How I Remember It" (`lucky`), Lizardfolk and Birdfolk "Inquisitive Mind" (`curious`). They are shown at creation and execute nothing. Human is the default ancestry, so every vanilla life carries a trait that lies. | data/catalog/orsino/traits.json `adaptable`, `lucky`, `curious` (`unsupported: xpMultiplier / rerollNaturalOnes`); data/catalog/ancestries.json human/catfolk/lizardfolk/birdfolk | An XP multiplier at the award seam (src/campaign/field-use.ts:30 `FieldUse.award`, plus wherever skill-check XP is granted, **guess: one or two seams**). A natural-1 reroll in the d20 paths (src/rules/fighting.ts:61, saves). | S (xp), S–M (reroll) | The soak runner (scripts/soak/soak.ts) plays a vanilla human of each calling, so a level-curve change is measured for free. |
| 2 | **Orsino "cascade" is still refused although Kyr has had `chain` since ≤29 Nov.** This makes 4 lightning spells unsupported: `static_shock` (divine cantrip, storm), `shock_pulse` (arcane cantrip, evocation), `bolt` (divine 1, storm) and `electric_arc` (arcane 3). Storm clerics and evokers "know every cantrip of their school" (src/rules/spell-selection.ts:10) but lose these. | src/registry/orsino-effects.ts:65 `if (raw.cascade) return 'Cascading damage is not supported.'` vs src/rules/chain.ts (Chain.targets/amount); Kyr's own chain_lightning already uses `chain: {count, ratio}` | Map Orsino `cascade: {count, damageRatio}` (~/work/orsino/src/orsino/Ability.ts:91) to `chain: {count: literal, ratio}`. Then regenerate `bin/kyrie orsino catalog`, `bin/kyrie handbook`. | **S** | The chain effect already exists and is proven by chain_lightning (srd-proving-cases case 15). This is a one-line translator change. |
| 3 | **`bonusSpellSlots` is the only unsupported part of 4 conditions and 1 feat.** It holds back `minor_foretelling` (the diviner's ONLY arcane divination cantrip), `foretelling` (4), `greater_augury` (7), `foresight` (9), `divine_power` (d8), the `chant` technique, and the `mana_focusing` feat "Focused Casting". | data/catalog/orsino/conditions.json `focus`, `major_focus`, `major_insight`, `chanting` (all other modifiers, toHit/saves/bonusSpellDC/allRolls, are supported); orsino/traits.json `mana_focusing` | Either execute a slot bonus while the status holds, or mark the conditions "adapted" with the slot bonus omitted, the way other Orsino omissions are. | **S** (adapt) / M (execute) | Nothing new is needed. It is the cheapest item here for its count. |
| 4 | **A diviner specialist starts with no cantrip at all.** Arcane divination at level 0 has only `minor_foretelling`, which is unsupported. The other 7 schools and every domain have ≥1. | computed from both ability catalogs by `spell.school/domain`, level 0 | Fixed by #3. Alternatively, hand-enter one Kyr divination cantrip. | S | Same as #3. A soak of `--callings mage` with a diviner seed would show it. |
| 5 | **Adventure census: the curious player's idle bound is cumulative and shorter than most adventures' own horizon.** `reach.idle++` never resets (src/autoplay/curious.ts:101), so "nothing new in 72 hours" means 72 waits in all. Of 12 stalled adventures sampled, 8 end only at a fixed local day (day 4–9): weatherdrove, woadsel, goingbank, wrayford, skeel, hessel, quittance, and the Lull (weeks). Their own specs reach those endings. | test/support/adventure-census.ts (`idle = 72`, `steps = 240`); clocks are local from the first morning after arrival (src/campaign/clock-shift.ts:7-21) | Reset idle on anything new. When the province is exhausted, wait out to an adventure's horizon (e.g. local day 10, or until reached), not 72 cumulative waits. | **S** | The ratchet and its 35 rows (OR-7227..7259) exist. **Guess:** about half the 35 come off. That leaves the true defects visible. |
| 6 | **The curious player starts fights it will not fight, and the life ends.** In Sennet (the-grand-tour) it takes `challenge` "Step into the ring of fire…" (data/adventures/the-grand-tour/fire.kyr:183-187). That act retracts peaceable, makes the salamander assail, and ends the life at the Lists (OR-7227). Raingourd's `rg_fight` (data/adventures/raingourd/count.kyr:42-46) is likely the same (**guess**). | `Curious.refusing` (src/autoplay/curious.ts:36) matches ids by prefix (attack/engage/…) but not `challenge` or `rg_fight` | Refuse any act whose On success asserts `assails`. Read it from the operator's effects, not its name. | **S** | Typed scene effects and the fight forecast cache make "this act starts a fight" readable from the operator. The forecast could even let the census fight a winnable one. |
| 7 | **Tallow Edge has no ending in its placed bundle**, so a placed Tallow can never be "reached". This is a true content defect, not an instrument floor. | data/adventures/tallow/placed.json lists 13 sources, none with an Ending; the only Ending is in long-link.kyr:7 (the long campaign) | Write placed endings, or declare Tallow an expedition site the census exempts. | M (endings) / S (exempt) | Scene scripts with companion Kyr and condition guards make a small ending set cheap to author. |
| 8 | **The vanilla census never buys or eats.** Muster's life starved at Day 6 13:46 (data/adventures/muster/gauntlet.kyr:8-10 hunger, road.kyr:38-40 cold), about 18 h before `ending_turned` fires. Woadsel's ridge needs a 1-coin rope (data/adventures/woadsel/site.kyr:30, people.kyr:83). | test/support/adventure-census.ts ("no fight, no purse") | Let the census eat from its pack and buy a provision or a tool the province sells, as the quantity careful policy does. | S–M | The economy group in the world gate and the careful expedition policy (scripts/quantity/expeditions, used by soak) already buy provisions. |
| 9 | **21 Orsino wonders are never drawn because their effect is a lasting raise of a quality ("upgrade"), and 2 because it is a granted passive.** Examples: seeing_stone, life_tree, whispering_tree, soul_mirror, phoenix_heart, starfall_crystal, storm_core. That is 34 of 80 wonders unused. | src/registry/orsino-world.ts:168-169 (`'!A lasting raise of a quality…'`); RegionMarvels.wonders (src/world/region-marvels.ts:42) filters to those with an effect; data/generation/scenes/orsino-world.json | Express a wonder's upgrade as a perk granted at the wonder (Mercy's legendary/legend tiers are declared and unused: doc/architecture/perk-map.md). This needs a world act or effect that grants a perk. **Guess:** the perk grant exists only through advancement. | M | The perks are now Mercy forms with a map. The owner's directions ("wonders as singular instruments", "legends") ask for exactly this. Each wonder also needs its met-line in scenes/wonders.json. |
| 10 | **`untargetable` is not executed**, so `invulnerable` (Globe of Invulnerability a8, Aegis of Faith d8), `mazed` (Maze a8) and `timewalk` do nothing. | orsino/conditions.json `invulnerable`, `mazed`, `timewalk` | A Targeting filter: a fighter with an untargetable status is not a candidate (src/rules/targeting.ts). | S–M | It is a single seam in Targeting. These are high-level spells, so the player value is lower. |
| 11 | **`goodberry`** (the nature domain's second cantrip, so a wildcaller has only thorn_whip) **and `create_poison`** (d2) need an `acquireItem` effect. | orsino/abilities.json; src/registry/orsino-references.ts:12 | An effect that puts an item in the caster's pack, or Kyr hand entries cast outside a fight as a world act, the way plane_shift and knock are. | S–M | Typed scene effects and keeper-row/give obligations already write items to the world. A world-act spell (`world: true`, like empathy) is the established pattern. |
| 12 | **`minor_image` (an arcane illusion cantrip), `image`, `weird`: "Summoning with the phantasmal aspect is not modelled."** | src/registry/orsino-effects.ts:111 | Hand-adapt them as Kyr entries over existing statuses: minor_image → `distracted` on one foe, image → `mirror_images`/`concealed`, weird → `fear` on enemies. | S | Those statuses exist and are proven (mirror_image, feint, terror). |
| 13 | **The Dun Rìerdan Waystone points but does not lead.** It "does not yet reveal the city on the map or lead its bearer there by the wayfinder". | data/catalog/items/wonders.json `dun_rierdan_waystone.unsupported.revealLocation` | Give the bearer an aim to Dun Rì that the gold follows. | S–M | The gold continuity and keeper-row obligations landed. An aim to a seat is now the ordinary path. |
| 14 | **Skill and save gaps in the perk map.** No perk touches woodcraft, trapwork, mending, wayfinding, digging, climbing, reading_the_dead, astronomy, tumbling or performance. No perk touches the saves fortitude, disease, fear, sleep, paralyze, stun or bleed. No legendary/legend perk exists. The owner asked for a feat or perk at every level. | doc/architecture/perk-map.md; data/rules/perks.mercy (46 perks) | Minor boost perks, one line of Mercy each (`Raise <skill> by 1.`). | **S** | The perk map counts the gaps. Mercy's Perk form makes each one a line. |
| 15 | **Three wanted rows are blocked by rows that have since closed:** OR-1106 (weather and terrain verbs, "data, after OR-1103"; OR-1103 closed 26 Nov), OR-2900 (Spectrum making reads a calling's page, "once OR-2411"; OR-2411 closed 29 Nov), OR-7172 (emblems everywhere, "after OR-7171"; OR-7171 closed 2 Dec). | doc/features/II-world/country.feature:163, IV-experience/creation.feature:434, II-world/lore.feature:65 | Re-triage them now. OR-1106 is data-only per its own How. | S (triage); OR-1106 S–M | The weather's Observe is now written from its value (8e66bf780). |
| 16 | **Wand of Wonder: "Kyr cannot use a random effect from an item"**, although abilities already translate Orsino `randomEffect` to Kyr's `random` effect. | data/catalog/items/wonders.json `wand_of_wonder`; src/registry/orsino-effects.ts (`case 'randomEffect'`) | Let an item's use carry a `random` effect (**guess**: a goods-translator restriction, not an engine one). | S–M | `test/small/item-uses-known` now validates item uses, so a widened item effect is checked. |
| 17 | **Bestiary: yuanti is unreachable** (its record names no habitat). **hen, pig and sheep are "tame: kept by people", and nothing places them.** 14 kinds are summoned-only. | `bin/kyrie bestiary report s0` (scratchpad/audit/bestiary.md); data/catalog/monsters.json / animals.json | Give yuanti habitats. Place tame stock with farms, the drove and inns as a Deem table line. | S | Deem templates now run alone, so a farmyard table can be proved without a world. |
| 18 | **The handbook miscounts Orsino traps as "data-only"** (100 entries), yet RegionMarvels draws the 98 with an effect (src/world/region-marvels.ts:47-55; deep-pacing.ts:205). This understates coverage in doc/handbook/README.md (DMG 197 data-only). | src/handbook/orsino-appendix.ts:16 (`catalogued → data-only`) | Classify a trap or wonder that RegionMarvels can draw as executable. | S | Instrument honesty. No player change. |
| 19 | **`mystic_conduit` (a wonder) "learn: plane_shift is not one Kyr has"**, but Kyr's catalog has plane_shift (data/catalog/abilities.json, `Travel to plane.`, GT-02). Similar for wonders teaching dispel_magic, maze, polymorph and time_stop. | src/registry/orsino-world.ts:167 `this.known.abilities` | **Guess:** the known set is built from Orsino-executable abilities and misses Kyr overrides. Include them. | S | The fix is in the translator. |
| 20 | **The arcana's major cards: 16 of 21 gifts and binds are unbuilt** (OR-6238..6256, P3, all waiting on OR-6087). The Star's gift ("at night under an open sky, the gold always knows the way") and the Wheel's reroll (shares the #1 reroll seam and #3 foretelling) are the nearest. | data/catalog/items/arcana.json `charm.arcanum.unbuilt`; doc/features/I-play/belongings.feature:97-301 | Per card. | M each | Gold continuity (the Star). The reroll seam from #1 (the Wheel). |

---

## By area: counts and the rest

### 1. Abilities and spells
- **Kyr catalog** (data/catalog/abilities.json): 85 entries, 0 flagged unsupported. One has an empty effect: `empathy`, which is a world act by design (data/rules/minds.kyr read_feeling).
- **Orsino catalog** (data/catalog/orsino/abilities.json): 340 entries, **36 unsupported**. 13 of them have no executable effect at all.
- **The 36 by cause:**
  - cascade: 5 (#2);
  - bonusSpellSlots: 6 (#3);
  - untargetable: 3 (#10);
  - phantasmal summon: 3 (#12);
  - acquireItem: 2 (#11);
  - polymorph/shapechange (recalculateHp, effective stats): 3, L;
  - spellturn/reflect: 3, M;
  - poison potency (toxicity ×2): 2, M;
  - the remainder are odd ones. `chaos_hammer` and `detonation` fail on a nested "Effect target enemy/enemies"; detonation already has a Kyr override. `disable` (noStatusExpiry). `dispel_magic` and `zephyrwild` fail on an array target. `plane_shift` is overridden by Kyr.
- **Reachability.** Every technique and natural ability is granted by some calling, creature or item (a token search over data/ and src/). Spells reach casters by tradition and school draw (spell-selection.ts), so no executable spell is orphaned.
- **Executable spells by school/domain** (ok/unsupported):
  - arcane: abjuration 9/4, divination 8/5, illusion 9/3, transmutation 10/3;
  - divine: storm 8/3, poison 7/3.
  - These are the weakest specialisations: diviner, illusionist, stormcaller and veneficium.
- **Description vs effect** (a keyword scan over the executable ones): mostly honest.
  - `smoke_screen` promises "evasion and 4 AC to all allies" and applies `hidden` to the party.
  - `vigor_up` promises +2 healing received. **Guess:** the `vigor` status carries it; I did not check.
  - The Kyr entries' notes record each adaptation carefully (e.g. magic_missile, sleep).

### 2. Items
- Every item in arcana, armour, arms, consumables, gear and valuables is named by some non-catalog data file: a treasure table, a shop, a site or an adventure. Two wonders are named nowhere in data/: `scroll_of_comprehend_languages` and `scroll_of_protection_from_evil`. They are probably reachable through the Orsino shop stock by type; **guess**.
- **Wonders: 7 unsupported.**
  - Dun Rìerdan waystone: #13.
  - Rings of spell and perfect turning: reflect, M.
  - Deck of Multiplicity: "a summon aimed at enemy", M.
  - Scroll of Shapechange and Wand of Polymorph: L, they follow polymorph.
  - Wand of Wonder: #16.
- **Arcana:** the 5 black cards are wired (charm, graft, grants ability). The Fool is wired. The 21 major arcana carry gift and bind text, and 16 are marked unbuilt (#20). P3 by the register.

### 3. Conditions
- Kyr's own conditions.json has 62 entries, none unsupported.
- **Orsino has 18 unsupported conditions, by cause:**
  - bonusSpellSlots: 4 (#3);
  - untargetable: 3 (#10);
  - reflectSpellChance: 2;
  - bonusPoisonDamage: 2;
  - mayUseItems: 2 (`feebleminded` would work but for item use, S);
  - noStatusExpiry: 1 (`disabled`, S);
  - readThoughts: 1;
  - onEnemyEnter: 1;
  - polymorph/shapechange stats: 2;
  - timestopped (extra turns): 1.

### 4. Creatures
- 54 monster species and 81 animals. Every ability they list exists and none is unsupported. Every species is referenced outside the catalog.
- Bestiary report on s0:
  - 39 of 135 kinds met;
  - 53 more eligible;
  - **4 unreachable**: yuanti (no habitat), and hen, pig and sheep (tame, placed by nothing);
  - 14 summoned-only;
  - about 25 authored-only.
- Some challenge figures look off. They are **guesses to check, not verified errors**: unicorn 20, wyvern 24 but wyrmling 0.25, tyrant 0.5, yrthak 0.5.
- Whether the fight AI ever uses each listed ability was not measured. The soak's fight logs would answer it.
- Orsino's 89 npcTypes (Acolyte…Wizard) are "data-only" in the MM. **Guess:** the persona core and Deem templates now make them a cheap source of callings and personas for persons met (M).

### 5. Adventures (played census)
- **58 adventures are entered and 23 ended. 35 are named in test/adventures-played-census.json** (OR-7227..7259).
- Stall text: 15 read "nothing new in 72 hours" (mostly at the entry road), 17 "steps" (240 spent), and 3 "the book closed".
- **Sample of 12, read statically** (each path relative to data/adventures/<folder>/):

| adventure | ending gate | class | own spec reaches an ending? |
|---|---|---|---|
| weatherdrove | fallback ending day ≥4 06:00 (endings.kyr:81-82) | time | yes (weatherdrove.test.ts) |
| woadsel | rope (1 coin) + grey_winter day 4 (endings.kyr:7) | purse + time | yes |
| goingbank | dawnCame day ≥4 06:00 (gape.kyr:26-27) | time | yes |
| tallow | **no placed Ending** | content defect | no |
| raingourd | rainWatched at the waterfront (gourd.kyr:165); `rg_fight` provokes a fight (**guess**) | fight started | partial |
| wrayford | verdict on the fourth day (captain.kyr:106) | time/steps | yes (the-third-night-wander) |
| the-lull | third Lullday (weeks) (endings.kyr:12-16) | time (long) | yes (the-lull-placed) |
| quittance | watch ≥1248, about day 9 (endings.kyr:24-27), or a fight | time | none found (**guess**) |
| skeel | packet sails day 4 18:00 (after.kyr:21-23) | time | yes (skeel-placed, waits 120 h) |
| hessel | season over day 5 noon (clock.kyr:24) | time/steps | yes (hessel-wander) |
| sennet | life ends at the Lists by `challenge` (fire.kyr:183) | fight started | yes (the-grand-tour-placed) |
| muster | starved Day 6, 18 h before ending_turned | purse/food | yes (muster-endings) |

- **Pattern:** 8 of 12 are the census's time horizon (#5), 2 are spending (#8), 2 are fights the curious player started (#6), and 1 is a real defect (#7). None was a lock-out between exclusive topics.
- **Rows with no ending spec to check against** (fewest tests): raingourd, wrayford, romance, tallow, thrume, tolleth (the-dorothea), winnard. These are the likeliest true defects among the other 23. Not sampled.

### 6. Perks and traits
- **Kyr traits.json** (51 entries): `rises_again` (nature) and `tongue_draconic` have empty modifiers. Both are presumably read by code: CO-05's death saves, and a tongue. **Guess**, not a defect.
- **Orsino traits: 12 unsupported.**
  - The lineage ones are #1.
  - `inventive` "Tinker" (gnome, sylph, kobold; none playable) needs a consumable multiplier, S.
  - The feat `natural_bond` "Animal Companion" and the party trait `wildfolk` need summonAnimalBonus, S–M. The ranger already has `summon_animal`.
  - The feat `skald` (statuses with hooks), M.
  - `mana_focusing` is #3.
  - The creature natures automatic_fire, counter_arcane, illusory and inanimate are MM entries, M.
- **Mercy perks: 46.**
  - Gaps are as in #14.
  - The creation majors' lenses wait on OR-6096, and the seams on OR-6097 (data/rules/perks.mercy:11, 52, 113). Both are still open.

### 7. Register rows to unblock
- **register-kinds.json `blockedBy`:** 54 rows on 13 blockers, and every blocker is still open. These are AX-04, AX-05, AP-03, OR-741, OR-743, OR-310, OR-442, OR-451, OR-521, OR-2402, AR-13, SP-02 and WM-06. Nothing there can be unblocked today.
  - AX-04 is closer: 8e66bf780 took the census of Kyr written as text from 13 files to 11. It is not closed.
- **Wanted scenarios citing a blocker in their text that has closed** ("after X", "once X", "waits on X"): OR-1106, OR-2900 and OR-7172 (#15).
  - Others cite closed rows but are not really blocked by them: FH-01 is deferred by ruling; WD-01 is "a later mission's"; OR-2285 is a reading. They are not worth reopening.
- The 16 arcana rows wait on OR-6087, which is open. The buglist's "blocked by" column carries the same 13 blockers.

---

## Method notes and limits
- Reachability is a token search: is the id named in data/, src/ or packages/ outside its own catalog? A name used only by a test or a dead path counts as reached. So it is a floor on what is orphaned, not a proof of what is reachable.
- The handbook's coverage.json was used as generated. It may be a little stale against the catalogs (its Orsino revision is pinned).
- The census sample is static reading by a subagent. Gates are cited by file:line, and the rows marked guess were not played. No census shard was run, because they take minutes each and are CI's load.
- Scratch files are in /tmp/claude-1000/-home-jweissman-work-kyrie/b6294316-4e6a-4929-9094-e0248b55146a/scratchpad/audit/: the bestiary report is bestiary.md, and the token index is idx.py, idx.pkl and q.py.
