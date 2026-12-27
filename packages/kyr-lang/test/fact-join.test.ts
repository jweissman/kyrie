import { describe, expect, it } from 'bun:test';
import { FactJoin, ModuleParser, ModuleWriter, World, WorldReads, type Call, type Change, type Predicate }
  from 'kyr-lang';

// A conjunction of stored facts asked only whether it holds (SchemaAsks' needs), joined smallest first and parted by
// the ?variables its facts share (OR-9141): the same answer as World.test asking them in the order written, over
// seeded worlds; and what it reads, the ways into a place by the few who could come through them, not every way.
const m = ModuleParser.parse(`Module j "J" { Kind thing.
  Relation at(thing, thing). Relation connects(thing, thing, thing). Relation drawable(thing).
  Relation owns(thing, thing). Relation box(thing). Relation member(thing, thing).
  Entity party: thing "party". Entity a: thing "a". Entity b: thing "b". Entity c: thing "c". Entity d: thing "d".
  Entity e: thing "e". Entity f: thing "f". Entity g: thing "g". Entity h: thing "h". }`);
class Joins {
  static readonly things = ['party', 'a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'];
  static fact(name: string, ...args: string[]): Call { return ModuleWriter.call(name, ...args); }
  // Each a need as SchemaAsks makes it: the actor named, the rest open.
  static readonly needs: Call[][] = [
    [this.fact('at', 'actor', '?$site'), this.fact('connects', '?$way', '?$whence', '?$site'),
      this.fact('at', '?$lurker', '?$whence'), this.fact('drawable', '?$lurker')],
    [this.fact('at', 'actor', '?$site'), this.fact('at', '?$box', '?$site'), this.fact('box', '?$box'),
      this.fact('member', '?$m', 'actor'), this.fact('owns', '?$m', '?$cargo')],
    [this.fact('member', '?$m', 'actor'), this.fact('owns', '?$m', '?$x'), this.fact('owns', '?$m', '?$y'),
      this.fact('at', '?$x', '?$y')],
    [this.fact('at', '?$p', '?$p')], [this.fact('drawable', 'party'), this.fact('box', '?$z')], []];
  static joined(fs: Call[]): Predicate {
    return fs.reduceRight<Predicate | undefined>((r, l) => r ? { kind: 'and', left: l, right: r } : l, undefined)
      ?? { kind: 'boolean', value: true };
  }
  static asserted(calls: Call[]): Change[] { return calls.map(call => ({ kind: 'assert', call })); }
  static pick(s: { n: number }): string {
    s.n = (Math.imul(s.n, 1103515245) + 12345) >>> 0;
    return this.things[s.n % this.things.length]!;
  }
  static seeded(seed: number): World {
    const s = { n: seed }, made: Call[] = [];
    for (let i = 0; i < 24; i++) {
      const x = this.pick(s), y = this.pick(s);
      made.push([this.fact('at', x, y), this.fact('connects', this.pick(s), x, y), this.fact('drawable', x),
        this.fact('owns', x, y), this.fact('box', x), this.fact('member', x, y)][s.n % 6]!);
    }
    return new World(m).apply(this.asserted(made));
  }
}

// What a reading within another was told, the outer has been once the inner ends; one apart tells it nothing.
describe('a reading told of a thing (OR-12621)', () => {
  it('is told it once, and each reading for itself', () => {
    const it = {}, told: boolean[] = [];
    told.push(WorldReads.fresh(it));
    WorldReads.of(() => { told.push(WorldReads.fresh(it), WorldReads.fresh(it)); });
    WorldReads.of(() => {
      WorldReads.apart(() => told.push(WorldReads.fresh(it)));
      WorldReads.of(() => told.push(WorldReads.fresh(it)));
      told.push(WorldReads.fresh(it));
    });
    expect(told).toEqual([false, true, false, true, true, false]);
  });
});
describe('a conjunction of facts asked whether it holds (OR-9141)', () => {
  it('records only the unmet need, including its nested reads, and unwinds on errors', () => {
    const w = Joins.seeded(1), depth = WorldReads.depth;
    const held = WorldReads.of(() => {
      expect(WorldReads.required(() => { w.related('at', 'party'); return true; })).toBe(true);
      expect(() => WorldReads.required(() => { w.related('owns'); throw new Error('stop'); })).toThrow('stop');
      return WorldReads.required(() => {
        WorldReads.of(() => w.related('connects', 'a'));
        w.related('box', 'b');
        w.related('box');
        return false;
      });
    });
    expect(WorldReads.depth).toBe(depth);
    expect(held.value).toBe(false);
    expect(held.reads).toEqual(['box', 'connects']);
    expect(held.picks).toEqual(new Map([['connects', new Set([WorldReads.pick(0, 'a')])]]));
    expect(WorldReads.of(() => WorldReads.required(() => { WorldReads.all(); return false; })).reads)
      .toBeUndefined();
  });
  it('answers as World.test asking the facts in their order, over seeded worlds', () => {
    let held = 0;
    for (let seed = 1; seed <= 120; seed++) {
      const w = Joins.seeded(seed);
      for (const [i, need] of Joins.needs.entries()) {
        const now = FactJoin.holds(w, FactJoin.of(need), { actor: 'party' });
        expect({ seed, need: i, now }).toEqual({ seed, need: i, now: w.test(Joins.joined(need), { actor: 'party' }) });
        if (now) { held++; }
      }
    }
    expect(held).toBeGreaterThan(20);
  });
  it('reads the ways into a place by those who could come through them, not every way there is', () => {
    const ways = ['a', 'b', 'c', 'd', 'e', 'f', 'g'].flatMap(x => [Joins.fact('connects', x, x, 'h'),
      Joins.fact('connects', x, 'h', x)]);
    const w = new World(m).apply(Joins.asserted([...ways, Joins.fact('at', 'party', 'h'), Joins.fact('at', 'c', 'a'),
      Joins.fact('drawable', 'c')]));
    const need = Joins.needs[0]!, read = WorldReads.of(() => FactJoin.holds(w, FactJoin.of(need), { actor: 'party' }));
    expect(read.value).toBe(true);
    expect(read.picks?.has('connects')).toBe(true);
    const whole = WorldReads.of(() => w.test(Joins.joined(need), { actor: 'party' }));
    expect(whole.value).toBe(true);
    expect(whole.picks?.has('connects') ?? false).toBe(false);
  });
  it('parts the facts by the ?variables they share, those asking of none first', () => {
    expect(FactJoin.of(Joins.needs[1]!).parts.map(p => p.map(f => f.name))).toEqual([['at', 'at', 'box'],
      ['member', 'owns']]);
    expect(FactJoin.of(Joins.needs[4]!).parts.map(p => p.map(f => f.name))).toEqual([['drawable'], ['box']]);
  });
});
