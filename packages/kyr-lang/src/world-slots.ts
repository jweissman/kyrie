import type { Call } from './module';
import { ForkedMap } from './forked-map';
import { World } from './world';
import type { WorldNamed } from './world-placing';

// A slot kept with a game: each name it held, and the places among the world's entries of that name of those it held
// and holds still (runs, [from, to)); found again in a world opened from the game (WorldSlots.found), its entries the
// same as those that world holds, as the world that kept it found them (the runtime's JoinOrder, OR-7850).
export type KeptRuns = [number, number][];
export interface KeptSlot { relations: [string, KeptRuns][]; measures: [string, KeptRuns][] }
// An entry of a world (a fact, a measure) by its name and key (WorldSlots.entryOf).
export type KeptEntry = [kind: 'f' | 'm', name: string, key: string];
type Entries = ForkedMap<string, Map<string, unknown>>;

// Where a world given late stands (World.placed) kept with a game and found again: its slot, by what the world kept
// holds still of what the slot held, and an entry placed by its name and key; so that a game opened again (a world
// made ahead, a country kept on disk) places what it takes up as the game never kept does.
export class WorldSlots {
  static kept(slot: World | WorldNamed, now: World): KeptSlot {
    const [names, measures] = slot instanceof World ? World.named(slot) : slot, [is, are] = World.named(now);
    return { relations: this.runsOf(names, is), measures: this.runsOf(measures, are) };
  }
  static found(kept: KeptSlot, now: World): WorldNamed {
    const [names, measures] = World.named(now);
    return [this.slotted(kept.relations, names), this.slotted(kept.measures, measures)] as unknown as WorldNamed;
  }
  // One of a world's own entries (the fact or the measure it holds, itself) by its name and key; and found again.
  static entryOf(world: World, entry: object): KeptEntry | undefined {
    const measure = 'call' in entry, call = (measure ? (entry as { call: Call }).call : entry) as Call;
    let key = this.keys.get(call);
    if (key === undefined) { key = World.key(call); this.keys.set(call, key); }
    const [names, measures] = World.named(world);
    return ((measure ? measures : names) as Entries).get(call.name)?.get(key) === entry
      ? [measure ? 'm' : 'f', call.name, key] : undefined;
  }
  static entry(world: World, [kind, name, key]: KeptEntry): object | undefined {
    const [names, measures] = World.named(world);
    return ((kind === 'm' ? measures : names) as Entries).get(name)?.get(key) as object | undefined;
  }
  private static readonly keys = new WeakMap<Call, string>();
  private static runsOf(slot: Entries | WorldNamed[number], now: Entries | WorldNamed[number]): [string, KeptRuns][] {
    return [...(slot as Entries).entries()].map(([name, there]) =>
      [name, this.runs(there, (now as Entries).get(name))]);
  }
  // Read once for each name's entries as a slot held them and as they stand (a game is kept after every act, and most
  // of its names are not written between): by the two in step while they are the same, the rest by key.
  private static readonly read = new WeakMap<Map<string, unknown>, WeakMap<Map<string, unknown>, KeptRuns>>();
  private static runs(there: Map<string, unknown>, now?: Map<string, unknown>): KeptRuns {
    if (!now?.size) { return []; }
    if (there === now) { return [[0, now.size]]; }
    let of = this.read.get(now);
    const known = of?.get(there);
    if (known) { return known; }
    const runs: KeptRuns = [], held = there.entries();
    let i = 0, step = true;
    for (const [k, v] of now) {
      const was: IteratorResult<[string, unknown]> | undefined = step ? held.next() : undefined;
      step = !!was && !was.done && was.value[0] === k && was.value[1] === v;
      if (step || there.get(k) === v) {
        const last = runs.at(-1);
        if (last?.[1] === i) { last[1]++; } else { runs.push([i, i + 1]); }
      }
      i++;
    }
    if (!of) { of = new WeakMap(); this.read.set(now, of); }
    of.set(there, runs); return runs;
  }
  // The names kept, each with the entries of `now` at its runs (now's own, where they are all of them).
  private static slotted(kept: readonly [string, KeptRuns][], now: Entries | WorldNamed[number]): Entries {
    return new ForkedMap(new Map(kept.map(([name, runs]) => {
      const facts = (now as Entries).get(name), whole = runs.length === 1 && runs[0]![0] === 0
        && runs[0]![1] === facts?.size;
      if (!facts || whole) { return [name, facts ?? new Map<string, unknown>()]; }
      const entries = [...facts.entries()];
      return [name, new Map(runs.flatMap(([from, to]) => entries.slice(from, to)))];
    })));
  }
}
