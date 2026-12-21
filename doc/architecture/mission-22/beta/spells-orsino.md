# Orsino's spells, the SRD, and what still blocks them (24 December)

The owner, 24 December ([asks/2026-12-24-spells.md](asks/2026-12-24-spells.md)): "I feel like we didn't actually bring
over all the high-level spells from Orsino … do a pass on SRD alignment of existing spell corpus, and think carefully
about what's still blocking us."

## What was read

- Orsino's spells: the registry snapshot (data/sources/orsino/registry.json, Orsino at 4cb27ce, the same as
  ../orsino's head): 131 arcane and 154 divine, 285 in all, levels 0 to 9.
- Kyrie's: every ability of the merged catalog (Canon.abilities: the generated data/catalog/orsino/abilities.json under
  the hand-written data/catalog/abilities.json), played where CanonRuntime.playable holds (nothing unsupported, not
  reference only). The encyclopedia prints only those.
- The SRD: data/sources/srd35/spells.json (605 spells), the concordance (data/sources/srd35/concordance.json, 123 of
  Kyrie's spells mapped) and the fidelity census (`bun scripts/srd-fidelity.ts`, SpellFidelity).

Before this pass 265 of the 285 were played, and 8 spells of Kyr's own besides (Light, Knock, Comprehend Languages,
Restoration …). Every Orsino spell is in the catalog; the twenty were defined but not playable.

## Brought over

**Zephyrwild** (divine 8, Ocean; OR-9873). Orsino aims it at `["self", "allies"]`, which the translator read as no
target. The caster and every ally is the whole company: the translator now reads it as `party`
(src/registry/orsino-translate.ts). Its three conditions (haste, flight, enlightened) all run. The player can meet its
defining behaviour: an oceanist's prayers reach it at a slot of the eighth level, and cast in a fight it lays all three
on the company and on no foe (test/zephyrwild.test.ts). The world can explain it: its entry in Magic. Its generation
impact: an oceanist's grown prayers at character level 15 and above draw from one more spell; no creature casts it,
and no draw a life begins with moves.

## Still missing, by level

| Level | Spell | Orsino's | What blocks it | Row |
|---|---|---|---|---|
| 0 | Minor Image | arcane, illusion | a figment summoned to fight (the phantasmal aspect) | OR-9879 |
| 0 | Goodberry | divine, Nature | a spell that makes a thing (acquireItem) | OR-9881 |
| 2 | Dispel Magic | arcane, abjuration | a spell at any one, friend or foe, ending every condition | OR-9882 |
| 2 | Create Poison | divine, Poison | a spell that makes a thing (acquireItem) | OR-9881 |
| 3 | Mind Reading | arcane, divination | thoughts read (readThoughts): a mind's knowledge, not a fight's modifier | OR-9885 |
| 4 | Image | arcane, illusion | a figment summoned to fight | OR-9879 |
| 4 | Toxicity | divine, Poison | poison damage added to every blow (a typed rider) | OR-9880 |
| 4 | Summon Elemental (arcane) | arcane, conjuration | nothing of Kyr's: Orsino's own key collision. The divine Summon Elemental shadows it in Orsino's runtime as in the registry, and that one plays | none |
| 5 | Polymorph | arcane, transmutation | a creature's statistics replaced by a form's (effectiveStats, recalculateHp) | OR-9878 |
| 6 | Heteraeos | divine | casts Polymorph Other: a form | OR-9878 |
| 7 | Spellturning | arcane, abjuration | a spell aimed at the holder turned back on its caster by chance (reflectSpellChance) | OR-9877 |
| 7 | Electrostatic Field | divine, Storm | an aura that strikes whoever comes near (onEnemyEnter) | OR-9880 |
| 8 | Maze | arcane, conjuration | an effect barred by a trait (notTrait: never on the inanimate); its condition runs | OR-9884 |
| 8 | Time Stop | arcane, transmutation | turns taken outside time (extraTurns) | OR-9883 |
| 8 | Greater Toxicity | divine, Poison | a typed rider | OR-9880 |
| 8 | Shadow Form | divine | spell turning | OR-9877 |
| 9 | Perfect Turning | arcane, abjuration | spell turning | OR-9877 |
| 9 | Shapechange | arcane, transmutation | a form | OR-9878 |
| 9 | Weird | arcane, illusion | a figment summoned to fight | OR-9879 |

Twelve of the nineteen are of the fifth level or higher. The blockers, by shared mechanic, the most retired first: a
form (three spells), spell turning (three), figments (three), typed riders and auras (three), things made (two), and
one each for dispelling, time and the mind. Maze is the cheapest: one word of the effect language (`not on
inanimate`), its condition already played.

## The SRD alignment of the spells Kyrie has

Of 290 spells, 123 have an SRD counterpart in the concordance; the other 167 are Orsino's or Kyr's own (Zephyrwild,
Hornet Swarm …) and have none to be measured against.

**Mended: the structure pass (OR-9874).** 39 spells: 27 now stand in the SRD's school, 18 at its level
(data/catalog/abilities.json, each a hand entry naming its Orsino source, its note saying what moved;
test/srd-spell-structure.test.ts). Structure passing: 48 of 123 before, 74 after.

- At the SRD's level and school: Blade Barrier (6, evocation), Disintegrate (6, transmutation), Divine Power (4,
  evocation), Insanity (7, enchantment), Major Restoration (7, conjuration), Mass Heal (9, conjuration).
- At the SRD's level: Contagion (4), Control Undead (7), Ice Storm (4), Globe of Invulnerability (6), Mass Charm (8),
  Meteor Swarm (9), Polar Ray (8), Summon Monster IV to VII (4 to 7), True Seeing (6).
