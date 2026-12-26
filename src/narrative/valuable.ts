import { ModuleWriter, type World } from 'kyr-lang';
import { ItemCatalog } from '../item-catalog';

// Whether something is a treasure (its kind valuable, by the catalog: see Overlays.declareWorth). A reading of the
// world beneath the screen's door to it (Knowing.valuable) and what is owed the company (Owed), which both ask it.
export class Valuable {
  static is(w: World, id: string): boolean { return this.sold(w, this.kind(w, id)); }
  // Whether it is a find where it lies: a treasure, or a wonder (ItemCatalog.wonder), which is worn or used and is no
  // dealer's in valuables to buy (OR-11202: gloves of dexterity in a rotted pack bore no colour, and their row stood
  // pages behind the four, after eight rows for putting things into the pack).
  static find(w: World, id: string): boolean {
    const kind = this.kind(w, id);
    return this.sold(w, kind) || !!kind && ItemCatalog.wonder(kind);
  }
  // Whether it is coin lying loose, to be gathered where it lies (belongings.kyr's looseCoin): a burst coffer's.
  static coin(w: World, id: string): boolean {
    return w.relates('looseCoin') && w.test(ModuleWriter.call('looseCoin', id));
  }
  private static sold(w: World, kind: string | undefined): boolean {
    return !!kind && w.test(ModuleWriter.call('valuable', kind));
  }
  // A thing's kind, where the world counts any kind a treasure.
  private static kind(w: World, id: string): string | undefined {
    return w.module.relations.some(r => r.name === 'valuable') ? w.one('itemKind', id) : undefined;
  }
}
