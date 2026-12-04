import type { Species } from './rules/catalog-schema';
import type { Variation } from './creature-variants';

export class CreatureStructural {
  static for(s: Species, variations: Record<string, Variation>): string[] {
    if (s.variantOf || !s.requires) { return []; }
    return Object.entries(variations).filter(([, variation]) =>
      variation.axis === s.requires && !variation.unplaced
      && variation.kinds.includes(s.kind ?? 'animal')
      && (!variation.types || variation.types.includes(s.type ?? ''))).map(([id]) => id);
  }
}