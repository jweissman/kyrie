# Creature review, 27 December 2026

## Reading the numbers

Start from the installed book. It has 137 base kinds. The book can try those plus 109 explicitly mapped forms. Of these 246, 168 have a direct comparison, reaching 124 distinct source entries. The other 78 have no direct comparison. Five of those have a mapped form under the base page. A passing breed does not confer its grade on the parent.

Start from the source and there are 445 distinct extracted stat blocks. Of them 321 have no mapped form. Templates, alternative routines and every possible combination of local variations are outside these denominators. In particular, a missing dragon age, lich template or familiar animal in the extract tells us little about its presence in the wider SRD.

Run `bun scripts/srd-fidelity.ts` for the [comparison by local form](../../mission-21/rules/srd-fidelity.md). It lists local and source values for differences, the unpaired base kinds, and the special attacks, special qualities and absent scores requiring separate review. Run `bun scripts/srd-creature-manifest.ts` for the [source inventory](../../mission-21/rules/srd-creature-manifest.md), including unpaired records. Both files are generated locally. The source HTML is the revision named in data/sources/srd35/monsters.json. Regenerating the earlier reference from that revision reproduced the previous file byte for byte.

The earlier audit counted 12 of 84 forms passing both structure and resolution. Under the expanded comparison 87 of 168 pass both. The gain consists of 74 new forms and the corrected flesh golem. Just 37 of the 87 also match the special attack list. For example a successful grab can impose a hold, while raking an opponent in that hold needs separate rules. The four focused identity proofs are a narrower measure. The catalogue still contains local powers, missing feats, different movement and senses, and deliberate differences in critical hits and automatic wounds.

Across 168 comparisons, saves differ on 71 forms, numeric ability scores on 69, armour on 68, attack bonuses on 64 and hit points on 63. The special attack column breaks down into 11 exact lists, 40 with no listed special on either side, 54 with local abilities only and 63 differences. Special qualities such as scent can still be missing from an otherwise passing form.

In play the coverage is lower. Of 88 saved a1 groups, 61 have a reference for every member but only three pass both sets of measured fields for every member. The equivalent pass rate in 541 saved den groups is 3 percent. Place new forms cautiously and measure again after each change to the populations.

## Reading a discrepancy

