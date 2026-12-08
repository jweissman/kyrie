import { afterEach, describe, expect, it } from 'bun:test';
import { Caches } from '../src/caches';
import type { CacheKind } from '../src/cache';

// The caches under one budget (OR-7971; the spike, cache-spike.md): each weighed, the entry used longest ago among all
// of them going first, each reporting what it holds.
class Kinds {
  static of<V>(name: string, weigh: (k: string, v: V) => number, most?: number): CacheKind<string, V> {
    return { name, layer: 'kyr', scope: 'process', weigh, ...most ? { most } : {} };
  }
  static hundred(): number { return 100; }
  static eight(): number { return 8; }
  static words(this: void, k: string, v: string): number { return Caches.text(k) + Caches.text(v); }
}
const kind = Kinds.of.bind(Kinds);
describe('caches under one budget', () => {
  const was = Caches.budget;
  afterEach(() => { Caches.budget = was; Caches.clear(); });

  it('keeps each cache by its own limit while the budget holds', () => {
    Caches.budget = Infinity;
    const a = Caches.make(kind<string>('spec a', Kinds.words, 2));
    a.set('x', '1'); a.set('y', '2'); a.set('z', '3');
    expect([a.has('x'), a.has('y'), a.has('z')]).toEqual([false, true, true]);
    expect(a.stats().evicted).toBe(1);
  });

  it('drops the least lately used entry of any cache when the budget is passed', () => {
    const a = Caches.make(kind<number>('spec b', Kinds.hundred));
    const b = Caches.make<string, number>({ name: 'spec c', layer: 'runtime', scope: 'world', weigh: Kinds.hundred });
    Caches.budget = Caches.bytes + 300;
    a.set('a1', 1); b.set('b1', 1); a.set('a2', 1);
    expect(a.get('a1')).toBe(1);
    b.set('b2', 1);
    expect([a.has('a1'), b.has('b1'), a.has('a2'), b.has('b2')]).toEqual([true, false, true, true]);
  });

  it('counts hits, misses and bytes as they are held; a peek is neither', () => {
    const a = Caches.make(kind<string>('spec d', Kinds.words));
    a.set('k', 'value');
    a.get('k'); a.get('none'); a.peek('k'); a.peek('none');
    expect(a.stats()).toMatchObject({ entries: 1, hits: 1, misses: 1, bytes: 16 + 2 + 16 + 10, scope: 'process' });
    a.delete('k');
    expect(a.stats().bytes).toBe(0);
  });

  it('lets go the caches of one scope alone', () => {
    const life = Caches.make<string, number>({ name: 'spec e', layer: 'player', scope: 'life', weigh: Kinds.eight });
    const kept = Caches.make(kind<number>('spec f', Kinds.eight));
    life.set('x', 1); kept.set('x', 1);
    Caches.clear('life');
    expect([life.has('x'), kept.has('x')]).toEqual([false, true]);
  });
});
