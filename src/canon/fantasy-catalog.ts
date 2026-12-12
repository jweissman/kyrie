import { CanonRuntime } from './canon-runtime';
import type { CatalogDomain, PerkAt, RuntimeItem } from '../ports/catalog';
import type { Hooks, ItemKind, Modifiers, Species } from '../rules/catalog-schema';

// The catalog lowered for play, for its port (src/ports/catalog.ts): CanonRuntime's, asked as it is asked, since
// CanonRuntime reads the canon in turn (whichever of the two loads first, neither reads the other as it loads).
export class FantasyCatalog {
  static items(this: void): Record<string, RuntimeItem> { return CanonRuntime.items(); }
  static lowered(this: void, item: ItemKind): RuntimeItem { return CanonRuntime.lowered(item); }
  static item(this: void, id: string): ItemKind | undefined { return CanonRuntime.item(id); }
  static itemIds(this: void): string[] { return CanonRuntime.itemIds(); }
  static resolve(this: void, family: 'items' | 'species', id: string): string {
    return CanonRuntime.resolve(family, id);
  }
  static isVariation(this: void, id: string): boolean { return CanonRuntime.isVariation(id); }
  static vary(this: void, id: string, species: Species, variations: string[]): Species {
    return CanonRuntime.vary(id, species, variations);
  }
  static temperament(this: void, species: Species): string | undefined { return CanonRuntime.temperament(species); }
  static hide(this: void, raceId: string): number | undefined { return CanonRuntime.hide(raceId); }
  static natural(this: void, raceId: string): Record<string, string> | undefined {
    return CanonRuntime.natural(raceId);
  }
  static wielded(this: void, raceId: string | undefined, kind: string): string {
    return CanonRuntime.wielded(raceId, kind);
  }
  static isWonder(this: void, id: string): boolean { return CanonRuntime.isWonder(id); }
  static passives(this: void, traits?: string[], at?: PerkAt): { modifiers: Modifiers[]; hooks: Hooks[] } {
    return CanonRuntime.passives(traits, at);
  }
  static readonly domain: CatalogDomain = Object.freeze({
    items: FantasyCatalog.items, lowered: FantasyCatalog.lowered, item: FantasyCatalog.item,
    itemIds: FantasyCatalog.itemIds, resolve: FantasyCatalog.resolve, isVariation: FantasyCatalog.isVariation,
    vary: FantasyCatalog.vary, temperament: FantasyCatalog.temperament, hide: FantasyCatalog.hide,
    natural: FantasyCatalog.natural, wielded: FantasyCatalog.wielded, isWonder: FantasyCatalog.isWonder,
    passives: FantasyCatalog.passives,
  });
}
