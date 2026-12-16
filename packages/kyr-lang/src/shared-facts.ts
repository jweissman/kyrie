// One relation's facts in a world, by key, shared with the world it was forked from until written, and written without
// copying what it shares (OR-8437). A world copied a relation's whole map on its first write to it since a fork: a
// move asserts `at`, and with 300,000 facts of `at` a move cost 3.9 ms, the cost of a move scaling with the relation
// it writes where it should be flat (OR-8443's benchmark). Here a fork shares what its parent holds (base, never
// written once shared) and keeps its own writes apart: what it sets (over) and which of the base's keys it deleted
// (gone). It reads and iterates exactly as the map copied and written would: a key set again keeps its place, a key
// deleted and set again goes last, new keys after those before them, so that what is listed in the order a world
// holds it (a save's, a receipt's) is listed as it was. Made whole again (its base its own) only once its own writes
// are many beside what it shares, so a write costs a constant amortized share of a copy, never a copy.
export class SharedFacts<V> implements Map<string, V> {
  // Its own writes beside what it shares, past which it is made whole: a share of the base, and at least a few.
  static few = 64;
  static share = 4;
  private over = new Map<string, V>();
  private readonly gone = new Set<string>();
  // The base is this map's own to write while no fork shares it.
  private owns = true;
  // How many keys it holds that the base, as shared, does not hold where it stands: new keys, and base keys deleted
  // and set again (which are listed last); less the base keys deleted and not set again.
  private extra = 0;
  constructor(private base: Map<string, V> = new Map()) {}
  // A map shared with the one it is forked from (a plain map, a world built otherwise, copied once into one).
  static of<V>(from: Map<string, V> | undefined): Map<string, V> {
    return from instanceof SharedFacts ? from.fork() : new SharedFacts(new Map(from ?? []));
  }
  get size(): number { return this.base.size + this.extra; }
  get [Symbol.toStringTag](): string { return 'SharedFacts'; }
  get(key: string): V | undefined {
    if (this.owns) { return this.base.get(key); }
    const v = this.over.get(key);
    if (v !== undefined || this.over.has(key)) { return v; }
    return this.gone.has(key) ? undefined : this.base.get(key);
  }
  has(key: string): boolean {
    if (this.owns) { return this.base.has(key); }
    return this.over.has(key) || (!this.gone.has(key) && this.base.has(key));
  }
  set(key: string, value: V): this {
    if (this.owns) { this.base.set(key, value); return this; }
    // A key not held at all, as the map copied would hold it, is one more (a new key, or a base key deleted).
    if (!this.has(key)) { this.extra++; }
    this.over.set(key, value);
    this.compact();
    return this;
  }
  delete(key: string): boolean {
    if (this.owns) { return this.base.delete(key); }
    if (!this.has(key)) { return false; }
    this.over.delete(key);
    if (this.base.has(key)) { this.gone.add(key); }
    this.extra--;
    this.compact();
    return true;
  }
  getOrInsert(key: string, value: V): V {
    if (!this.has(key)) { this.set(key, value); }
    return this.get(key)!;
  }
  getOrInsertComputed(key: string, compute: (key: string) => V): V {
    if (!this.has(key)) { this.set(key, compute(key)); }
    return this.get(key)!;
  }
  clear(): void { this.base = new Map(); this.over = new Map(); this.gone.clear(); this.owns = true; this.extra = 0; }
  // A map holding what this one does, sharing it until either is written: its own writes copied (they are few).
  fork(): SharedFacts<V> {
    const next = new SharedFacts<V>(this.base);
    this.owns = false; next.owns = false;
    if (this.over.size || this.gone.size) {
      next.over = new Map(this.over);
      for (const k of this.gone) { next.gone.add(k); }
      next.extra = this.extra;
    }
    return next;
  }
  *entries(): MapIterator<[string, V]> {
    if (this.owns) { yield* this.base.entries(); return; }
    // The base's keys where they stand (written over, or kept), then the keys it did not hold where it stands.
    for (const [k, v] of this.base) {
      if (this.gone.has(k)) { continue; }
      yield [k, this.over.has(k) ? this.over.get(k)! : v];
    }
    for (const [k, v] of this.over) {
      if (!this.base.has(k) || this.gone.has(k)) { yield [k, v]; }
    }
  }
  // The keys whose values here may differ from another map's (undefined where the two share no base): what either
  // wrote over it, and what the other deleted of it. A shared base is never written, so every other key holds the
  // base's value in both (OR-9363: a world's facts placed by what was written since, not by every fact's value).
  written(other: Map<string, V> | undefined): ReadonlySet<string> | undefined {
    if (!(other instanceof SharedFacts) || this.owns || other.owns || this.base !== other.base) { return undefined; }
    return new Set([...this.over.keys(), ...other.over.keys(), ...other.gone]);
  }
  // Its entries as entries() lists them, made at once (read whole: World.placed, OR-9363).
  list(): [string, V][] {
    if (this.owns) { return [...this.base]; }
    const out: [string, V][] = [], over = this.over.size ? this.over : undefined;
    const gone = this.gone.size ? this.gone : undefined;
    for (const [k, v] of this.base) {
      if (gone?.has(k)) { continue; }
      out.push([k, over?.has(k) ? over.get(k)! : v]);
    }
    if (over) { for (const [k, v] of over) { if (!this.base.has(k) || gone?.has(k)) { out.push([k, v]); } } }
    return out;
  }
  *keys(): MapIterator<string> { for (const [k] of this.entries()) { yield k; } }
  *values(): MapIterator<V> { for (const [, v] of this.entries()) { yield v; } }
  [Symbol.iterator](): MapIterator<[string, V]> { return this.entries(); }
  forEach(each: (value: V, key: string, map: Map<string, V>) => void, self?: unknown): void {
    for (const [k, v] of this.entries()) { each.call(self, v, k, this); }
  }
  // Made whole once its own writes are many beside what it shares: each write a constant share of one copy.
  private compact() {
    if (this.over.size + this.gone.size <= Math.max(SharedFacts.few, this.base.size / SharedFacts.share)) { return; }
    this.base = new Map(this.entries());
    this.over = new Map(); this.gone.clear(); this.owns = true; this.extra = 0;
  }
}
