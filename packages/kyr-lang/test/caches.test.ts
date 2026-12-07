import { afterEach, describe, expect, it } from 'bun:test';
import { Caches } from '../src/caches';

// The caches under one budget (the spike, OR-7963): the entry used longest ago among all of them goes first.
describe('caches under one budget', () => {
  afterEach(() => { Caches.budget = Infinity; Caches.clear(); });

  it('keeps each cache by its own limit while the budget is unbounded', () => {
    const a = Caches.make<string, string>('spec a', 'kyr', (k, v) => Caches.text(k) + Caches.text(v), 2);
    a.set('x', '1'); a.set('y', '2'); a.set('z', '3');
    expect([a.has('x'), a.has('y'), a.has('z')]).toEqual([false, true, true]);
    expect(a.stats().evicted).toBe(1);
  });

  it('drops the least lately used entry of any cache when the budget is passed', () => {
    const a = Caches.make<string, number>('spec b', 'kyr', () => 100);
    const b = Caches.make<string, number>('spec c', 'runtime', () => 100);
    Caches.budget = Caches.bytes + 300;
    a.set('a1', 1); b.set('b1', 1); a.set('a2', 1);
    expect(a.get('a1')).toBe(1);
    b.set('b2', 1);
    expect([a.has('a1'), b.has('b1'), a.has('a2'), b.has('b2')]).toEqual([true, false, true, true]);
  });

  it('counts hits, misses and bytes as they are held', () => {
    const a = Caches.make<string, string>('spec d', 'kyr', (k, v) => Caches.text(k) + Caches.text(v));
    a.set('k', 'value');
    a.get('k'); a.get('none');
    expect(a.stats()).toMatchObject({ entries: 1, hits: 1, misses: 1, bytes: 16 + 2 + 16 + 10 });
    a.delete('k');
    expect(a.stats().bytes).toBe(0);
  });
});
