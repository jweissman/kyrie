// A memo kept under the caches' one budget (Caches, OR-7971): named by its layer and scope, each entry weighed in
// bytes, its entries by when they were last used. What it holds it tells the ledger it is made with (Caches), which
// keeps the budget over all of them.
export type CacheLayer = 'kyr' | 'runtime' | 'player' | 'setting';
export type CacheScope = 'process' | 'world' | 'life';
export interface CacheStats { name: string; layer: CacheLayer; scope: CacheScope; entries: number; bytes: number;
  hits: number; misses: number; evicted: number }
export interface CacheKind<K, V> { name: string; layer: CacheLayer; scope: CacheScope;
  weigh: (key: K, value: V) => number; most?: number }
// What a cache tells of what it holds: each use, each weight added or let go, and when to fit within the budget.
export interface CacheLedger { tick(): number; added(bytes: number): void; fit(): void }
interface Held<V> { value: V; bytes: number; used: number }

export class Cache<K, V> {
  private readonly held = new Map<K, Held<V>>();
  readonly name: string;
  readonly layer: CacheLayer;
  readonly scope: CacheScope;
  private readonly weigh: (key: K, value: V) => number;
  private readonly most: number;
  bytes = 0; hits = 0; misses = 0; evicted = 0;
  constructor(kind: CacheKind<K, V>, private readonly ledger: CacheLedger) {
    this.name = kind.name; this.layer = kind.layer; this.scope = kind.scope; this.weigh = kind.weigh;
    this.most = kind.most ?? Infinity;
  }
  get size(): number { return this.held.size; }
  get(key: K): V | undefined {
    const had = this.held.get(key);
    if (!had) { this.misses++; return undefined; }
    this.hits++; had.used = this.ledger.tick();
    this.held.delete(key); this.held.set(key, had);
    return had.value;
  }
  has(key: K): boolean { return this.held.has(key); }
  // What is kept for a key, neither counted nor taken as used (a look ahead of a read that would use it).
  peek(key: K): V | undefined { return this.held.get(key)?.value; }
  keys(): IterableIterator<K> { return this.held.keys(); }
  values(): V[] { return [...this.held.values()].map(h => h.value); }
  set(key: K, value: V): void {
    this.delete(key);
    const bytes = this.weigh(key, value);
    this.held.set(key, { value, bytes, used: this.ledger.tick() });
    this.bytes += bytes; this.ledger.added(bytes);
    while (this.held.size > this.most) { this.dropOldest(); }
    this.ledger.fit();
  }
  delete(key: K): boolean {
    const had = this.held.get(key);
    if (!had) { return false; }
    this.held.delete(key); this.bytes -= had.bytes; this.ledger.added(-had.bytes);
    return true;
  }
  clear(): void { this.ledger.added(-this.bytes); this.held.clear(); this.bytes = 0; }
  // When this cache's oldest entry was last used (Infinity when it holds none).
  oldest(): number { for (const h of this.held.values()) { return h.used; } return Infinity; }
  dropOldest(): void {
    for (const key of this.held.keys()) { this.delete(key); this.evicted++; return; }
  }
  stats(): CacheStats {
    return { name: this.name, layer: this.layer, scope: this.scope, entries: this.held.size, bytes: this.bytes,
      hits: this.hits, misses: this.misses, evicted: this.evicted };
  }
}
