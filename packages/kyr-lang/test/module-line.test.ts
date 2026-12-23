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
});
