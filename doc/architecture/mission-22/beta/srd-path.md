# Closing the Revised 3.5 gaps

Baseline at f3d23fe03e, 28 December 2026. Regenerate with the five scripts under scripts/
(srd-manifest.ts, srd-fidelity.ts, srd-creature-manifest.ts, srd-condition-manifest.ts and
srd-feat-manifest.ts). Keep the [5.2.1 glossary comparison](srd-core.md) separate.

| Unit | Coverage | Remaining evidence |
| --- | --- | --- |
| Distinct spells | 330 of 605 mapped | 159 miss a measured field, 22 pass without a named proof, 149 pass with one. Of 275 unmapped, 84 have no gap flagged by the field scan. Review those manually. |
| Books at source level | Wizard 255/375, cleric 129/231 | Wizard 7–9 has 84/94, cleric 38/46. Shared titles count once in the spell inventory. |
| Monster source records | 124 of 445 paired | 87 pass resolution including four with identity proofs. Across saved groups, every member passes both structure and resolution in 3/88 opening encounters and 17/541 den encounters. |
| Conditions | 2 faithful, 10 adapted | 12 divergent, 14 absent. |
| Feats | 35 of 110 have counterparts | The manifest stops at a mapping. Add resolution checks before assigning higher grades. |
| Items | 39 local rows cite 27 distinct SRD references before this scroll | Count source.srd35 under data/catalog/items/*.json. Variants share references. There is no pinned source item list here, so no coverage percentage. |

## Order of work

1. **Separate a spell from its user.** Start with the [item save rule](https://www.d20srd.org/srd/magicItems/magicItemBasics.htm#savingThrowsAgainstMagicItemPowers).
   The Fireball scroll and Lightning wand in test/fight-carried.test.ts use caster level five and DC 14. Local prices and unrestricted use remain.
   Next compare the same spell from a prepared slot, a wand and an innate power against one resistant target.
   Check the save, duration, spell resistance and exact resource spent. Keep staff rules separate.
   Build the item source inventory alongside this proof, distinguishing charges, activation, worn effects and crafting.
2. **Track an object across owners and places.** Lead with Teleport Object and Instant Summons.
   Move one marked instance, preserving charges and enchantments. Test contested custody, reload and failed recall without duplication.
   Reuse that identity for the 23 object interaction and 15 gear enchantment first tasks in migration-paths.json.
   Add temporary entrances with safe expiry for Phase Door and Magnificent Mansion.
3. **Keep a creature through changes of body.** Bind Clone to the original soul. Test death, refusal and a single return after reload.
   Use separate identities for Simulacrum and Create Greater Undead, with explicit control and equipment rules.
   That leaves Demand, Vision and Control Weather on the [upper wizard list](upper-arcane.md).
   Test a refused message, an unknown fact and a weather change observed on a later journey.
4. **Prove monster actions and feats together.** Among the 321 unpaired source ids, 52 list spell-like abilities,
   51 improved grab and 51 poison. Their union is 132, counting exact lowercased specialAttacks labels in monsters.json
   after excluding creatures cited in concordance.json. These are candidates, often with additional blockers.
   Reuse step 1 for innate casts. Extend the [owlbear proof](creature-review.md) through reciprocal restraint,
   escape and release on death. Exercise a grapple feat on the same opposed roll. Then carry a bite through
   initial and delayed poison saves, attribute loss, immunity and recovery across combat exit.
   Test perception separately before granting detection through darkness (217 unpaired records list darkvision 60 ft.).

Close a rule with a source comparison, a reachable positive case, a refusal or expiry case and a replay.
Record deliberate adaptations separately from matches. Rerun the manifests and the encounter comparison after
each batch. A new pairing alone cannot establish parity. The [mission](BRIEF.md) keeps full SRD coverage outside beta acceptance.
