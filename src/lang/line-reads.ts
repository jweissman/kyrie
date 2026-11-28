import { KeyedReads } from './keyed-reads';
import type { World } from './world';

// One key filed on, apart (its place and thing, none for a whole name), those filed on it, and its stamp in the world
// the line last settled in.
interface Filed<T> { at?: 0 | 1; arg?: string; on: Set<T>; stamp: number }
// Whatever is worked out together from one world to the next of a line, filed by the keys each read (KeyedReads),
// and all of it brought up to each world it is asked in together (settled): an actor's groundings, every schema of
// which is either passed over (none of its keys written since) or worked out again in each world (KeptGroundings).
// The other index of the one vocabulary beside ReadDependents, whose dependents are each filed at their own stamps (a
// rule held idle in one world of a watch is asked again in a later one only if woken): here one set of stamps is kept,
// the line's, and a dependent that holds again after a write it was woken by costs nothing to file again (OR-1700:
// filed again at its own stamps, two thousand kept groundings after every act had cost more than grounding). A
// relation none of whose names was written is passed over whole, by its own stamp; one written is read key by key,
// each key held apart as it was filed, so that reading it parses nothing.
export class LineReads<T> {
  // name → key → what is filed on it; each dependent's keys; the line's stamp for each name.
  private readonly byName = new Map<string, Map<string, Filed<T>>>();
  private readonly keysOf = new Map<T, readonly string[]>();
  private readonly names = new Map<string, number>();
  // What was found written when it was last asked what was woken, brought up to that world when it settles.
  private written: [string, number][] = [];
  private stamped: [Filed<T>, number][] = [];
  // A dependent worked out in this world on these keys (none: asked again every time; see free).
  file(dependent: T, keys: readonly string[], world: World) {
    const was = this.keysOf.get(dependent);
    if (was === keys) { return; }
    if (was) { this.free(dependent); }
    this.keysOf.set(dependent, keys);
    for (const key of keys) {
      const { name, at, arg } = KeyedReads.apart(key);
      let byKey = this.byName.get(name);
      if (!byKey) { byKey = new Map(); this.byName.set(name, byKey); this.names.set(name, world.stamping.of(name)); }
      let filed = byKey.get(key);
      if (!filed) {
        filed = { at, arg, on: new Set(), stamp: world.stamping.of(name, arg, at) };
        byKey.set(key, filed);
      }
      filed.on.add(dependent);
    }
  }
  free(dependent: T) {
    const keys = this.keysOf.get(dependent);
    if (!keys) { return; }
    this.keysOf.delete(dependent);
    for (const key of keys) {
      const name = KeyedReads.named(key), byKey = this.byName.get(name)!, filed = byKey.get(key)!;
      filed.on.delete(dependent);
      if (filed.on.size) { continue; }
      byKey.delete(key);
      if (!byKey.size) { this.byName.delete(name); this.names.delete(name); }
    }
  }
  // Those filed on a key written since the world it last settled in (a world of its line); a dependent filed on
  // nothing is asleep for good, one never filed is never asleep (see sleeps).
  woken(world: World): Set<T> {
    const woken = new Set<T>();
    this.written = []; this.stamped = [];
    for (const [name, byKey] of this.byName) {
      const now = world.stamping.of(name);
      if (now === this.names.get(name)) { continue; }
      this.written.push([name, now]);
      for (const filed of byKey.values()) {
        const stamp = filed.at === undefined ? now : world.stamping.of(name, filed.arg, filed.at);
        if (stamp === filed.stamp) { continue; }
        this.stamped.push([filed, stamp]);
        for (const d of filed.on) { woken.add(d); }
      }
    }
    return woken;
  }
  sleeps(woken: ReadonlySet<T>, dependent: T): boolean { return this.keysOf.has(dependent) && !woken.has(dependent); }
  // Every dependent woken worked out again in the world it was asked in, or freed: the line's stamps are that world's.
  settle() {
    for (const [name, now] of this.written) { if (this.names.has(name)) { this.names.set(name, now); } }
    for (const [filed, stamp] of this.stamped) { filed.stamp = stamp; }
    this.written = []; this.stamped = [];
  }
  // What a dependent is filed on, and which of those keys were written since the line last settled.
  why(dependent: T, world: World): { keys: readonly string[]; woken: string[]; line: boolean } | undefined {
    const keys = this.keysOf.get(dependent);
    if (!keys) { return undefined; }
    const woken = keys.filter(k => {
      const filed = this.byName.get(KeyedReads.named(k))?.get(k);
      return filed && world.stamp(k) !== filed.stamp;
    });
    return { keys, line: true, woken };
  }
}
