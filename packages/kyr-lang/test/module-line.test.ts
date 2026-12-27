import { describe, expect, it } from 'bun:test';
import { ModuleLine, type LineMark, type WorldDefinition } from '../src/index';

// A module's place in its line is known by a mark that holds nothing of it: what was held idle in a module is known to
// be of its line still, whichever of the modules between have been collected (read by the modules themselves, a line
// ended at the first one gone, and test/lazy-placements had to keep every module alive to prove what was held).
class Lines {
  static module(): WorldDefinition {
    return { entities: [], relations: [], measures: [], queries: [] } as unknown as WorldDefinition;
  }
  static of(n: number): { first: LineMark; last: WorldDefinition } {
    let last = this.module();
    const first = ModuleLine.mark(last);
    for (let i = 0; i < n; i++) { const next = this.module(); ModuleLine.joined(last, next); last = next; }
    return { first, last };
  }
}
describe('a line of modules', () => {
  it('is known from its last to its first once those between are gone', () => {
    const { first, last } = Lines.of(400);
    Bun.gc(true);
    expect(ModuleLine.descends(last, first)).toBe(true);
  });
  it('is neither its own, nor another line\'s, nor one joined later', () => {
    const { first, last } = Lines.of(3), other = Lines.of(5);
    expect(ModuleLine.descends(last, ModuleLine.mark(last))).toBe(false);
    expect(ModuleLine.descends(last, other.first)).toBe(false);
    expect(ModuleLine.descends(last, undefined)).toBe(false);
    const next = Lines.module(); ModuleLine.joined(last, next);
    expect(ModuleLine.descends(last, ModuleLine.mark(next))).toBe(false);
    expect(ModuleLine.descends(next, first)).toBe(true);
  });
  // What a join brought to a list is known wherever it was set: after what was there, or in the midst of it.
  it('says what a list was brought, at its end or in its midst, and nothing where it lost any', () => {
    const [a, b, c, d, e] = ['a', 'b', 'c', 'd', 'e'];
    expect(ModuleLine.brought([a, b], [a, b, c, d])).toEqual([c, d]);
    expect(ModuleLine.brought([a, b, c], [a, d, b, e, c])).toEqual([d, e]);
    expect(ModuleLine.added([a, b, c], [a, d, b, e, c])).toBeUndefined();
    expect(ModuleLine.brought([a, b], [a, b])).toEqual([]);
    expect(ModuleLine.brought([a, b, c], [a, c, d])).toBeUndefined();
    expect(ModuleLine.brought([a, b], [a])).toBeUndefined();
  });
});
