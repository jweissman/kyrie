import { ModuleWriter, type World } from 'kyr-lang';

// Whether something is a treasure (its kind valuable, by the catalog: see Overlays.declareWorth). A reading of the
// world beneath the screen's door to it (Knowing.valuable) and what is owed the company (Owed), which both ask it.
export class Valuable {
  static is(w: World, id: string): boolean {
    const kind = w.module.relations.some(r => r.name === 'valuable') ? w.one('itemKind', id) : undefined;
    return !!kind && w.test(ModuleWriter.call('valuable', kind));
  }
}
