import { KeyedReads } from './keyed-reads';
import type { World } from './world';

// Of a world: its line, and the dependents filed in it that a key stamped since has woken.
// fresh: those it woke in the world it was read of that were not woken in the one it was last read of (where this is a
// later world of the same line), for a reader that keeps what it found then (CampaignTick's pass); n numbers each
// reading, and after is the one fresh is counted from.
export interface Asleep<T> { line: number; woken: Set<T>; world: World; n: number; fresh?: { after: number; of: T[] } }
interface Filed { line: number; keys: readonly string[]; stamps: number[] }
// The dependents filed on one relation or measure: under its name alone (''), or under one thing it is asked of at
// its first or second place (the key's mark and the thing), each by the stamp it was filed at; and the least and
// greatest of the name's own stamps when they were filed (since, until): where those are one and the world's stamp
// for the name is it, every one of them was filed at the write the world holds, and none is woken, so that a world
// is read by the names written, not by every key something is filed on (OR-1438). A stamp is one write's anywhere,
// so a world of another branch of the line (the world put back as it was when a command failed in its watches) is
// never taken for one that wrote nothing.
interface Group<T> { since: number; until: number; byArg: Map<string, Map<number, Set<T>>> }
// Whatever was worked out from what it read, filed by the keys it read (KeyedReads), each with its stamp in the world
// it was worked out in: the world's rules held idle (RuleWakes), the schemas an actor's groundings keep
// (KeptGroundings). A world's change set wakes only those filed on a key it stamped since: which are awake is read
// off the names written since, not off the dependents, so that a watch of a thousand rules idle, or an act after
// which two thousand schemas are kept, reads only what was written (AX-10, OR-91). The full computation is the oracle:
// each dependent left asleep is what working it out again would give (KeyedReads' users, under their afresh and
// oracle modes).
export class ReadDependents<T> {
  // line → name → (mark and thing, or '' for the whole name) → stamp → the dependents filed under it.
  private readonly lines = new Map<number, Map<string, Group<T>>>();
  private readonly filed = new Map<T, Filed>();
  // Kept where its owner asks (tracked): the dependents it was told of that are filed nowhere (freed, or known and
  // never filed), and how many are filed in each line, so that those not asleep in a world are read off these and the
  // woken, not off every dependent (see awake). A rule's pass had asked two hundred rules asleep for each it solved.
  private readonly loose?: Set<T>;
  private readonly counted?: Map<number, number>;
  constructor(tracked = false) {
    if (tracked) { this.loose = new Set(); this.counted = new Map(); }
  }
  // A dependent worked out on these keys, at these stamps (World.stamped: the line first), in this world.
  // One that reads nothing (an Ending when false) is asleep for good: filed, and under no key, so no line is kept for
  // it alone (a line left empty by every other one freed had been deleted under it, and freeing it then threw: the
  // author's path's Wellspring, its first step's rules stopped by 'byName.size').
  file(dependent: T, keys: readonly string[], stamped: readonly number[], world: World) {
    const was = this.filed.get(dependent), line = stamped[0]!;
    if (was?.line === line && ReadDependents.same(was.keys, keys)) {
      this.moved(dependent, was, stamped, world); return;
    }
    this.free(dependent);
    const filed = { line, keys, stamps: stamped.slice(1) };
    this.filed.set(dependent, filed); this.noted(dependent, world);
    if (this.counted) { this.loose!.delete(dependent); this.counted.set(line, (this.counted.get(line) ?? 0) + 1); }
    if (!keys.length) { return; }
    let byName = this.lines.get(line);
    if (!byName) { byName = new Map(); this.lines.set(line, byName); }
    for (const [i, key] of keys.entries()) {
      const [name, arg] = ReadDependents.apart(key), now = world.stamping.of(name);
      let group = byName.get(name);
      if (!group) { group = { since: now, until: now, byArg: new Map() }; byName.set(name, group); }
      group.since = Math.min(group.since, now); group.until = Math.max(group.until, now);
      let byStamp = group.byArg.get(arg);
      if (!byStamp) { byStamp = new Map(); group.byArg.set(arg, byStamp); }
      const stamp = filed.stamps[i]!, at = byStamp.get(stamp);
      if (at) { at.add(dependent); } else { byStamp.set(stamp, new Set([dependent])); }
    }
  }
  // One filed again on the keys it was filed on, in the same line: moved only under those of its keys written since
  // (a grounding woken by one key of the forty it read, and found to hold: OR-1700's kept groundings, refiled whole
  // after every act, had cost more than grounding).
  private moved(dependent: T, was: Filed, stamped: readonly number[], world: World) {
    const byName = this.lines.get(was.line)!, stamps = was.stamps as number[];
    for (const [i, key] of was.keys.entries()) {
      const stamp = stamped[i + 1]!, old = stamps[i]!;
      if (stamp === old) { continue; }
      const [name, arg] = ReadDependents.apart(key), group = byName.get(name)!, byStamp = group.byArg.get(arg)!;
      const at = byStamp.get(old)!;
      at.delete(dependent);
      if (!at.size) { byStamp.delete(old); }
      const now = world.stamping.of(name), into = byStamp.get(stamp);
      group.since = Math.min(group.since, now); group.until = Math.max(group.until, now);
      if (into) { into.add(dependent); } else { byStamp.set(stamp, new Set([dependent])); }
      stamps[i] = stamp;
    }
    this.noted(dependent, world);
  }
  private static same(a: readonly string[], b: readonly string[]): boolean {
    return a === b || (a.length === b.length && a.every((k, i) => k === b[i]));
  }
  private noted(dependent: T, world: World) {
    if (this.last?.world === world) { this.last.woken.delete(dependent); } else { this.last?.woken.add(dependent); }
  }
  // A dependent no longer asleep here: worked out again and found to need asking always, or filed elsewhere.
  free(dependent: T) {
    this.loose?.add(dependent);
    const filed = this.filed.get(dependent);
    if (!filed) { return; }
    this.filed.delete(dependent);
    if (this.counted) { this.counted.set(filed.line, this.counted.get(filed.line)! - 1); }
    if (!filed.keys.length) { return; }
    const byName = this.lines.get(filed.line)!;
    for (const [i, key] of filed.keys.entries()) {
      const [name, arg] = ReadDependents.apart(key), group = byName.get(name)!, byStamp = group.byArg.get(arg)!;
      const stamp = filed.stamps[i]!, at = byStamp.get(stamp)!;
      at.delete(dependent);
      if (!at.size) { byStamp.delete(stamp); }
      if (!byStamp.size) { group.byArg.delete(arg); }
      if (!group.byArg.size) { byName.delete(name); }
    }
    if (!byName.size) { this.lines.delete(filed.line); }
  }
  // What it last said, kept as dependents are filed since: one filed in that world is asleep in it again; one filed
  // in another is counted woken, to be asked again, as it may be.
  private last?: Asleep<T>;
  private read = 0;
  // The dependents asleep still in this world: filed in its line, and no key they are filed on stamped since. A name
  // all of whose dependents were filed at the write this world holds of it is passed over whole; and where it last
  // said what is asleep in a world of this line, only the names that world and this one hold differently are read
  // again, written since in either (a world put back after a failed command is a branch, not a later world:
  // test/command-faults). OR-1438: every watch had read every name every rule is held on, after every rule that fired.
  asleep(world: World): Asleep<T> {
    const line = world.stamped([])[0]!, byName = this.lines.get(line), last = this.last;
    const since = last?.line === line ? world.stamping.written(last.world.stamping, true) : undefined;
    const woken = since ? last!.woken : new Set<T>(), fresh: T[] | undefined = since ? [] : undefined;
    for (const name of since ?? byName?.keys() ?? []) {
      const group = byName?.get(name);
      const now = world.stamping.of(name);
      if (!group || (now === group.since && now === group.until)) { continue; }
      for (const [arg, byStamp] of group.byArg) {
        const now = arg ? world.stamping.of(name, arg.slice(1), arg.charCodeAt(0) as 0 | 1) : world.stamping.of(name);
        for (const [stamp, at] of byStamp) {
          if (stamp === now) { continue; }
          for (const d of at) { if (!woken.has(d)) { woken.add(d); fresh?.push(d); } }
        }
      }
    }
    this.last = { line, woken, world, n: ++this.read, ...fresh && last ? { fresh: { after: last.n, of: fresh } } : {} };
    return this.last;
  }
  // Dependents its owner will ask of: those filed nowhere counted loose (tracked only), so that awake reads them.
  know(dependents: Iterable<T>) {
    if (!this.loose) { return; }
    for (const d of dependents) { if (!this.filed.has(d)) { this.loose.add(d); } }
  }
  // Of the dependents it knows (know, file, free), a superset of those not asleep in a world: those filed nowhere and
  // those woken; none (ask each) where it is not tracked or some are filed in another line than the world's.
  awake(asleep: Asleep<T>): [ReadonlySet<T>, ReadonlySet<T>] | undefined {
    if (!this.counted || (this.counted.get(asleep.line) ?? 0) !== this.filed.size) { return undefined; }
    return [this.loose!, asleep.woken];
  }
  sleeps(asleep: Asleep<T>, dependent: T): boolean {
    return this.filed.get(dependent)?.line === asleep.line && !asleep.woken.has(dependent);
  }
  // What a dependent is filed on and why it would be asked again in this world (its keys stamped since), for whoever
  // asks why it ran or was passed over (the oracle, the reads census): none filed, it is asked every time.
  why(dependent: T, world: World): { keys: readonly string[]; woken: string[]; line: boolean } | undefined {
    const filed = this.filed.get(dependent);
    if (!filed) { return undefined; }
    const line = filed.line === world.stamped([])[0];
    const woken = line ? filed.keys.filter((k, i) => world.stamp(k) !== filed.stamps[i]) : [];
    return { keys: filed.keys, line, woken };
  }
  // A key's name, and its mark with the thing it is asked of ('' for none).
  private static apart(key: string): [string, string] {
    const { name, at, arg } = KeyedReads.apart(key);
    return at === undefined ? [name, ''] : [name, `${String.fromCharCode(at)}${arg}`];
  }
}
