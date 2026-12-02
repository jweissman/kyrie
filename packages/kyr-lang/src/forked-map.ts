// A map forked often and written little between forks: a world's facts and measures by name, and its stamps (World,
// Stamps), forked for every change a rule or an act makes. A fork had copied each of them whole (a world's five maps,
// some two thousand entries: about 85 µs a fork, 49 forks a journey leg, OR-4881); here a fork shares what its parent
// holds (base, never written once shared) and keeps its own writes apart (over), copying the few written since the
// base was made, and both into a new base only once they are many (FORKED_FEW). It reads as the map copied would: the
// same entries, in the same order (a name kept where it was, one new after those before it), so that what is listed in
// the order a world holds it (a save's, a receipt's) is listed as it was. A key of the base deleted makes it whole
// first (its place would otherwise be kept when it is set again).
export class ForkedMap<K, V> implements Iterable<[K, V]> {
  static few = 64;
  private over = new Map<K, V>();
  // The base is this map's own to write while no fork shares it.
  private owns = true;
  // How many keys over holds that the base does not.
  private extra = 0;
  constructor(private base: Map<K, V> = new Map()) {}
  get size(): number { return this.base.size + this.extra; }
  // A map read often is made whole once (a watch's world, read by every rule woken in it); one forked again after a
  // few reads (a rule's world, the next rule's to write) never is.
  static reads = 128;
  private read = 0;
  get(key: K): V | undefined {
    if (this.over.size) {
      if (++this.read > ForkedMap.reads) { this.whole(); return this.base.get(key); }
      const v = this.over.get(key);
      if (v !== undefined || this.over.has(key)) { return v; }
    }
    return this.base.get(key);
  }
  has(key: K): boolean {
    if (this.over.size && ++this.read > ForkedMap.reads) { this.whole(); }
    return (this.over.size > 0 && this.over.has(key)) || this.base.has(key);
  }
  set(key: K, value: V): this {
    if (this.owns) { this.base.set(key, value); return this; }
    if (!this.over.has(key) && !this.base.has(key)) { this.extra++; }
    this.over.set(key, value);
    if (this.over.size > ForkedMap.few) { this.whole(); }
    return this;
  }
  delete(key: K): boolean {
    if (!this.owns && this.base.has(key)) { this.whole(); }
    if (this.owns) { return this.base.delete(key); }
    if (!this.over.delete(key)) { return false; }
    this.extra--;
    return true;
  }
  // A map holding what this one does, sharing it until either is written.
  fork(): ForkedMap<K, V> {
    const next = new ForkedMap<K, V>(this.base);
    this.owns = false; next.owns = false;
    if (this.over.size) { next.over = new Map(this.over); next.extra = this.extra; }
    return next;
  }
  // Its base made its own, with what it wrote since in it, in the order the map copied would hold them.
  private whole() {
    const base = new Map(this.base);
    for (const [k, v] of this.over) { base.set(k, v); }
    this.base = base; this.over = new Map(); this.owns = true; this.extra = 0; this.read = 0;
  }
  entries(): IterableIterator<[K, V]> { return this.over.size ? this.merged() : this.base.entries(); }
  keys(): IterableIterator<K> { return this.over.size ? this.merged(0) : this.base.keys(); }
  values(): IterableIterator<V> { return this.over.size ? this.merged(1) : this.base.values(); }
  // The base's entries with what was written since in their places, then those new since, in the order written.
  // Of the base and what was written as it began (written during it, or made whole meanwhile, it goes on over those).
  private *merged<T>(part?: 0 | 1): IterableIterator<T> {
    const { base, over } = this;
    for (const [k, v] of base) {
      const e: [K, V] = [k, over.has(k) ? over.get(k)! : v];
      yield (part === undefined ? e : e[part]) as T;
    }
    for (const e of over) { if (!base.has(e[0])) { yield (part === undefined ? e : e[part]) as T; } }
  }
  [Symbol.iterator](): IterableIterator<[K, V]> { return this.entries(); }
}
