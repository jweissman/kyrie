import type { Call } from './world-definition';
import { ForkedMap } from './forked-map';
import { SharedFacts } from './shared-facts';

// Where what a world was given late stands among what it held (World.placed): a placement held back and taken up
// later (the runtime's PendingPlacements, OR-7850), its facts placed where a world that had them from the first holds
// them, so that what is listed in the order a world holds it (a receipt's, a save's) is listed as it would have been.
// earlier: whether an entry, or a name, was itself placed so for one that comes before the one being placed now.
// placed: told of each entry and name placed now.
export interface Placing {
  earlier(entry: object): boolean; earlierName(name: string): boolean;
  placed(entry: object): void; placedName(name: string): void;
}
type Named<V> = ForkedMap<string, Map<string, V>>;
// A world's facts and measures by name (World.named).
export type WorldNamed = readonly [Named<Call>, Named<{ call: Call; value: number }>];
export class WorldPlacing {
  // A world's names, those `before` held where it held them (a name emptied and written again since stands where it
  // stood: a placement's clock, wound back to catch it up, had moved the watch after every name written since), and
  // with a slot, each name's entries written since `before` set after what `slot` held and holds still (the same
  // entry, never written since) and after what was placed before them (each such name's entries a copy, owned), and
  // the names new since after the names `slot` held. Where nothing moves, the names as they are.
  static names<V extends object>(now: Named<V>, before: Named<V>, owned: Set<string>,
    at?: { slot: Named<V>; placing?: Placing }): Named<V> {
    const wrote = new Set<string>();
    const entries = [...now.entries()].map(([name, facts]): [string, Map<string, V>] => {
      const was = before.get(name), there = at?.slot.get(name), placing = at?.placing;
      if (!at || was === facts) { return [name, facts]; }
      const written = facts instanceof SharedFacts ? facts.written(was) : undefined;
      const order = this.order(facts instanceof SharedFacts ? facts.list() : [...facts.entries()],
        this.isNew.bind(this, was, written),
        ([k, v]) => there?.get(k) === v || !!placing?.earlier(v), ([, v]) => { wrote.add(name); placing?.placed(v); });
      if (!order) { return [name, facts]; }
      owned.add(name);
      return [name, new SharedFacts(new Map(order))];
    });
    // A name is placed that is new, or that this placement writes first of those before it (none had it at the slot)
    // where one after it had written it first.
    const stood = new Map([...before.keys()].map((name, i) => [name, i]));
    const kept = entries.filter(([name]) => stood.has(name)).sort(([a], [b]) => stood.get(a)! - stood.get(b)!);
    const fresh = entries.filter(([name]) => !stood.has(name)), listed = [...kept, ...fresh];
    const order = at ? this.order(listed, ([name]) => !stood.has(name)
      || (wrote.has(name) && !at.slot.has(name) && !at.placing?.earlierName(name)), ([name]) => at.slot.has(name)
      || !!at.placing?.earlierName(name), ([name]) => at.placing?.placedName(name)) : undefined;
    const ordered = order ?? listed;
    const moved = ordered.some(([name, facts], i) => entries[i]![0] !== name || facts !== now.get(name));
    return moved ? new ForkedMap(new Map(ordered)) : now;
  }
  // Whether a name's entry was written since `was` (among what was written over the base both share, where known).
  private static isNew<V>(was: Map<string, V> | undefined, written: ReadonlySet<string> | undefined,
    [k, v]: [string, V]): boolean {
    return (!written || written.has(k)) && was?.get(k) !== v;
  }
  // A list with those that are new set after the first run of those that stand before them, the rest after: undefined
  // where none is new or they stand where they are.
  static order<T>(list: readonly T[], isNew: (x: T) => boolean, before: (x: T) => boolean,
    placed?: (x: T) => void): T[] | undefined {
    const added: T[] = [], kept: T[] = [];
    for (const x of list) { (isNew(x) ? added : kept).push(x); }
    if (!added.length) { return undefined; }
    let at = 0;
    while (at < kept.length && before(kept[at]!)) { at++; }
    for (const x of added) { placed?.(x); }
    const last = at === kept.length && list.slice(-added.length).every((x, i) => x === added[i]);
    return last ? undefined : [...kept.slice(0, at), ...added, ...kept.slice(at)];
  }
}
