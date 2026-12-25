import type { ItemCatalog } from './item-catalog';
import type { Creature } from './creature';
import { Creation } from './rules/creation';
import { Loadouts } from './rules/loadouts';
import { Overlays } from './overlays';

// A loadout's things as a life begins with them (Loadouts; DR-419).
export class LoadoutGear {
  // ready: those taken up from the start, in hand or worn where the slot is free, the life trained in all of them
  // (Creation.canEquip); packed: the weapons of one whose calling fights with bare hands, a monk's, which stay free:
  // carried, and theirs to take up.
  static given(catalog: ItemCatalog, perk: string | undefined, classId: string | undefined) {
    const things = Loadouts.of(perk).filter(kind => catalog.has(kind)), bare = LoadoutGear.bare(classId);
    const ready = things.filter(kind => !bare || catalog.find(kind)?.slot !== 'weapon');
    return { ready, packed: things.filter(kind => !ready.includes(kind)) };
  }
  private static bare(classId: string | undefined): boolean {
    const kinds = Creation.classOf(classId)?.proficiencies.weapons.kinds;
    return !!kinds?.length && kinds.every(k => k === 'unarmed');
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
