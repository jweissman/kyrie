# Kyr spells by slot

[The cycles](../../../../data/catalog/cycles.json) share SRD and Orsino spells. The 55 original
lessons left in them support the minor schools, light, sound, dreams, three lesser forms and the
Mint. See [spell studies](spell-studies.md) for the source coverage. These examples use the
[Revised 3.5 SRD](../../../../data/sources/srd35/spells.json) to judge their cost.

| Slot | Kyr example | Comparison |
| --- | --- | --- |
| 0 | Glass Chime | As with Ray of Frost, a ranged touch deals 1d3. A creature that hunts by sound takes another 1d2. The noise can give the caster away. |
| 1 | Lesser False Life | False Life costs a second-level slot for 1d10 plus caster level up to +10. The lesser spell gives the caster 1d4+1 for three rounds. |
| 2 | Deafening Note | Sound Burst can stun a group. The note hits one foe for 2d6 and deafens. Fortitude halves the damage and keeps hearing intact. |
| 3 | Brief Paralysis | Hold Monster lasts a round per level with repeated saves. The shadow binds a living foe for one round on a failed Will save. |
| 4 | Searing Lens | Fireball already deals 7d6 in an area at seventh level. The lens hits one foe for 5d6 with a chance of continued burning. |
| 5 | Thunder Shield | Fire Shield lasts a round per level on the caster. The cloud guards an ally for four rounds. |
| 6 | Mass Sunmark | Sunburst harms a crowd immediately. Sunmark needs another source of fire or radiance to exploit four rounds of vulnerability. |
| 7 | Sonic Barrage | Delayed Blast Fireball starts at 13d6. Three random foes each risk 12d6 here. |
| 8 | Beacon of Truth | True Seeing lasts a minute per level on one creature. The beacon reveals invisible foes to the whole company and wards it for five rounds. |
| 9 | Solar Burst | Mass Heal restores ten points per level to each patient. Solar Burst heals for 6d6 and spends the rest of the spell on radiant damage. |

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
