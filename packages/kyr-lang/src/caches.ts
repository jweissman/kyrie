import { Cache, type CacheKind, type CacheScope, type CacheStats } from './cache';

// Every memo a process keeps, under one budget (OR-7971; the spike, doc/architecture/mission-22/beta/cache-spike.md).
// A cache is made by name, by its layer (kyr, runtime, player, setting) and by its scope (what it may outlive: the
// process, a world, a life), and it weighs each entry: its cost in bytes as its key and value are held (a text keyed by
// its whole words weighs those words). When the caches together pass the budget, the entry used longest ago among all
// of them goes first, whichever cache holds it; a cache's own limit of entries still holds besides. The host sets the
// budget (test/support/lean-caches.ts for a spec worker); left alone, it is the player's.
export class Caches {
  // The budgets a host chooses among, in bytes (measured on the experience gate's walk, OR-7971).
  static readonly player = 24 * 1024 * 1024;
  static readonly lean = 6 * 1024 * 1024;
  // The bytes all caches together may hold.
  static budget = Caches.player;
  private static readonly all: Cache<unknown, unknown>[] = [];
  private static total = 0;
  private static clock = 0;
  static tick(): number { return ++Caches.clock; }
  static added(bytes: number): void { Caches.total += bytes; }
  static get bytes(): number { return Caches.total; }
  static make<K, V>(kind: CacheKind<K, V>): Cache<K, V> {
    const made = new Cache<K, V>(kind, Caches);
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
  // Every cache let go, or those of one scope (a world's when the world is let go).
  static clear(scope?: CacheScope): void {
    for (const c of Caches.all) { if (!scope || c.scope === scope) { c.clear(); } }
  }
  static report(): CacheStats[] { return Caches.all.map(c => c.stats()).sort((a, b) => b.bytes - a.bytes); }
  // A text's weight as the engine holds it (two bytes a character, and its header).
  static text(s: string): number { return 16 + s.length * 2; }
  // A Kyr text's parse as the engine holds it, by the text's length: its module (entities, catalogs, statements) is
  // held at some parseScale times the text's own weight (measured on the experience gate's walk, OR-7971).
  static readonly parseScale = 7;
  static parse(length: number): number { return 16 + length * 2 * Caches.parseScale; }
  // What a value made for a memo holds, estimated from its shape as the engine keeps it: each object or array its
  // header and a slot a field, each Map or Set its table, each text its characters, every object once. Plain data
  // alone is walked: an instance of a class (a world, a store) is the engine's own, held by whoever made it, never
  // the memo's. At most `most` objects are walked, the rest of a very large value not weighed.
  static sized(value: unknown, most = 1 << 16): number {
    const seen = new Set<object>(), stack: unknown[] = [value];
    let bytes = 0;
    while (stack.length && seen.size < most) {
      const v = stack.pop();
      if (typeof v === 'string') { bytes += Caches.text(v); continue; }
      if (typeof v !== 'object' || v === null || seen.has(v)) { continue; }
      seen.add(v);
      bytes += Caches.shell(v, stack);
    }
    return bytes;
  }
  // One object's own weight, what it holds put on the stack to weigh in turn.
  private static shell(v: object, stack: unknown[]): number {
    if (Array.isArray(v)) { for (const x of v) { stack.push(x); } return 16 + 8 * v.length; }
    if (v instanceof Map) { for (const [k, x] of v) { stack.push(k, x); } return 64 + 40 * v.size; }
    if (v instanceof Set) { for (const x of v) { stack.push(x); } return 64 + 24 * v.size; }
    const proto: unknown = Object.getPrototypeOf(v);
    if (proto !== Object.prototype && proto !== null) { return 0; }
    const values = Object.values(v);
    for (const x of values) { stack.push(x); }
    return 16 + 8 * values.length;
  }
}

