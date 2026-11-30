import { afterEach, describe, expect, it } from 'bun:test';
import { NameChain } from '../../src/world/name-chain';
import names from '../../data/generation/tables/names.json';

// A name drawn is held apart from every name given (none within it, it within none) by the names joined and looked up
// (perf6, OR-4543), not by holding it against each name in turn (a start's names 183 -> 133 ms). The same names are
// offered either way: the townsfolk's names learnt, the forenames excluded, over many seeds, against the old reading.
type Apart = (key: string, names: unknown) => boolean;
const proto = NameChain.prototype as unknown as { apart: Apart };
const statics = NameChain as unknown as { against: (n: string[]) => unknown };
const [apart, against] = [proto.apart, statics.against];
afterEach(() => { proto.apart = apart; statics.against = against; });
const words = (x: unknown): string[] => typeof x === 'string' ? [x] : Array.isArray(x) ? x.flatMap(words)
  : x && typeof x === 'object' ? Object.values(x).flatMap(words) : [];
const learnt = words(names.townsfolkName).filter(n => /^[\p{L}'’-]{2,}$/u.test(n));
const excluded = new Set(words(names.forename).filter(n => /^[\p{L}]{2,}$/u.test(n)).map(n => n.toLowerCase()));
const drawn = () => Array.from({ length: 12 }, (_, i) => new NameChain(learnt)
  .ranked(8, NameChain.random(`apart:${i}`), excluded));
describe('a name drawn, held apart from the names given', () => {
  it('offers the names the old reading offered', () => {
    expect(learnt.length).toBeGreaterThan(50);
    const now = drawn();
    statics.against = (n: string[]) => n;
    proto.apart = (key: string, given: unknown) => !(given as string[])
      .some(e => e.startsWith(key) || e.includes(key) || e.length >= 4 && key.includes(e));
    expect(now).toEqual(drawn());
    expect(now.flat().length).toBeGreaterThan(50);
  });
});
