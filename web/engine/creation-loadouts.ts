import { ItemCatalog } from '../../src/item-catalog';
import { Traits } from '../../src/ports/traits';
import { Loadouts } from '../../src/rules/loadouts';
import { Words } from '../../src/presentation/words';
import type { Catalog } from '../../src/creation/protocol';

// The loadouts as creation's catalog holds them (Loadouts; DR-419): each by its name, its line, and the things it
// carries, read from the item catalog: all of them where it is considered (buys), the first and how many more in the
// few words a row has room for (gives: with two named, no row had room, and each said nothing of itself until pressed).
export class CreationLoadouts {
  static rows(catalog: ItemCatalog = ItemCatalog.canon): Catalog['perks'] {
    return Loadouts.all().map(id => {
      const t = Traits.of(id), things = Loadouts.of(id).map(kind => CreationLoadouts.named(catalog, kind));
      const hand = Loadouts.of(id).map(kind => catalog.find(kind)).find(thing => thing?.slot === 'weapon')?.name;
      return { id, name: t?.name ?? id, line: t?.description ?? '', family: t?.perk?.tone ?? 'green',
        buys: `you begin with ${Words.listed(things)}`,
        gives: `${things[0]}${things.length > 1 ? ` and ${things.length - 1} more` : ''}`,
        lot: Loadouts.simple(catalog, id) ? 'simple' as const : 'any' as const, ...hand ? { hand } : {} };
    });
  }
  // A thing as a list says it: its name, an article before a plain one, but none before what is worn as armour, which
  // is so much of it ("a +3 shield", "+1 plate mail", "Boots of Speed").
  private static named(catalog: ItemCatalog, kind: string): string {
    const thing = catalog.find(kind), name = thing?.name ?? kind;
    return /^[A-Z]/.test(name) || thing?.armor ? name : `a ${name}`;
  }
}
