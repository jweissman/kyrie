import { Caches, KeptReading, type Kept, type Module, WorldReads } from 'kyr-lang';
import type { Creature } from '../creature';
import { Equality } from '../equality';
import type { Campaign } from './campaign';

// What a reading read of a campaign's readout beyond its world, each part by its stamp (the presenter graph's first
// prerequisite, presenter-graph-2026-12-15.md: `campaign.readout` reads everything, WorldReads.all(), so nothing that
// asks it could be kept). The creatures and the inhabitants are stamped as the world's names are, by what changes
// whenever they do:
// - a creature, by its record: a record is replaced whenever it changes, never changed where it lies (CreatureStore),
//   so the record read is the creature's stamp, and one gone is none;
// - every creature, by the list of them, made again at every change to any (CreatureStore.live);
// - a group's inhabitants, by its list, replaced whenever who is in it changes (Membership, the installs);
// - the planners' waiting, which they change where it lies (Agency.plan), by its words.
// A campaign forked copies its records and its lists, so that a reading kept in one holds in no copy: it is read again
// there, never wrongly kept. A part asked with no keeper of these under way, or asked within some other reading opened
// inside one, is read as everything is (WorldReads.all), as readout reads it.
type Part = 'creature' | 'creatures' | 'inhabitants' | 'waiting';
interface Read { part: Part; id: string; stamp: unknown }
interface Open { reads: Map<string, Read>; depth: number }
export interface ReadoutKept<T> { world: Kept<T>; readout: Read[] }

export class ReadoutReads {
  static keeping = true;
  // Every reading held is also worked out whole, with nothing kept, and a difference thrown (as ScreenViews.oracle and
  // PresenterNode.oracle hold theirs).
  static oracle = false;
  // How many were held, and how many worked out (for a census, a spec).
  static readonly counted = { held: 0, workedOut: 0 };
  private static readonly open: Open[] = [];
  // Each reading kept by its key, with the module it was read of (a reading of another module's world is none), in
  // the caches' one budget (OR-7971): the lately asked kept, eight at most. A reading's value is a place's whole view,
  // far more than its weight says; 256 had held a walk's every place (OR-8641).
  private static readonly kept = Caches.make<string, { module: Module; kept: ReadoutKept<unknown> }>({
    name: 'readout readings', layer: 'runtime', scope: 'process', weigh: this.weighed, most: 8 });
  // A kept reading's weight: its names, stamps and parts, a few hundred bytes (its value is the frame's own).
  private static weighed(this: void): number { return 512; }
  // The module the readings kept were read of.
  private static of?: WeakRef<Module>;
  // The creatures by id, for the list of them last indexed (one list for a store's revision: CreatureStore.live).
  private static indexed?: { all: readonly Creature[]; by: Map<string, Creature> };

  // A creature as it stands now (the readout's own record: never change it), read by its stamp.
  static creature(campaign: Campaign, id: string): Creature | undefined {
    const record = this.index(this.readout(campaign).creatures).get(id);
    this.saw({ part: 'creature', id, stamp: record });
    return record;
  }
  // Every creature, read by the list of them (any change to any is a change to it).
  static creatures(campaign: Campaign): readonly Creature[] {
    const all = this.readout(campaign).creatures;
    this.saw({ part: 'creatures', id: '', stamp: all });
    return all;
  }
  // Who is of a group, by its list.
  static inhabitants(campaign: Campaign, group: string): readonly string[] | undefined {
    const ids = this.readout(campaign).inhabitants[group];
    this.saw({ part: 'inhabitants', id: group, stamp: ids });
    return ids;
  }
  // The planners' waiting (see Agency.explain), by its words.
  static waiting(campaign: Campaign): Readonly<Record<string, number>> | undefined {
    const waiting = this.readout(campaign).waiting;
    this.saw({ part: 'waiting', id: '', stamp: JSON.stringify(waiting ?? {}) });
    return waiting;
  }

