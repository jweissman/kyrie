import type { Creature } from './creature';
import type { CreatureStore } from './creature-store';

type Kept = Pick<CreatureStore, 'version' | 'versionOf' | 'ids' | 'has' | 'peek'>;

// One thing read of every creature a world holds (a step's digest: its health, level and experience; whether the clock
// runs on a condition of it), and read again only of those written since (OR-12938). Each command and each watch had
// gone through every body of the country for the one or two it moved: 392 on a1 and 506 on s0, an hour waited.
// Kept by each creature's version (CreatureStore.versionOf), which is one record's for the process, whichever store
// holds it: a copy, a command undone and a page foreseen find what their creatures share with the world last asked
// read already. One world's is kept, the last asked, and nothing of a creature that is not in it.
export class EachCreature<T> {
  private readonly kept = new Map<string, { at: number; of: T }>();
  private asked?: { store: WeakRef<object>; version: number; all: readonly T[] };
  constructor(private readonly read: (creature: Creature) => T) {}
  // Of each, in the order the store keeps them.
  of(store: Kept): readonly T[] {
    const { asked } = this;
    if (asked?.version === store.version && asked.store.deref() === store) { return asked.all; }
    const all: T[] = [];
    for (const id of store.ids) { all.push(this.one(store, id)); }
    if (this.kept.size > all.length) {
      for (const id of this.kept.keys()) { if (!store.has(id)) { this.kept.delete(id); } }
    }
    this.asked = { store: new WeakRef(store), version: store.version, all };
    return all;
  }
  private one(store: Kept, id: string): T {
    const at = store.versionOf(id), was = this.kept.get(id);
    if (was?.at === at) { return was.of; }
    const of = this.read(store.peek(id));
    this.kept.set(id, { at, of });
    return of;
  }
}
