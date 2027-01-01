import { ModuleWriter, type Change } from 'kyr-lang';
import type { ItemCatalog } from '../item-catalog';
import { Breaking } from '../rules/breaking';
import { Creation } from '../rules/creation';
import type { Creature } from '../creature';
import type { TickHost } from './campaign-tick';

// A thing is of the kind its state says it is, where its author says so (State keen "…" is longsword/fine; OR-10601):
// as its state changes, by an act or a rule, its kind changes with it, in the world and in the hands of whoever carries
// it, so that a fight, a price, a light and what may be worn heed the state with no word of their own.
export class StateKinds {
  static settle(host: TickHost): boolean {
    const world = host.world;
    if (!world.relates('stateKind')) { return false; }
    const now = world.related('stateKind').filter(r => world.test(ModuleWriter.call('state', r.args[0]!, r.args[1]!))
      && !world.test(ModuleWriter.call('itemKind', r.args[0]!, r.args[2]!)));
    if (!now.length) { return false; }
    const kinds = new Map(now.map(r => [r.args[0]!, r.args[2]!]));
    this.carried(host, kinds);
    const store = host.tickState.creatures;
    if (store.loose.size) { store.loose.remake(store.catalog, kinds); }
    host.commitWorld(world.apply([...kinds].flatMap(([item, kind]): Change[] => [
      ...world.related('itemKind', item).map(r => ({ kind: 'retract' as const, call: ModuleWriter.call('itemKind', ...r.args) })),
      { kind: 'assert', call: ModuleWriter.call('itemKind', item, kind) }])));
    host.refreshProjection();
    return true;
  }
  private static carried(host: TickHost, kinds: ReadonlyMap<string, string>) {
    const { creatures } = host.tickState;
    const owners = creatures.live.filter(c => c.state.inventory?.some(i => kinds.has(i.id))).map(c => c.id);
    if (!owners.length) { return; }
    const lease = creatures.acquire(owners);
    try {
      for (const c of lease.creatures) {
        c.state.inventory = c.state.inventory!.map(i => {
          const kind = kinds.get(i.id);
          return kind ? this.changed(creatures.catalog, c, i, kind) : i;
        });
      }
      lease.commit(lease.creatures, { remade: kinds });
    } finally { lease.release(); }
  }
  // The same thing of its new kind: still worn where that kind is worn in the same place by one of its wearer's
  // calling, and with the charges it had left where that kind has any.
  private static changed(catalog: ItemCatalog, wearer: Creature, item: NonNullable<Creature['state']['inventory']>[number],
    kind: string) {
    const { charges, equipped, hits, ...rest } = item, was = catalog.get(item.definition), is = catalog.get(kind);
    const worn = equipped && is.slot === was.slot && Creation.canEquip(catalog, wearer, kind);
    return { ...rest, definition: kind, ...worn ? { equipped } : {}, ...Breaking.kept(is, hits),
      ...is.charges && charges !== undefined ? { charges: Math.min(charges, is.charges) } : {} };
  }
}
