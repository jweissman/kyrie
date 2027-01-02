import { describe, expect, it } from 'bun:test';
import generated from '../../scripts/generated-outputs.json';
import { Ratchets } from '../../scripts/ratchet-ledger';
import { SrdConditionManifest } from '../../scripts/srd-condition-manifest';

describe('Conflict › Fights that cost', () => {
  it('grades every SRD condition against both catalogues, beside its source, under a falling ratchet', () => {
    const entries = SrdConditionManifest.entries(), locals = SrdConditionManifest.locals(entries);
    const counts = SrdConditionManifest.counts(entries), held = Ratchets.group('srd-conditions');
    expect(entries).toHaveLength(38);
    expect(entries.every(entry => entry.difference.length > 0)).toBe(true);
    // Sixty-four since Divine Power has a condition of its own (OR-10411); eighty-two with the SRD's breadth of spells;
    // eighty-eight with the guard that turns a heavy blow, and what it leaves its striker (OR-3304); ninety-one
    // with what Obscuring Mist, Silent Image and Enlarge Person lay (OR-11120); ninety-three with the SRD's ward
    // against fire and its skin of stone (OR-11181); ninety-five with the stances of Power Attack and Combat Expertise
    // (OR-7738). Lesser False Life adds a temporary reserve for the caster. Two more with the SRD spider's venom,
    // which takes from Strength as the centipede's does from Dexterity (OR-10321). Mind Blank now has a hand entry,
    // alongside the two pattern stages, Prescience and negative vigour. Four auras share a guard. Two immunities, a
    // feast and driving rain complete the nine new conditions. Eight confinements and ten other arcane conditions.
    // Viper venom adds Constitution loss beside the centipede and spider injuries. An edge fresh whetted (OR-13536).
    // The weapon carries a keen edge, disruption or one of four alignments. The sword-dancer's dance and its three
    // figures (OR-13402). Threads of a web, and rime, that lie on a foe until something sets them off (OR-14368).
    expect(locals.filter(entry => entry.catalog === 'hand')).toHaveLength(246);
    for (const id of ['spider_form', 'wolf_form', 'eagle_form']) {
      expect(locals.find(entry => entry.catalog === 'hand' && entry.id === id))
        .toMatchObject({ source: 'arcaneSpell:polymorph' });
    }
    for (const id of ['numbed', 'venom_weak', 'venom_sick']) {
      expect(locals.find(entry => entry.catalog === 'hand' && entry.id === id))
        .toMatchObject({ srd: [{ id: 'ability-damaged', grade: 'adapted' }] });
    }
    expect(locals.find(entry => entry.catalog === 'hand' && entry.id === 'entangled')).toMatchObject({
      source: 'status:entangled', srd: [{ id: 'entangled', grade: 'divergent' }],
    });
    expect(locals.find(entry => entry.catalog === 'hand' && entry.id === 'lesser_false_life'))
      .toMatchObject({ source: 'Kyrie', srd: [] });
    expect(locals.find(entry => entry.catalog === 'hand' && entry.id === 'dazed'))
      .toMatchObject({ srd: [{ id: 'dazed', grade: 'faithful' }] });
    expect(locals.find(entry => entry.catalog === 'hand' && entry.id === 'srd_shaken'))
      .toMatchObject({ srd: [{ id: 'shaken', grade: 'divergent' }] });
    expect(locals.filter(entry => entry.catalog === 'orsino')).toHaveLength(162);
    expect(locals.find(entry => entry.catalog === 'orsino' && entry.id === 'prone')).toMatchObject({
      claimed: 'faithful', source: 'status:prone', srd: [{ id: 'prone', grade: 'divergent' }],
    });
    expect(locals.find(entry => entry.catalog === 'hand' && entry.id === 'dazzled'))
      .toMatchObject({ srd: [{ id: 'dazzled', grade: 'adapted' }] });
    expect(counts.absent).toBeLessThanOrEqual(held.absent!);
    expect(counts.divergent).toBeLessThanOrEqual(held.divergent!);
    expect(generated.outputs.filter(output => output.producer === 'scripts/srd-condition-manifest.ts')
      .map(output => output.path).sort()).toEqual([
      'doc/architecture/mission-21/rules/srd-condition-manifest.json',
      'doc/architecture/mission-21/rules/srd-condition-manifest.md',
    ]);
  });
});
