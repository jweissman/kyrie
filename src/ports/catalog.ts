import { Installed } from './installed';
import type { Hooks, ItemKind, Modifiers, Species, WeaponStats } from '../rules/catalog-schema';

// The setting's catalog lowered for play, as the runtime's item catalog and a fighter's gathered modifiers ask of it
// (platform separation's stage 3, canon-ports.md; OR-8590's CatalogPort): its kinds of thing as the executor reads
// them, what varies a kind, a people's own arms and hide, and the passive modifiers of traits. The runtime had read
// them of CanonRuntime in src/canon; the fantasy rules answer here (FantasyRules.catalog: FantasyCatalog). Asked of
// with none installed, it says so by name.
// Where a perk is asked about: the holder's environment, and the weapon it wields.
export interface PerkAt {
  environment?: string; weapon?: { weight?: string; missile?: boolean; kind?: string }; armor?: { type?: string };
}
// A kind of thing as the executor reads it.
export interface RuntimeItem {
  name: string; description: string; value?: number; mass?: number; carries?: number; category?: ItemKind['category'];
  slot?: string; capability?: string; ability?: string; use?: string; casterLevel?: number;
  modifiers?: Modifiers; hooks?: Hooks; weapon?: WeaponStats; armorAc?: number; armor?: ItemKind['armor']; breaks?: ItemKind['breaks']; spares?: true; fuel?: string;
  // Eaten, not used (bread and cheese): food, by belongings.kyr's eat_item.
  food?: true;
  // A map of the country about whoever carries it (HexView).
  charts?: true;
  charges?: number; tool?: string[]; aids?: string[]; serves?: string[]; charm?: ItemKind['charm']; socket?: ItemKind['socket'];
  // What it is made of (a dagger of ironglass), where its kind says.
  material?: string;
}
export interface CatalogDomain {
  // Every kind of thing, lowered, by id (an old name for a composed kind among them); and one kind lowered.
  items(): Record<string, RuntimeItem>;
  lowered(item: ItemKind): RuntimeItem;
  // A kind of thing by its id, an old name, or a base and what varies it; and the catalog's own ids.
  item(id: string): ItemKind | undefined;
  itemIds(): string[];
  // An id's own in its family (an old name for it resolved).
  resolve(family: 'items' | 'species', id: string): string;
  // Whether an id is a variation of a kind; a kind with variations laid over it; a kind's temperament.
  isVariation(id: string): boolean;
  vary(id: string, species: Species, variations: string[]): Species;
  temperament(species: Species): string | undefined;
  // A people's natural armour and natural weapons; the arm a body of a people wields, sized to it.
  hide(raceId: string): number | undefined;
  natural(raceId: string): Record<string, string> | undefined;
  wielded(raceId: string | undefined, kind: string): string;
  // What a dealer in rare things buys.
  isWonder(id: string): boolean;
  // The permanent modifiers of the traits a creature holds, with the perks that hold where it is and as it is armed.
  passives(traits?: string[], at?: PerkAt): { modifiers: Modifiers[]; hooks: Hooks[] };
}
export class CatalogPort {
  static get domain(): CatalogDomain { return Installed.need('catalog'); }
}
