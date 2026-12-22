import { describe, expect, it } from 'bun:test';
import { SrdValueSim } from '../scripts/srd-value-sim';

describe('the SRD mote value simulator', () => {
  it('ranks one-shot and many-shot abilities and measures pairs and triples', () => {
    const report = SrdValueSim.report('mote-test', 3, 1, 8);
    expect(report.singleUseCount).toBeGreaterThan(300);
    expect(report.mote).toContain('1 HP');
    expect(report.ranked).toEqual([...report.ranked].sort((a, b) => b.manyShot - a.manyShot || b.oneShot - a.oneShot));
    expect(report.ranked.every(row => row.components.length > 0)).toBe(true);
    expect(report.pairs).toHaveLength(20);
    expect(report.triples).toHaveLength(20);
    expect(report.pairs.every(pair => pair.ids.length === 2)).toBe(true);
    expect(report.triples.every(triple => triple.ids.length === 3)).toBe(true);
    expect(report.subschools.join(' ')).toMatch(/subschool absent|^[^$]/);
  });

  it('maps measured mote value to the existing loot bands explicitly', () => {
    const report = SrdValueSim.report('loot-test', 1, 1, 4);
    expect(report.ranked.every(row => ['basic', 'negligible', 'minor', 'major', 'grand', 'legendary'].includes(row.lootTier))).toBe(true);
  });
});
