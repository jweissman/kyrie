import { ForkedMap } from './forked-map';
import { SharedFacts } from './shared-facts';

// A world's stamps: for each relation or measure name, the stamp of the last write to it, globally unique (so views
// derived from some names can tell whether those names changed between two worlds of one line); and for each name and
// first argument, the stamp of the last write to a fact or measure of that name whose first argument is that one
// (OR-1438); and the same by its second argument (OR-1436). A rule held idle on a part that asks of one thing
// (state(bell, rung), at(party, ?p), patience(boar)) is held to that thing's stamp, not its relation's, which every
// write of the relation moves: the weather's state, set every few watches, had woken every rule held on any thing's
// state, and every resident walking about every rule held on where the company is. One that asks who is at one place
// (at(?c, green)) is held to the place's stamp as a second argument: the keepers' remarks on coming to a room, some
// three hundred rules, had each been woken by anyone walking anywhere. These are the keys of KeyedReads, the one
// vocabulary of what a reading depends on. Shared with the world forked from it until either writes a name
// (copy-on-write, as World's facts are).
export class Stamps {
  // What sets a key's name apart from its argument: a first argument's, a second's.
  static readonly mark = '\u0000';
  static readonly second = '\u0001';
  private static writes = 0;
  private names = new ForkedMap<string, number>();
  // By first argument, and by second.
  private by: [ForkedMap<string, Map<string, number>>, ForkedMap<string, Map<string, number>>] =
    [new ForkedMap(), new ForkedMap()];
  private owned: [Set<string>, Set<string>] = [new Set(), new Set()];
  // The names written since an earlier stamps of the line (by its serial), while they are few: what two stamps of the
  // line hold differently is read off those (written), not off every name each holds (a watch's rules had compared
  // all of a country's 164 names after every rule that fired, to find the two it wrote: ReadDependents.asleep).
  // How many names written since it the earlier stamps is kept to (a spec's own, to make it say so often).
  static few = 64;
  private static serials = 0;
  private readonly serial = ++Stamps.serials;
  private since: { from: number; names: Set<string> } = { from: this.serial, names: new Set() };
  // A name's stamp for one first argument, as a key (see stamp); or for one second argument.
  static key(name: string, arg: string, at: 0 | 1 = 0): string {
    return `${name}${at ? Stamps.second : Stamps.mark}${arg}`;
  }
  // Whether a key is of this first argument, whatever name it is asked of.
  static of(key: string, arg: string): boolean { return key.endsWith(`${Stamps.mark}${arg}`); }
  fork(): Stamps {
    const next = new Stamps();
    next.names = this.names.fork(); next.by = [this.by[0].fork(), this.by[1].fork()];
    next.since = this.since.names.size < Stamps.few ? { from: this.since.from, names: new Set(this.since.names) }
      : { from: this.serial, names: new Set() };
    return next;
  }
  // A name's stamp, or a name's for one first or second argument (a key).
  stamp(key: string): number {
    const first = key.indexOf(Stamps.mark);
    if (first >= 0) { return this.of(key.slice(0, first), key.slice(first + 1), 0); }
    const second = key.indexOf(Stamps.second);
    return second < 0 ? this.names.get(key) ?? 0 : this.of(key.slice(0, second), key.slice(second + 1), 1);
  }
  // The same, its name and argument already apart (a reader that asks often: ReadDependents).
  of(name: string, arg?: string, at: 0 | 1 = 0): number {
    return arg === undefined ? this.names.get(name) ?? 0 : this.by[at].get(name)?.get(arg) ?? 0;
  }
  // A write to a name, of a fact or measure with these arguments: its first and its second are stamped.
  write(name: string, args: readonly string[]) {
    const stamp = ++Stamps.writes;
    this.names.set(name, stamp); this.since.names.add(name);
    if (args[0] !== undefined) { this.argument(name, args[0], stamp, 0); }
    if (args[1] !== undefined) { this.argument(name, args[1], stamp, 1); }
  }
  // A write's stamp given to the first and second arguments of the facts it displaces (by their keys, among a
  // relation's facts): a thing gone from one place to another is gone from the place it left.
  displaced(name: string, facts: ReadonlyMap<string, { args: readonly string[] }>, keys: string[]): string[] {
    for (const k of keys) {
      const args = facts.get(k)?.args, stamp = this.names.get(name)!;
      if (args?.[0] !== undefined) { this.argument(name, args[0], stamp, 0); }
      if (args?.[1] !== undefined) { this.argument(name, args[1], stamp, 1); }
    }
    return keys;
  }
  // Whether these names' stamps are these (each after the line's, which the world asks).
  agree(names: readonly string[], stamped: readonly number[]): boolean {
    for (let i = 0; i < names.length; i++) { if (this.stamp(names[i]!) !== stamped[i + 1]) { return false; } }
    return true;
  }
  // The names written in one and not the other, or written since (both: those the other holds and this does not
  // too), in no order to count on: of two stamps one of which is the other's earlier one, or both of one earlier one,
  // read off the names written since it; else off every name.
  written(from: Stamps, both = false): string[] {
    const a = this.since, b = from.since;
    const names = a.from === from.serial ? [a.names] : b.from === this.serial ? [b.names]
      : a.from === b.from ? [a.names, b.names] : undefined;
    if (names) {
      // Read off the sets as they are, each name once (no union of both made first).
      const out: string[] = [];
      for (const [k, set] of names.entries()) {
        for (const n of set) {
          if (k && names[0]!.has(n)) { continue; }
          const mine = this.names.get(n);
          if (mine !== undefined ? from.names.get(n) !== mine : both && from.names.has(n)) { out.push(n); }
        }
      }
      return out;
    }
    const out = [...this.names].filter(([n, s]) => from.names.get(n) !== s).map(([n]) => n);
    return both ? [...new Set([...out, ...[...from.names.keys()].filter(n => !this.names.has(n))])] : out;
  }
  private argument(name: string, arg: string, stamp: number, at: 0 | 1) {
    const by = this.by[at], owned = this.owned[at];
    let own = by.get(name);
    // Shared with the stamps it was forked from, its own writes apart (SharedFacts, OR-8437): copied whole, a move
    // in a world of 300,000 places had copied every one of their stamps.
    if (!owned.has(name)) { own = SharedFacts.of(own); by.set(name, own); owned.add(name); }
    own!.set(arg, stamp);
  }
}
