import { describe, expect, test } from 'bun:test';
import abilities from '../../data/catalog/abilities.json';
import ranges from '../../data/catalog/spell-ranges.json';
import srd from '../../data/sources/srd35/spells.json';
import { Content } from '../../src/content';
import { SpellRange } from '../../src/rules/spell-range';

// How far a spell reaches is kept with the spell, as the SRD has it (OR-14202).
const spells = srd.spells as Readonly<Record<string, { range: string }>>;

describe('how far a spell reaches', () => {
  test('is the word that the SRD has for it', () => {
    const known = Object.assign({}, ...Object.values(abilities)) as
      Readonly<Record<string, { source?: { srd35?: string } }>>;
    let checked = 0;
    for (const [range, ids] of Object.entries(ranges.reaches)) {
      for (const id of ids) {
        const from = known[id]?.source?.srd35?.replace('spell:', '') ?? '';
        if (!(from in spells)) { continue; }
        checked++;
        expect(spells[from]!.range.toLowerCase(), id).toStartWith(Number(range) ? `${range} ft.` : range);
      }
    }
    expect(checked).toBeGreaterThan(200);
  });
  test('grows with the caster by that word, five feet to a square', () => {
    const of = (id: string, level: number): number | undefined =>
      SpellRange.squares(Content.abilities.find(a => a.id === id)!, level);
    expect([of('magic_missile', 1), of('magic_missile', 9)]).toEqual([22, 38]);
    expect([of('fireball', 5), of('burning_hands', 1)]).toEqual([120, 3]);
    expect(of('wish', 20)).toBeUndefined();
  });
});
