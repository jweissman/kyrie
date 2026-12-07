import { Cache } from './cache';

// Every memo a process keeps, under one budget (a spike: doc/architecture/mission-22/beta/cache-spike.md, OR-7963).
// A cache is named and weighed: each entry's cost in bytes, as its key and value would be held (a text keyed by its
// whole words weighs those words). When the caches together pass the budget, the entry used longest ago among all of
// them goes first, whichever cache holds it; a cache's own limit of entries still holds besides.
export interface CacheStats { name: string; layer: string; entries: number; bytes: number; hits: number;
  misses: number; evicted: number }
export class Caches {
  // The bytes all caches together may hold; Infinity keeps the old behaviour, each cache by its own limit alone.
  static budget = Infinity;
  private static readonly all: Cache<unknown, unknown>[] = [];
  private static total = 0;
  private static clock = 0;
  static tick(): number { return ++Caches.clock; }
  static added(bytes: number): void { Caches.total += bytes; }
  static get bytes(): number { return Caches.total; }
  static make<K, V>(name: string, layer: string, weigh: (key: K, value: V) => number, most?: number): Cache<K, V> {
    const made = new Cache<K, V>(name, layer, weigh, most);
    Caches.all.push(made as Cache<unknown, unknown>);
    return made;
  }
  // Within the budget again, the least lately used entry of all going first.
  static fit(): void {
    while (Caches.total > Caches.budget) {
      let pick: Cache<unknown, unknown> | undefined, at = Infinity;
      for (const c of Caches.all) { const o = c.oldest(); if (o < at) { at = o; pick = c; } }
      if (!pick) { return; }
      pick.dropOldest();
    }
  }
  static clear(): void { for (const c of Caches.all) { c.clear(); } }
  static report(): CacheStats[] { return Caches.all.map(c => c.stats()).sort((a, b) => b.bytes - a.bytes); }
  // A text's weight as the engine holds it (two bytes a character), and a value's by its JSON where it has no other.
  static text(s: string): number { return 16 + s.length * 2; }
}
