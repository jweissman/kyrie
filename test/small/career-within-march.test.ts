import { describe, expect, it } from 'bun:test';
import { type FileSource, ModuleParser } from 'kyr-lang';
import { Career } from '../../src/world/career';
import { WorldAssembler } from '../../src/world/world-assembler';

// The dragon's commission says where the high country lies and leads nobody there (OR-6127): its lair is in a country
// not yet drawn, and a novice of a1 had been led 490 minutes across five hexes to the march-stone and home again.
describe('the Rì\'s commission in a first country', () => {
  it('is toward no march-stone while the dragon lives', () => {
    for (const seed of ['a1', 'thorn']) {
      const files: Record<string, string> = {}, region = WorldAssembler.region(seed, [0, 0]);
      expect(Career.first(seed, region, { root: 'r', files }).map(r => r.id)).toEqual(['career']);
      const beside = JSON.parse(files['r/career/career.kyr.ir.json']!) as FileSource;
      const aims = ModuleParser.parse(files['r/career/career.kyr']!, beside.declared).objectives ?? [];
      expect(aims.map(a => [a.id, a.toward])).toEqual([['dragon', undefined], ['dragon_told', ['city']]]);
    }
  });
});