  // A reading of the world and the readout kept for this campaign's module and key, while nothing it read of either has
  // been written (KeptReading.holds, and each part's stamp the same): the value kept, else read afresh.
  static memo<T>(campaign: Campaign, key: string, read: () => T): T {
    if (!this.keeping) { return read(); }
    const module = campaign.world.module;
    // Read of another module now (an install, a placement taken up): every reading kept is let go, since none can hold
    // again, and each held the module it was read of (the experience gate's walk had kept 47 MB more over its 57 turns,
    // eight readings of old modules: OR-8821).
    if (module !== this.of?.deref()) { this.kept.clear(); this.of = new WeakRef(module); }
    const had = this.kept.get(key);
    const was = had?.module === module ? had.kept as ReadoutKept<T> : undefined;
    if (was && this.holds(campaign, was)) {
      this.counted.held++;
      if (this.oracle) { this.whole(key, was.world.value, read); }
      return was.world.value;
    }
    this.counted.workedOut++;
    const now = this.read(campaign, read);
    if (now.kept) { this.kept.set(key, { module, kept: now.kept }); } else { this.kept.delete(key); }
    return now.value;
  }
  // A reading done afresh, with what it read of the readout; kept where it read the world by name (none where it read
  // everything). What it read of the world is noted in the reading it was within (KeptReading.read), and so is what
  // it read of the readout (saw).
  static read<T>(campaign: Campaign, read: () => T): { value: T; kept?: ReadoutKept<T> } {
    const open: Open = { reads: new Map(), depth: WorldReads.depth + 1 };
    this.open.push(open);
    let now: { value: T; kept?: Kept<T> };
    try { now = KeptReading.read(campaign.world, read); } finally { this.open.pop(); }
    const readout = [...open.reads.values()];
    for (const r of readout) { this.saw(r); }
    return { value: now.value, ...now.kept ? { kept: { world: now.kept, readout } } : {} };
  }
  // Whether a reading kept holds now: each part of the readout the same as it read it, and what it read of the world
  // (KeptReading.holds, which notes it where it holds); each part noted in turn.
  static holds<T>(campaign: Campaign, kept: ReadoutKept<T>): boolean {
    if (!kept.readout.every(r => this.now(campaign, r) === r.stamp)) { return false; }
    if (!KeptReading.holds(campaign.world, kept.world)) { return false; }
    for (const r of kept.readout) { this.saw(r); }
    return true;
  }
  // A part's stamp as it is now.
  private static now(campaign: Campaign, r: Read): unknown {
    const readout = this.readout(campaign);
    return r.part === 'creature' ? this.index(readout.creatures).get(r.id) : r.part === 'creatures' ? readout.creatures
      : r.part === 'inhabitants' ? readout.inhabitants[r.id] : JSON.stringify(readout.waiting ?? {});
  }
  // A part read: noted in the keeper under way, where the reading open is its own; else read as everything is.
  private static saw(r: Read): void {
    const open = this.open.at(-1);
    if (open && open.depth === WorldReads.depth) { open.reads.set(`${r.part}\u0000${r.id}`, r); return; }
    WorldReads.all();
  }
  // The readout, its reading of everything noted nowhere: what of it is read is noted by its part (saw).
  private static readout(campaign: Campaign): Campaign['readout'] { return WorldReads.apart(() => campaign.readout).value; }
  private static index(all: readonly Creature[]): Map<string, Creature> {
    if (this.indexed?.all !== all) { this.indexed = { all, by: new Map(all.map(c => [c.id, c])) }; }
    return this.indexed.by;
  }
  // The oracle: the reading worked out whole, nothing kept, beside the value held.
  private static whole<T>(key: string, held: T, read: () => T): void {
    const keeping = this.keeping;
    this.keeping = false;
    try {
      const fresh = WorldReads.apart(read).value;
      if (!Equality.deep(fresh, held)) { throw new Error(`ReadoutReads: ${key} held a value that differs from the whole`); }
    } finally { this.keeping = keeping; }
  }
}