- The first comparison creates a fighter at its written Hit Dice, with one level for a growing creature. The book uses the actual opponent at the start of a trial. This matters for rolled attributes, local growth and feats. Standard scores are in Strength, Dexterity, Constitution, Intelligence, Wisdom, Charisma order, skipping source nonabilities. An absent score is still a rules gap even if every printed number agrees.
- The system uses descending AC. For a printed monster use 21 minus its source AC. For the common target at source AC 15 use 5. The fixed attack bonus is independent of the level the encounter assigns. A negative armour adjustment matters when no force armour supersedes it.
- The comparison follows the first full attack. It checks the sequence of ordinary damage and any separately identified energy dice. Weapon material, damage category, critical profile, attack alternatives, touch targeting, reach and the number of attacks actually taken still warrant individual checks. An empty source routine deserves review. Bats and toads have no normal attack in the reference, while six swarms deal automatic damage.
- Numeric reductions distinguish any one bypass tag from all required tags. The [clay golem](https://www.d20srd.org/srd/monsters/golem.htm) needs adamantine and bludgeoning on the same hit. The golems still need magic immunity with spell-specific exceptions. Construct and undead nonabilities remain approximations.
- The [wolf](https://www.d20srd.org/srd/monsters/wolf.htm) trips with a bite. The [owlbear](https://www.d20srd.org/srd/monsters/owlbear.htm) grabs with a claw. The opposed roll only follows a successful hit on a living target. Trip uses the higher defensive physical modifier. The hold uses the engine's grappling defence and Held Fast for one turn. Size limits, stability, mutual restraint, movement, escape and maintenance are open. The grey wolf retains local pack tactics. Rerun a fight to inspect how often those tactics displace its bite.
- The source reader recovers the four horse and three whale columns, enchanted and annotated attacks, unequal paired attacks, fixed damage, compound reductions and lists of immunities and resistances. It repairs the shifted skeleton scores, repeated xorn scores and malformed locathah Intelligence. The [elder earth elemental](https://dnd-wiki.org/wiki/SRD%3AEarth_Elemental) has two slams. The archived HTML lost the count before the plural. Secondary fire damage is separated from physical damage. The audit does not infer the rest of Burn from a fire die.

## Priorities from the retained encounters

The old a1 sample and six countries' dens in data/sources/srd35/encounters.json give a priority order. They predate this work. Counts below are occurrences in the saved a1 rosters and den counts, respectively. Trial-only forms leave those populations alone.

| Kind | a1 | Dens | Next verification |
| --- | ---: | ---: | --- |
| Ghoul | 24 | 49 | Compare barrow paralysis with the base. Add ghoul fever, onset, cures and death consequences before replacing groups. |
| Zombie | 23 | 34 | Compare the mound body's single action and slashing bypass. Check the local falling blow. |
| Rat | 17 | 29 | Compare cellar and midden rats. Their fixed saves differ from the growing saves of the base rat. All of them take half again of poison, which is the game’s own and not the SRD’s. |
| Beetle | 11 | 15 | Try the fire beetle beside a dark approach. Its glands should affect sight and remain useful when removed. |
| Bat | 10 | 14 | Test a harmless bat as a sensory encounter. The dire bat is a different threat. |
| Cave hound | 8 | 12 | Use the riding dog's bite as the reference. A trained war dog's trip depends on training. |
| Revenant | 7 | 45 | Establish a local baseline. The wight and vampire spawn are different creatures. |
| Wolf | 6 | 17 | Compare solitary and pack trials, recording how often a landed bite gets a trip attempt. |
| Great cave spider | 4 | 35 | Poison dose, delayed damage and breakable webbing deserve a shared proof before changing dens. |

## Other families

| Family | Present comparison and next move |
| --- | --- |
| Bears, crocodiles and hunting cats | Black, brown, polar and dire bears have separate routines. Preserve the trigger weapon for grabs. Add pounce on the approach, rake after the hold, and the crocodile's drag into water. |
| Grazers, mounts and sea life | Heavy and light horses use secondary hoof bonuses. Warhorses add a bite. Check training, powerful charge, trample and carrying capacity. Distinguish the orca, baleen whale and cachalot. Breathing, blindsight and swimming remain consequential. |
| Elephants, dinosaurs, render and yrthak | Fixed attack sequences still leave trample, swallow whole, rend, sonic lance and explosion. The plesiosaur comparison uses Elasmosaurus. Its bite and saves need their own variant. |
| Vermin and small reptiles | The long centipede and midden rat provide delayed-effect examples. Vipers need Constitution damage and a second save. A constrictor's hold should lead to constriction. Match the spider's web to its size and allow escape. |
| Elementals | All six sizes for air, earth, fire and water have separate profiles. Earth needs push and ground dependence. Air and water need a moving area that carries victims. Fire needs ignition, retaliation and extinguishing beyond contact fire. |
| Mephits | Ten forms keep their claw damage, energy, protection and vulnerability. Fast healing depends on the surroundings. Give breath, spell powers and summoning their own recharge and target rules. |
| Outsiders and fey | Recovering enhanced weapons exposes the balor, solar, deva and titan gaps. Marilith, lillend, xill, locathah and satyr need combined manufactured and natural attacks. Dryad, pixie and nymph need social, terrain and spell-like powers. The unicorn's extra celestial defences are intentional. |
| Other unusual bodies | The wraith needs incorporeal touch and spawn. Compare the mouther's six fixed-damage bites separately from its spittle. Gray ooze needs acid and constriction. Nightmare needs flaming hooves. Chimera needs distinct bite damage per head. A wyvern's wings and a pseudodragon's sting and fixed bite need separate profiles. |

## The remaining base kinds

These are the 78 base IDs without a direct row. A resemblance is a candidate for a new form, never automatic permission to replace a creature.

- **Already have compared forms** — horse, dromedary, elemental, golem, mephit.
- **Close comparisons to investigate** — ifrit with efreeti, wisp with will-o'-wisp, archon with hound and trumpet archons, angel with planetar, sprite with grig, vampire with vampire spawn. Check innate spells, defenses and movement before matching. Vampire spawn cannot represent a full vampire.
- **Related animals** — cow and salt_ox with bison, crow with raven, falcon with hawk, ferret and stoat with weasel, panther with leopard, dolphin with porpoise, pig with boar. Preserve distinct local diets, habitats and temperaments.
- **No direct species block identified in the extract** — butterfly, deer, dragonfly, eel, fox, goat, pike, hedgehog, hen, hummingbird, mole, moth, otter, rabbit, ram, sheep, squirrel, turtle, grouse, curlew, lark, zebra, kangaroo_rat. Avoid granting a real combat routine merely because a local creature can fight.
- **Setting wildlife and people** — fern_runner, hook_claw, stilt_runner, lantern_neck, sail_wing, ridge_goat, bone_kite, pass_marmot, dawn_piper, plate_back, mud_skimmer, glide_lizard, bone_scuttler, shore_brooder, brass_bailiff, pay_guard, toll_widow, hollow_stalker. Test their own promises, especially warning and escape.
- **Need a lineage, template or independent local decision** — wyrmling, dragon, drake, wyrm, automaton, banshee, behemoth, clockwork_soldier, colossus, discerner, fiend, lich, mind_destroyer, revenant, spirit, wendigo, yuanti. Separate a template applied to a host from the statistics of a single example.

## Trial evidence

Each of the 246 forms produced an opposing roster in the book. For the comparisons below run BookBattle.run with the species page ID and trial numbers 1 through 12. Each row counts party victories and sums the heroes down across all twelve trials. The book chooses the party for each opponent. These small samples help locate fights worth watching. They cannot establish a balanced challenge rating.

| Opponent | Party wins | Heroes down |
| --- | ---: | ---: |
| Owlbear | 12 | 8 |
| Fell owlbear | 10 | 20 |
| Wolf | 12 | 0 |
| Grey wolf | 12 | 0 |
| Dire wolf | 7 | 30 |
| Brown bear | 6 | 31 |
| Flesh golem | 8 | 19 |

The earlier fell owlbear gave the party 11 victories and left 11 heroes down. Inspect its claw sequence first. The new hold can change the next attack before the victim acts. For the grey wolf, a single enemy gives little evidence about the value of a pack.
