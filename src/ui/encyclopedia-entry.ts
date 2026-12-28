import { Bestiary } from '../ports/bestiary';
import type { ItemCatalog } from '../item-catalog';

// Where something met in play is in the encyclopedia (M19-147: nothing in play led to it): a creature by its base kind
// (a great rat is a rat), by the id of its entry and the name of its kind to search by where it has none of its own.
export class EncyclopediaEntry {
  // And what it looks like, as its kind and it itself vary (see Bestiary.creature), for whoever says it: a church cat
  // out of its grave had been told as "A lean tabby cat on a wall-top" (OR-13290).
  static creature(catalog: ItemCatalog, raceId: string, varied: readonly string[] = [])
    : { id: string; name: string; looks?: string } | undefined {
    if (!catalog.isSpecies(raceId)) { return undefined; }
    const base = this.catalogued(catalog, Bestiary.resolve(raceId).split('/')[0]!),
      kind = catalog.creature(raceId), as = [raceId, ...varied].join('/');
    const { looks } = varied.length && catalog.isSpecies(as) ? catalog.creature(as) : kind;
    return { id: `species-${base.replace(/_/g, '-')}`, name: kind.name, ...looks ? { looks } : {} };
  }
  // A module's own kind (Species manticore_kind "a manticore" like chimera) has no entry of its own, the book being
  // written from the catalogs alone: it is found under the kind it is like, up the variantOf chain, as its portrait
  // is. Its link had named an entry that was nowhere (the boundary inventory, 14 November).
  private static catalogued(catalog: ItemCatalog, id: string, seen: string[] = []): string {
    const like = !seen.includes(id) ? catalog.localSpecies(id)?.variantOf : undefined;
    return like ? this.catalogued(catalog, Bestiary.resolve(like).split('/')[0]!, [...seen, id]) : id;
  }
  // A thing by its kind of item (a rusted longsword is a longsword), where the catalog knows it (OR-8504: every thing
  // named in play opens its own entry).
  // Never one the book does not tell of (a link that opens nothing lies): a thing the game cannot play (its catalog's
  // unsupported), or a creature's own weapon (a bite, a tail: a weapon no hand holds).
  static thing(catalog: ItemCatalog, kind: string | undefined): { id: string; name: string } | undefined {
    const told = kind ? catalog.definition(kind) : undefined;
    if (!told || Object.keys(told.unsupported ?? {}).length || (told.weapon && !told.slot)) { return undefined; }
    return { id: `item-${kind!.replace(/[^a-zA-Z0-9]+/g, '-')}`, name: told.name };
  }
}
