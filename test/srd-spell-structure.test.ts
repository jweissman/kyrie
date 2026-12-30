import { describe, expect, it } from 'bun:test';
import { CanonRuntime } from '../src/canon/canon-runtime';
import { Amounts } from '../src/rules/amounts';
import { SpellResolution } from '../src/cli/srd-spell-resolution';
import { Canon } from '../src/canon/canon';
import { SpellFidelity } from '../src/cli/srd-spell-fidelity';
import generated from '../data/catalog/orsino/abilities.json';
import type { Ability } from '../src/rules/catalog-schema';

// The spells' structure pass (the owner, 24 December: "a pass on SRD alignment of existing spell corpus";
// doc/architecture/mission-22/beta/spells-orsino.md (archived: docs-prune-2026-12-28); OR-9874): a spell Orsino placed
// at another level or in another
// school than the SRD's stands at the SRD's level and in its school, where no draw a life begins with moves (both
// levels the fourth or above, or a prayer's school, which no draw reads) and no creature casts it. What it does is
// Orsino's still, effect for effect, until its own proof case converts it (or a slice of the rules does).
const orsino = generated.abilities as unknown as Record<string, Ability>;
const mended = Object.entries(Canon.abilities).filter(([, a]) => a.source?.orsino && a.source.notes?.includes('OR-9874'));
const cast = new Set(Object.values(Canon.species).flatMap(s => s.abilities ?? []));
describe('the spells\' structure, as the SRD has it', () => {
  it('stands each spell of the pass at the SRD\'s school, and at its level where that moves no draw', () => {
    const rows = SpellFidelity.rows();
    expect(rows.length).toBeGreaterThanOrEqual(199);
    expect(rows.filter(row => row.school.verdict !== 'exact').map(row => row.id)).toEqual([]);
    // A second printing can differ from the regular cleric slot even on the same tradition.
    expect(rows.filter(row => row.level.verdict !== 'exact' && !row.level.theirs.startsWith('not on '))
      .map(row => [row.id, row.level.ours, row.level.theirs])).toEqual([['wind_wall_air', '2', '3']]);
    const borrowed = SpellFidelity.lists;
    const adaptations = rows.filter(row => row.level.verdict !== 'exact');
    expect(adaptations.map(r => r.id).sort()).toEqual(Object.keys(borrowed).sort());
    for (const row of adaptations) {
      const reference = SpellFidelity.spells[row.srd]!.levels[borrowed[row.id]!];
      expect(reference, row.id).toBe(Canon.abilities[row.id]!.spell!.level);
    }
    expect(mended.length).toBeGreaterThan(0);
    for (const [id, a] of mended) {
      const row = SpellFidelity.row(id, SpellFidelity.map[id]!);
      expect([id, row.school.verdict]).toEqual([id, 'exact']);
      const before = orsino[id]!.spell!.level, now = a.spell!.level;
      if (now !== before) {
        expect([id, row.level.verdict, Math.min(now, before) >= 4]).toEqual([id, 'exact', true]);
      }
    }
  });
  it('measures duration in rounds through level twenty, keeping concentration and unresolved effects visible', () => {
    const rows = SpellFidelity.rows();
    expect(rows.filter(r => r.duration.verdict === 'exact').length).toBeGreaterThanOrEqual(176);
    const duration = (id: string) => rows.find(r => r.id === id)!.duration;
    expect(duration('calm_emotions').verdict).toBe('converted');
    expect(duration('acid_arrow').ours).toBe('1/2/4/7 rounds');
    expect(duration('time_stop').ours).toBe('1d4+1 rounds');
    expect(duration('stoneskin').ours).toBe('100/500/1000/2000 rounds');
    expect(duration('implosion').ours).toBe('concentration (up to 4 rounds)');
    expect(duration('major_restoration')).toMatchObject({ ours: 'instant', theirs: 'instant' });
  });
  it('leaves what each does Orsino\'s, and none a creature casts at another level', () => {
    for (const [id, a] of mended) {
      // But the two whose doing is the SRD's too: Divine Power since OR-10411 (test/small/divine-power), and Protection
      // from Fire, an absorption, since OR-11181 (test/small/pools).
      if (!['divine_power', 'protection_from_fire'].includes(id)) { expect([id, a.effects]).toEqual([id, orsino[id]!.effects]); }
      if (a.spell!.level !== orsino[id]!.spell!.level) { expect([id, cast.has(id)]).toEqual([id, false]); }
    }
  });
});

describe('spell save difficulty', () => {
  it('uses the spell tier and casting score at every caster level, including explicit bonuses', () => {
    for (const id of ['sleep', 'deep_slumber', 'color_spray', 'doom', 'mass_curse', 'command', 'entangle',
      'hold_animal', 'hold_person', 'calm_emotions', 'sound_burst', 'chain_lightning', 'flesh_to_stone',
      'cone_of_cold', 'lightning_bolt', 'burning_hands', 'fireball', 'delayed_blast_fireball']) {
      const ability = CanonRuntime.ability(id, Canon.abilities[id]!);
      const saves = ability.effects.flatMap(e => e.save ? [e.save] : []);
      if (ability.resist) { saves.push(ability.resist); }
      expect(saves.length, id).toBeGreaterThan(0);
      const tier = ability.spell!.level;
      for (const save of saves) {
        for (const [score, bonus] of [[10, 0], [15, -1], [22, 2]] as const) {
          const expected = 10 + tier + Math.floor((score - 10) / 2) + bonus;
          for (const level of [tier * 2 - 1, 20]) {
            expect(Amounts.mean(save.difficulty, { castingScore: score, castingLevel: level, bonusSpellDC: bonus }),
              id).toBe(expected);
          }
        }
      }
    }
  });
  it('catches a level bonus even when it vanishes at first level', () => {
    const a = structuredClone(Canon.abilities.sleep!);
    const save = a.effects!.find(e => e.save)!.save!;
    save.difficulty = { kind: 'deem', expression: '14 + floor(#castingLevel / 2)' };
    expect(SpellResolution.dc(a, SpellFidelity.spells.sleep!, 1)).toEqual({ ours: '14/24', theirs: '14/14' });
  });
});

it('checks the source subject and the shorter of the two True Strike limits', () => {
  expect(SpellFidelity.row('flare', 'flare').target).toMatchObject({ verdict: 'exact', ours: 'one' });
  expect(SpellFidelity.row('freezing_sphere', 'freezing-sphere').target)
    .toMatchObject({ verdict: 'exact', ours: 'burst' });
  const strike = Canon.abilities.true_strike!;
  expect(SpellFidelity.row('true_strike', 'true-strike').duration.verdict).toBe('exact');
  const plain = { ...strike, effects: [{ kind: 'apply', target: 'self', duration: 2, status: 'dazzled' }] } as Ability;
  expect(SpellFidelity.row('true_strike', 'true-strike', plain).duration.verdict).toBe('differs');
});
