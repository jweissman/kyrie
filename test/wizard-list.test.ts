import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'bun:test';
import { WizardList } from '../scripts/wizard-list';

describe('the supplied wizard list', () => {
  it('keeps reprints, alternate orb names and Core rows separate from playable spells', () => {
    const levels = WizardList.report(readFileSync('doc/design/wizard-spells.md', 'utf8'));
    expect(levels.reduce((n, l) => n + l.coreRows, 0)).toBe(371);
    expect(levels.reduce((n, l) => n + l.coreTitles, 0)).toBe(377);
    expect(levels.reduce((n, l) => n + l.supplementRows, 0)).toBe(878);
    expect(levels.reduce((n, l) => n + l.supplementTitles, 0)).toBe(839);
    expect(levels.reduce((n, l) => n + l.matchedRows, 0)).toBeGreaterThanOrEqual(70);
    expect(levels.reduce((n, l) => n + l.offered, 0)).toBeGreaterThanOrEqual(52);
    expect(levels[1]!.matches).toContain('whelm');
    expect(levels[2]!.matches).toContain('dimension_hop');
    expect(levels[4]!.matches).toContain('celerity');
    expect(levels[8]!.matches).toContain('power_word_petrify');
    expect(levels[1]!.matches.filter(k => k.startsWith('orb_of_'))).toHaveLength(5);
    expect(levels[5]!.matches).toContain('greater_fireburst');
    for (const l of levels) { expect(l.remaining.length + l.offered).toBe(l.supplementTitles); }
  });
  it('checks level and school and keeps the same name at a second level visible', () => {
    const levels = WizardList.report([
      '1ST-LEVEL SPELLS', 'MH\tConjuration\tElectric Orb, Lesser:', 'CAr\tConjuration\tOrb of Electricity, Lesser',
      'CM\tIllusion\tJet of Steam:', '2ND-LEVEL SPELLS', 'CM\tEvocation\tJet of Steam:'
    ].join('\n'));
    expect(levels[1]).toMatchObject({
      matchedRows: 2, matches: ['orb_of_electricity_lesser'], remaining: ['jet_of_steam'] });
    expect(levels[2]!.remaining).toEqual(['jet_of_steam']);
    expect(() => WizardList.read('MH\tEvocation\tFireburst')).toThrow('Malformed wizard row');
  });
});
