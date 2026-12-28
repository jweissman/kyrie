import { WorldSlots, type KeptEntry, type Module, type World } from 'kyr-lang';
import { KeptJoins, type KeptJoinOrder } from './kept-joins';

type Placed = Omit<KeptJoinOrder, 'slots'>;

// What the modules taken up placed, as it is kept with a game after every act: each entry of the world by its name and
// key, each of a list of no keys by its place in it. Read again only of the names written since it was last kept, and
// of the lists where they are others; a new life places some twenty thousand, and each had been named anew at every
// keep, thirty to forty milliseconds of the engine's a press had waited behind (OR-12924). Held while the slots are as
// they are (SlotsRead): what is placed changes only as one is taken up.
export class PlacedRead {
  private readonly ranks: [string, number][] = [];
  private readonly entries: { of: object; rank: number; entry?: KeptEntry }[] = [];
  private readonly named = new Map<string, { at: Map<object, number>; held?: ReadonlyMap<string, object> }>();
  private lists: (readonly unknown[])[] = [];
  private places = new Map<unknown, [string, number]>();
  private last?: Placed;
  // top: what was placed after every slot still held is never read again (JoinOrder.earlier).
  constructor(ranks: ReadonlyMap<unknown, number>, top: number) {
    for (const [k, rank] of ranks) {
      if (rank >= top) { continue; }
      if (typeof k === 'string') { this.ranks.push([k, rank]); } else { this.entered(k as object, rank); }
    }
  }
  private entered(of: object, rank: number) {
    const name = WorldSlots.nameOf(of), i = this.entries.push({ of, rank }) - 1;
    if (name === undefined) { return; }
    const rows = this.named.get(name) ?? { at: new Map<object, number>() };
    rows.at.set(of, i); this.named.set(name, rows);
  }
  kept(world: World, module: Module): Placed {
    const written = this.written(world), moved = this.moved(module);
    if (this.last && !written && !moved) { return this.last; }
    const out: Placed = { ranks: this.ranks, entries: [], listed: [] };
    for (const { of, rank, entry } of this.entries) {
      const at = entry ? undefined : this.places.get(of);
      if (entry) { out.entries.push([entry, rank]); } else if (at) { out.listed.push([...at, rank]); }
    }
    this.last = out; return out;
  }
  // The names written since, each one's entries found among those the world holds of it now.
  private written(world: World): boolean {
    let any = false;
    for (const [name, rows] of this.named) {
      const held = WorldSlots.entriesOf(world, name);
      if (this.last && held === rows.held) { continue; }
      any = true; rows.held = held;
      for (const i of rows.at.values()) { this.entries[i]!.entry = undefined; }
      for (const [key, x] of held ?? []) {
        const i = rows.at.get(x);
        if (i !== undefined) { this.entries[i]!.entry = WorldSlots.entryAt(name, key); }
      }
    }
    return any;
  }
  // Where each stands in the module's lists of no keys, the last of them where it stands twice.
  private moved(module: Module): boolean {
    const names = ['initial', 'semantic'], lists = names.map(list => KeptJoins.read(module, list));
    if (this.last && lists.every((list, i) => list === this.lists[i])) { return false; }
    const of = new Set<unknown>(this.entries.map(e => e.of));
    this.lists = lists; this.places = new Map();
    lists.forEach((list, n) => {
      list.forEach((x, i) => { if (of.has(x)) { this.places.set(x, [names[n]!, i]); } });
    });
    return true;
  }
}
