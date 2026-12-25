# Spell studies and the SRD lists

Each of the eight schools and eighteen domains teaches three spells per level, cantrips included.
The 780 places in data/catalog/spell-studies.json draw on 340 spells. Of those, 263 come from Orsino
and 187 have an SRD comparison. The groups overlap. The first spell can fill the specialist's first
pick at that level. The other studies lead the list of lessons on advancement. Starting cantrips still
belong to the specialist's own school or domain. The test in test/spell-studies.test.ts checks each
lesson against the spells a seventeenth-level caster knows or can learn.

## Changes to the draw (OR-9875)

Compared with the Inflict Wounds pass, 39 spells moved levels and nine changed school. The opening
cantrip sets changed for five specializations. Comparing the old and new legal pools with the same
ranked draws (keys study-0 through study-49 for each specialization, 1,300 draws per level), 319
first-level hands changed, 570 second-level hands and 382 third-level hands. Each hand takes the
specialist pick first, then the remaining open picks without replacement. These figures include the
new spells and changes to the first eligible pick.

Six moves affect creatures with the spell on their own list. The level gate uses the creature's level
in that encounter. Curse now needs level five (16 kinds), Heal eleven (five kinds), Animate Dead seven
and Death seventeen (the lich), Earthquake thirteen (the titan) and Slow five (the spirit). The march
companies now prepare Owl's Wisdom in the second slot. Prayer uses the third. Raise Dead needs the
fifth slot, available at level nine. test/small/raise-afield.test.ts checks both sides of that boundary.

## Reading the comparison

The 199 entries in the concordance cover 176 distinct SRD records. Both traditions can teach a spell.
The comparison uses the wizard or cleric level where available. For 22 local adaptations
test/srd-spell-structure.test.ts also checks the named alternative list. Those rows still fail the
class-list comparison. The remaining catalog has no such match. The duration comparison samples
caster levels 1, 5, 10 and 20. A match on the clock alone says nothing about an effect's other rules.
A fight can end before an encounter-only effect expires. Field time advances in ten-minute watches.

In data/sources/families.json the short hold, the lesser turning ward and the single borrowed action
use the same rules as their greater forms. Phantasmal Killer and Weird ask for disbelief first and
Fortitude only on failure. Weird omits Strength damage. Time Stop gives private actions. Shapechange
offers one dragon form. Turning handles whole spells. Implosion breaks on a skipped turn or another
action, with no concentration check for injury. The summoned creatures come from Kyrie's bestiary.

Run bun scripts/srd-fidelity.ts for the field comparisons and bun scripts/census/spell-pipeline.ts
for the spells available to play. The eight Orsino spells still blocked are Major Image, Minor Image,
Mind Reading, Polymorph Other, Heteraeos, Goodberry, Create Poison and Electrostatic Field. Their
missing rules include phantasmal creatures, thoughts, changes of body, item creation and field damage.
