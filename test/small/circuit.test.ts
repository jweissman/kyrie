import { describe, expect, it } from 'bun:test';
import { Circuit } from '../../src/paintings/circuit';
import { CompanySitters } from '../../src/paintings/company-sitters';
import { Likeness } from '../../src/paintings/likeness';

// A company drawn by who looks where (DR-537, OR-13383).
describe('a circuit of sitters', () => {
  const drawn = Array.from({ length: 300 }, (_, i) => Circuit.drawn(`visit ${i}`));
  it('has one or two who look left, one or two who look at you, and one or two who look right, in turn', () => {
    const ways = drawn.map(d => d.map(Circuit.gaze).join(' '));
    expect(ways.filter(w => !/^(left ?){1,2}(viewer ?){1,2}(right ?){1,2}$/.test(w))).toEqual([]);
    expect(new Set(ways).size).toBe(8);
  });
  it('has nobody twice, nobody unfit to be a hero, and both men and women', () => {
    expect(drawn.filter(d => new Set(d).size < d.length || d.some(id => !CompanySitters.heroes.has(id)))).toEqual([]);
    expect(drawn.filter(d => new Set(d.map(id => Likeness.sitter(id)!.sex)).size < 2)).toEqual([]);
  });
  it('is the same for the same key, and brings nearly everybody in time', () => {
    expect(Circuit.drawn('visit 7')).toEqual(drawn[7]!);
    expect(new Set(drawn.flat()).size).toBeGreaterThan(CompanySitters.heroes.size * .9);
  });
});
