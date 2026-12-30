import type { ItemCatalog } from '../item-catalog';
import { Generation } from '../ports/generation';
import type { Species } from './catalog-schema';

// Who has a name of their own, and from which list it is drawn (the owner, 29 December, DR-587: "many intelligent
// monster races (all fey, dragons, celestials, demons etc) … should have proper names (not just "Pseudodragon 1")").
// The lists are names.json's forename groups, by a kind's id, by the kind it is a variation of, or by its type; a beast
// with no list of its own has a beast's.
export class ProperNames {
  private static readonly thinking = new Set(['dragon', 'fey', 'celestial', 'demon']);
  // Whether every one of a kind has a name, met anywhere: the fey, the dragons, the celestials and the demons, and
  // whatever else speaks but the dead, who are told by what they have become.
  static bears(species: Species | undefined): boolean {
    return !!species?.type && (this.thinking.has(species.type) || !!species.tongues?.length && species.type !== 'undead');
  }
  // Whether one of a creature's kind has one, by its id.
  static borne(catalog: ItemCatalog, id: string | undefined): boolean {
    return !!id && catalog.isSpecies(id) && this.bears(catalog.creature(id));
  }
  // The list a creature is named from: a beast somebody calls to them has a name too, and is given it here.
  static group(catalog: ItemCatalog, id: string): string | undefined {
    if (!catalog.isBody(id)) { return undefined; }
    const { variantOf, type } = catalog.creature(id);
    return [id, variantOf, type].find(k => k !== undefined && Object.hasOwn(this.groups(), k));
  }
  // Whether a creature is called by a name of its own: one from its kind's list, and not by what its band is called.
  static own(catalog: ItemCatalog, { name, raceId }: { name?: string; raceId?: string }): boolean {
    return !!name && !!raceId && this.borne(catalog, raceId)
      && !!this.groups()[this.group(catalog, raceId) ?? 'beast']?.includes(name);
  }
  // Whether a name says no more of one than its kind: "the drake", "a drake".
  static unnamed(catalog: ItemCatalog, id: string, name: string | undefined): boolean {
    const kind = catalog.creature(id).name.toLowerCase();
    return ['the', 'a', 'an'].some(article => name?.toLowerCase() === `${article} ${kind}`);
  }
  // The names of a band, no two alike while there are names: from a place in the list that is the band's own.
  static ofBand(catalog: ItemCatalog, id: string, band: string, i: number): string {
    const names = this.groups()[this.group(catalog, id) ?? 'beast']!;
    let h = 2166136261;
    for (const ch of band) { h = Math.imul(h ^ ch.charCodeAt(0), 16777619); }
    return names[((h >>> 0) + i) % names.length]!;
  }
  private static groups(): Record<string, string[]> {
    return (Generation.tables.forename as unknown as { groups: Record<string, string[]> }).groups;
  }
}
