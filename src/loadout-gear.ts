import type { ItemCatalog } from './item-catalog';
import type { Creature } from './creature';
import { Creation } from './rules/creation';
import { Loadouts } from './rules/loadouts';
import { Overlays } from './overlays';

// A loadout's things as a life begins with them (Loadouts; DR-415).
export class LoadoutGear {
  // ready: those taken up from the start, in hand or worn where the slot is free; packed: the arms and armour the
  // life's calling has no training in, carried and not taken up (a monk's hands stay free).
  static given(catalog: ItemCatalog, perk: string | undefined, classId: string | undefined) {
    const things = Loadouts.of(perk).filter(kind => catalog.has(kind));
    const ready = things.filter(kind => Creation.canEquip(catalog, classId, kind));
    return { ready, packed: things.filter(kind => !ready.includes(kind)) };
  }
  // The packed things, put among what a creature carries.
  static pack(creature: Creature, kinds: readonly string[]) {
    const inventory = creature.state.inventory ??= [];
    for (const kind of kinds) {
      const id = Overlays.gearId(creature.id, kind);
      if (!inventory.some(i => i.id === id)) { inventory.push({ id, definition: kind }); }
    }
  }
}
