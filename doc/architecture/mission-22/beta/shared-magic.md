# Shared magic rules

The Revised 3.5 concordance covers 376 of 604 catalogue spells. Those entries represent 280 of 605 distinct
reference titles. Different lists can teach the same spell. The fidelity report counts 335 structural passes,
197 resolution passes and 293 with a play proof. None of those counts measures interactions with other spells.

## The cast and its consequences

A spell has a nature independent of its school, damage and delivery. A death spell can deal no damage.
A neutral caster can cast an evil spell. A spell can be over while its victim is still blind.
The catalogue assigns 17 definite descriptors across 150 list entries and marks 114 instantaneous entries.
Alternate lists inherit from the original. The check in test/spell-lists.test.ts compares every mapped entry
against the pinned headers. Keep conditional choices such as fire or cold out of the fixed tags.
The source files stay outside play.

* Classify before copying. Wish pays for Wish and uses its own save DC. Death Ward sees Finger of Death.
  Area protection applies individually. The nine death entries include symbols and power words.
* Check the target before the roll. Creature type, fear immunity and wards can stop the whole spell.
  A condition with an immune saving throw still reports that immunity. Resistance remains one check per
  recipient for the casting. The strongest applicable resistance wins.
* Keep a spell's duration apart from its consequences. Fourteen instantaneous entries apply conditions
  without an explicit dispel exemption. An injury from Flare lasts ten rounds and survives dispelling.
  Slow remains removable. Both sides of a dispel use the casting level, including fixed bodies and scrolls.

## Next shared rules, in order

1. **Consent and delivery.** In 99 mapped entries a harmless save appears in the reference and the local
   spell has no authored save. This includes ordinary cooperation. A useful proof would deliver the same
   touch to a willing ally, an unwilling creature and an undead enemy, with the save and resistance chosen
   once for the recipient. Keep the fidelity differences visible until that distinction exists.
2. **Selection and exposure.** The catalogue can express a burst, a rank or a Hit Dice budget. It still
   needs a shared distinction between eligibility, immunity and consuming part of a budget. Test a mixed
   crowd through the aim preview, first exposure and re-entry. Conditional descriptors belong to the
   chosen mode, including the kind called by summoning magic.
3. **Ongoing magic in the world.** Carry the cast identity, source level, chosen targets and end condition
   through travel and rest. Start with a detectable ward on a door and a second caster trying to dispel it.
   Use the same record for concentration, suppression and expiry. A settled change from a petition should
   survive the end of the spell. World divination and social requests still need their own recipient checks.
