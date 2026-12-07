import { Caches, type CacheStats } from './caches';

// One memo under the caches' budget (Caches): its entries by when they were last used, each weighed.
interface Held<V> { value: V; bytes: number; used: number }

export class Cache<K, V> {
  private readonly held = new Map<K, Held<V>>();
  bytes = 0; hits = 0; misses = 0; evicted = 0;
  constructor(readonly name: string, readonly layer: string, private readonly weigh: (key: K, value: V) => number,
    private readonly most = Infinity) {}
  get size(): number { return this.held.size; }
  get(key: K): V | undefined {
    const had = this.held.get(key);
    if (!had) { this.misses++; return undefined; }
    this.hits++; had.used = Caches.tick();
    this.held.delete(key); this.held.set(key, had);
    return had.value;
  }
  has(key: K): boolean { return this.held.has(key); }
  set(key: K, value: V): void {
    this.delete(key);
    const bytes = this.weigh(key, value);
    this.held.set(key, { value, bytes, used: Caches.tick() });
    this.bytes += bytes; Caches.added(bytes);
    while (this.held.size > this.most) { this.dropOldest(); }
    Caches.fit();
  }
  delete(key: K): boolean {
    const had = this.held.get(key);
    if (!had) { return false; }
    this.held.delete(key); this.bytes -= had.bytes; Caches.added(-had.bytes);
    return true;
  }
  clear(): void { Caches.added(-this.bytes); this.held.clear(); this.bytes = 0; }
  // When this cache's oldest entry was last used (Infinity when it holds none).
  oldest(): number { for (const h of this.held.values()) { return h.used; } return Infinity; }
  dropOldest(): void {
    for (const key of this.held.keys()) { this.delete(key); this.evicted++; return; }
  }
  stats(): CacheStats {
    return { name: this.name, layer: this.layer, entries: this.held.size, bytes: this.bytes, hits: this.hits,
      misses: this.misses, evicted: this.evicted };
  }
}