- In the SRD's school: Cloudkill, Darkness, Daylight, Death Ward, Dominate Monster, Harm, Holy Smite, Implosion, Lesser
  Restoration, Raise Dead, Nightmare, Prayer, Protection from Energy, Resurrection, Spike Growth, Stoneskin, Sunburst (the prayers),
  Restoration (Kyr's own), Dominate Person, Symbol of Insanity, Glyph of Warding.

The rule for what was mended: a level moved only where both levels are the fourth or above (a life's first draws are
of the first three levels and its cantrips, so none moves), and no creature casts the spell (a creature casts only
what its level reaches: Battle). A prayer's school moves no draw (a cleric's prayers are drawn by domain). What each
spell does is Orsino's still.

**Left, with why.**

- 29 level mismatches would move the draws a life begins with, what a creature casts, or what a company does (OR-9875):
  Raise Dead (4 to 5: a company's cleric raises the dead afield at the seventh level, which the fifth would put off to
  the ninth; test/small/raise-afield, test/small/life-lost), Haste (5 to 3),
  Invisibility (6 to 2), Enlarge (4 to 1), False Life (4 to 2), Prismatic Spray (2 to 7), Mind Blank (2 to 8), Curse
  (0 to 3, sixteen creatures cast it), Heal (5 to 6, five creatures), Slow (two creatures), Animate Dead (one), the
  Summon Monster I to III, Confusion, Blindness, Obscuring Mist, Summon Swarm, Daylight, Death Ward, Prayer,
  Protection from Energy, Light (1 to 0) and the six unplayed (Dispel Magic, Image, Minor Image, Mind Reading,
  Polymorph, Time Stop). Each wants its draws and its casters measured first.
- 19 are on no list of the SRD's class the tradition stands for (OR-9876): the druid's (Barkskin, Entangle, Spike
  Growth, Goodberry, Hold Animal), a wizard's or a bard's spell Orsino gives to clerics (Cloudkill, Stoneskin, Vampiric
  Touch, Dominate Monster, Power Word Kill, Sunburst, Holy Smite, Nightmare, Lesser Confusion), a cleric's spell given to
  mages (Augury,
  Earthquake, Fire Storm, Silence, Glyph of Warding). Kyr has two traditions where the SRD has a list for each class:
  a direction, not a defect.
- Eight schools wait (OR-9875): four prayers creatures cast, whose telegraph (what a foe is seen to begin) reads a
  spell's school (Lesser Confusion, Bestow Curse, Power Word Kill, Heal); three arcane spells whose school moves a life's
  first draws (Confusion, Mind Blank, and Dancing Lights, a cantrip every illusionist knows); and Goodberry, unplayed.
- Resolution (OR-9887): 83 of 123 fail in what is rolled and what it does, field by field: duration 66 differ, the
  difficulty 54, the target 53, the save 42, spell resistance 35, the dice 26. Each is a proof case
  (doc/architecture/mission-22/srd-proving-cases.md (archived: docs-prune-2026-12-28)), with a behaviour test, as the 39
  already proved were. Range is
  not measured: Kyr's field has no distances.

## The books (OR-9870 to OR-9872)

What the encyclopedia told again on every page, now told once:

- A condition a spell, a technique or a creature names is a link to its entry, never its definition again (Petrified:
  immune to fear … was spelled out on every spell that petrifies). A condition a damage type sets off (bludgeoning may
  stun) is a link too, its save told on the condition's own entry ("Set off by").
- A spell's account says nothing its kind line and stat line say: not "An arcane spell of the sixth level. Takes a
  sixth-level slot.", not the save's difficulty, not how long it lasts. A technique's says not how soon again.
- What every kind may be met changed by (age, size, region, corruption, undeath; a beast's role, haunt, disposition) is
  said once at the head of the bestiary; a page says only what is its type's own (a golem's materials).
- The trait every people is born with is said once at the head of the ancestries.
- The generator's "It fights with claws, armoured in clothing, and knows …" is let go: the stat line and the rules say it.

Words in the accounts (text, rules and parts, the stat lines not counted), from `bun scripts/book-repetition.ts`:

| Chapter | Pages | Words before | After | A page before | After | Clauses told again before | After |
|---|---|---|---|---|---|---|---|
| Magic | 344 (345) | 20,877 | 10,753 | 60.7 | 31.2 | 1,049 | 147 |
| Creatures | 188 | 17,256 | 9,686 | 91.8 | 51.5 | 977 | 215 |
| Peoples | 25 | 5,322 | 5,143 | 212.9 | 205.7 | 58 | 23 |
| Conditions | 221 | 3,430 | 3,430 | 15.5 | 15.5 | 50 | 14 |
| Perks | 54 | 883 | 883 | 16.4 | 16.4 | 63 | 44 |
| Arms | 439 | 7,125 | 7,125 | 16.2 | 16.2 | 115 | 114 |
| Lands | 59 | 3,437 | 3,437 | 58.3 | 58.3 | 54 | 54 |
| All | 1,677 | 68,344 | 50,471 | 40.8 | 30.1 | 2,421 | 685 |

The other chapters (wonders, callings, lives, plants, history, gods, tongues, planes) did not move. The clauses told
again are held by a falling ratchet per chapter (ratchets.json, book-repetition.*; test/small/book-repetition).

What is left, filed: the lands' one sentence of the succession, the same in 48 lands (OR-9886: the saga wants every
land to carry the crisis, and a spec holds it; each wants its own words, not a footer); the perk forms' one sentence for
every kind of weapon (OR-9888).
