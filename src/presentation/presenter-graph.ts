import { type Asked, type Kept, KeptReading, ObservationText, type World, WorldMemo, WorldReads } from 'kyr-lang';
import { LineKept } from '../process';
import { KeptParts } from './kept-parts';

// What a node's value was worked out from: its own reads of the world (KeptReading's names, stamps and picks) and the
// nodes it asked, each at the version it was given.
interface Dep { node: PresenterNode<never, unknown>; args: unknown; version: number }
// checked: the last world it held in, or was worked out in. A world is never changed, so what held in it holds for
// every ask of it, and is not checked again (Salsa's verified-at, the world its revision): a search asked some forty
// times a step had checked every node under it each time (OR-9743). Held weakly: an entry keeps no world.
interface Entry<A, T> { args: A; value: T; version: number; kept?: Kept<unknown>; asked?: Asked; deps: Dep[];
  checked?: WeakRef<World> }
// A node being worked out: the nodes it has asked, and the depth of its own reading (WorldReads.depth).
interface Asking { deps: Dep[]; depth: number }

// A node of the presenter graph (OR-8596, the spike; asks/2026-12-14-cqs-switches.md (archived:
// docs-decisions-2026-12-28)): a query of the frame, keyed by what varies (the place, the member, where the company has
// been), its value kept with what it read and the nodes it asked, in the manner of Salsa's derived queries over the
// world's stamped inputs (World's Stamps, KeptReading). - Keyed: a node keeps one value for each key lately asked
// (`lately`), never one slot for every asker. KeptParts keeps
//   one part by its name and tells it apart by `from`, so two askers of the same part with different `from`s put each
//   other out (the known ways: the region's chart and the journeys asked them with two sets of places, and 39 still
//   turns of the golden walk read every known way twice).
// - Validated: a value holds while nothing of the world it read itself has been written (KeptReading.holds) and each
//   node it asked is, checked again (and worked out again if need be), at the version it was given.
// - Early cutoff: a node worked out again to a value equal to the one kept keeps the old value and its version, so a
//   node built on it holds, though what this one read was written.
// - Its reads its own: a node asked directly inside another (no other reading opened between) is worked out apart
//   (WorldReads.apart), its reads never the asker's, who keeps the node's version instead. Asked by anything else (a
//   KeptParts part, a WorldMemo, the screen's revision), the node notes everything under it as read there, so that what
//   keeps by the world's reads alone keeps rightly.
// - Pure: `read` works the value out from the world and the args alone; nothing else may vary under one key. The args
//   are kept with the value, never the world.
// The oracle (PresenterNode.oracle) works every node asked out whole beside the kept one, nothing kept, and throws on a
// difference, as ScreenViews.oracle holds the views.
export class PresenterNode<A, T> {
  static keeping = true;
  static oracle = false;
  // Told of every node worked out, and why where one was kept (a census's or a profile's).
  static told?: (node: string, key: string, why?: string) => void;
  private static readonly asking: Asking[] = [];
  private static versions = 0;
  private readonly kept: LineKept<Entry<A, T>>;
  private readonly by: { key: (args: A) => string; read: (world: World, args: A) => T };
  // A node by its name, how it is worked out, and how its args are said as its key (as JSON, where not said).
  // joins: it is of the ways and what bars them, and is handed on to a module joined from the one it was read of
  // (LineKept).
  constructor(readonly name: string,
    by: { key?: (args: A) => string; read: (world: World, args: A) => T; joins?: true }, private readonly lately = 64) {
    this.by = { key: by.key ?? JSON.stringify, read: by.read }; this.kept = new LineKept(by.joins && 'ways');
  }
  // The node's value for these args, as of this world.
  of(world: World, args: A): T {
    if (!PresenterNode.keeping) { return this.by.read(world, args); }
    const asker = PresenterNode.asking.at(-1), direct = asker?.depth === WorldReads.depth;
    const entry = direct ? this.current(world, args) : WorldReads.apart(() => this.current(world, args)).value;
    if (direct) { asker.deps.push({ node: this as never, args, version: entry.kept ? entry.version : NaN }); }
    else { this.noted(world, entry); }
    if (PresenterNode.oracle) { this.held(world, args, entry.value); }
    return entry.value;
  }
  // The entry for these args, held or worked out again (never noted: see of).
  private current(world: World, args: A): Entry<A, T> {
    const key = this.by.key(args), entries = this.kept.of(world.module);
    const was = entries.get(key);
    if (was?.kept && was.checked?.deref() === world) { return this.keep(entries, key, was); }
    if (was?.kept && WorldReads.apart(() => this.holds(world, was)).value) {
      was.checked = new WeakRef(world);
      return this.keep(entries, key, was);
    }
    PresenterNode.told?.(this.name, key, was && PresenterNode.why(world, was));
    const asking: Asking = { deps: [], depth: -1 };
    PresenterNode.asking.push(asking);
    let now: ReturnType<typeof KeptReading.read<{ value: T; asked?: Asked }>>;
    try {
      now = WorldReads.apart(() => KeptReading.read(world, () => ObservationText.lent(world, () => {
        asking.depth = WorldReads.depth;
        return this.by.read(world, args);
      }))).value;
    } finally { PresenterNode.asking.pop(); }
    const { value, asked } = now.value, same = !!was && PresenterNode.equal(was.value, value);
    const kept = now.kept && asking.deps.every(d => !Number.isNaN(d.version)) ? { kept: now.kept } : {};
    const entry = this.keep(entries, key, { args, value: same ? was.value : value,
      version: same ? was.version : ++PresenterNode.versions, deps: asking.deps, ...kept, ...asked ? { asked } : {} });
    entry.checked = new WeakRef(world);
    return entry;
  }
  // Whether a kept entry holds in this world: its own reads, the names it asked, and every node it asked at the version
  // it was given (each checked, and worked out again where it does not hold: early cutoff).
  private holds(world: World, entry: Entry<A, T>): boolean {
    return KeptReading.holds(world, entry.kept!) && ObservationText.held(world, entry.asked)
      && entry.deps.every(d => d.node.current(world, d.args as never).version === d.version);
  }
  // Everything an entry read, noted in the reading under way: its own reads and those of every node under it. Once in
  // each reading, by when it was last checked, which is another for another world: a screen asks one search some fifty
  // times, and each ask had gone through every node under it to note again what was noted (OR-12621).
  private noted(world: World, entry: Entry<A, T>): void {
    if (entry.checked?.deref() === world && !WorldReads.fresh(entry.checked)) { return; }
    if (!entry.kept) { WorldReads.all(); return; }
    WorldReads.note(entry.kept.reads, entry.kept.picks);
    ObservationText.held(world, entry.asked);
    for (const d of entry.deps) {
      const under = d.node.kept.of(world.module).get(d.node.by.key(d.args as never));
      if (under) { d.node.noted(world, under); } else { WorldReads.all(); }
    }
  }
  // Why a kept entry did not hold: none kept, the names of the world it read written since, or a node it asked.
  private static why(world: World, entry: Entry<unknown, unknown>): string {
    if (!entry.kept) { return 'none kept'; }
    const written = entry.kept.reads.filter((name, i) => world.stamp(name) !== entry.kept!.stamped[i + 1]);
    return written.length ? `written ${written.join(' ')}` : 'a node asked';
  }
  private keep(entries: Map<string, Entry<A, T>>, key: string, entry: Entry<A, T>): Entry<A, T> {
    entries.delete(key); entries.set(key, entry);
    if (entries.size > this.lately) { entries.delete(entries.keys().next().value!); }
    return entry;
  }
  // The node kept is the node worked out whole, nothing kept anywhere (see oracle).
  private held(world: World, args: A, value: T): void {
    const keeping = PresenterNode.keeping, parts = KeptParts.keeping, carrying = WorldMemo.carrying;
    PresenterNode.keeping = false; PresenterNode.oracle = false; KeptParts.keeping = false; WorldMemo.carrying = false;
    try {
      // Apart: what the whole reads is none of the asker's (a node asking this one would read it as its own).
      const whole = WorldReads.apart(() => this.by.read(world, args)).value;
      if (!PresenterNode.equal(value, whole)) {
        const key = this.by.key(args).slice(0, 120);
        throw new Error(`the ${this.name} node kept is not the node worked out whole (${key})`);
      }
    } finally {
      PresenterNode.keeping = keeping; PresenterNode.oracle = true;
      KeptParts.keeping = parts; WorldMemo.carrying = carrying;
    }
  }
  // Two values alike: the same, or plain data of the same shape and the same leaves (arrays, maps, sets and objects).
  static equal(a: unknown, b: unknown): boolean {
    if (a === b) { return true; }
    if (typeof a !== 'object' || typeof b !== 'object' || a === null || b === null
      || Object.getPrototypeOf(a) !== Object.getPrototypeOf(b)) { return Number.isNaN(a) && Number.isNaN(b); }
    if (a instanceof Map || a instanceof Set) {
      const [x, y] = [[...a as Map<unknown, unknown>], [...b as Map<unknown, unknown>]];
      return x.length === y.length && x.every((e, i) => this.equal(e, y[i]));
    }
    const [x, y] = [Object.keys(a), Object.keys(b)];
    return x.length === y.length && x.every(k => Object.hasOwn(b, k)
      && this.equal((a as Record<string, unknown>)[k], (b as Record<string, unknown>)[k]));
  }
}
