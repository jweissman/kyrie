# Kyr spells by slot

The eight schools and eighteen domains each have a new spell at every level in
[the cycles](../../../../data/catalog/cycles.json). This pass compares those 260 spells with the
[Revised 3.5 SRD tables](../../../../data/sources/srd35/spells.json) the project keeps. The example names belong to Kyr. The reference spells give a scale for the comparison. They confer no fidelity grade.

| Slot | Kyr example | SRD comparison and the call |
| --- | --- | --- |
| 0 | Chaos Spark, Force Spark | Like Ray of Frost, a ranged touch for 1d3. Chaos also rolls the target and element. Anticipate gives only +1 on saves, as Resistance does. |
| 1 | Lesser False Life | False Life costs a second-level slot and gives 1d10 plus caster level up to +10. Spend a first-level slot for 1d4+1 on the caster for three rounds. The old 15 points plus Constitution worked even on an ally. |
| 2 | Deafening Note | Sound Burst can stun a group. This hits one foe for 2d6 and deafens. A single Fortitude save halves the damage and keeps hearing intact. |
| 3 | Silencing Drain | At caster level five Vampiric Touch deals 2d6 on a melee touch. Here the drain heals instead of granting temporary life. Fortitude still protects the foe’s voice. |
| 4 | Ice Spike | At caster level seven Fireball deals 7d6 in an area. Spend two dice and give up the area for two rounds of freezing. Fortitude halves the 5d6 and prevents freezing. |
| 5 | Bone Storm | Flame Strike deals 9d6 when a cleric first casts it. Six dice leave room to shred armour on a failed Reflex save. |
| 6 | Acid Rain | Chain Lightning’s first hit starts at 11d6. Acid Rain hits every foe equally and wards allies against acid, so each hit stays at 8d6 with Reflex for half. |
| 7 | Elemental Cycle | Delayed Blast Fireball starts at 13d6. The cycle deals that much to one foe, rotating the element each time. |
| 8 | Daybreak | Sunburst is especially dangerous to undead. Here a single Reflex save halves both the 6d6 burst and the extra 8d6 against undead. |
| 9 | Compel Fealty, Summon Colossus | As with Dominate Monster, a save prevents control entirely. Kyr uses its charm save so immunity applies. The colossus arrives alone at level 17, without a party ward. |

## Reading the comparison

[The spec](../../../../test/small/spell-levels.test.ts) compares immediate damage to one ordinary target at the
first caster level with the slot. It adds simultaneous hits and takes the strongest alternative in a cycle or
random draw. It checks the means before any attack or save. The reference ceiling for ninth-level area damage is
Fire Storm at caster level 17. A single target can already take more from Disintegrate at that level.

Those ceilings are a design choice for this set. They leave out the number of targets, damage over time, healing,
resistance, vulnerabilities, turns lost and extra actions. A creature called alone can be as high as the caster
at the first slot. In groups the creatures arrive at lower levels. Kyr summons stay for the fight, so their numbers
and the length of a fight matter. Summon Monster uses its own lists. Creature level here is a local comparison.

Separating the names from their imagery keeps the menus short. The old key still selects the same spell.
A character who learned `the_widows_bell` sees Summon Toll Widow and still rings the bell.
