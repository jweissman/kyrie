import { ItemCatalog } from '../../src/item-catalog';
import { Traits } from '../../src/ports/traits';
import { Loadouts } from '../../src/rules/loadouts';
import { Words } from '../../src/presentation/words';
import type { Catalog } from '../../src/creation/protocol';

// The loadouts as creation's catalog holds them (Loadouts; DR-415): each by its name, its line, and the things it
// carries, read from the item catalog: all of them where it is considered (buys), the first two and how many more in
// the few words a row has room for (gives). Its emblem is read from its things as its simplicity is: the shield of
// a life of arms where it has armour or a shield, a ward where it has neither.
export class CreationLoadouts {
  static readonly shown = 2;
  static rows(catalog: ItemCatalog = ItemCatalog.canon): Catalog['perks'] {
    return Loadouts.all().map(id => {
      const t = Traits.of(id), things = Loadouts.of(id).map(kind => CreationLoadouts.named(catalog, kind));
      const more = things.length - CreationLoadouts.shown, simple = Loadouts.simple(catalog, id);
      return { id, name: t?.name ?? id, line: t?.description ?? '', family: t?.perk?.tone ?? 'green',
        buys: `you begin with ${Words.listed(things)}`,
        gives: `${things.slice(0, CreationLoadouts.shown).join(', ')}${more > 0 ? `, and ${more} more` : ''}`,
        lot: simple ? 'simple' as const : 'any' as const, emblem: simple ? 'ward' : 'life_arms' };
    });
  }
  // A thing as a list says it: its name, an article before a plain one ("a +3 shield", "Boots of Speed").
  private static named(catalog: ItemCatalog, kind: string): string {
    const name = catalog.find(kind)?.name ?? kind;
    return /^[A-Z]/.test(name) ? name : `a ${name}`;
  }
}
