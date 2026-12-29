import type { Species } from './rules/catalog-schema';
import type { Variation } from './creature-variants';

// Kept by the variations and the record it is asked of: a country's bands ask it of every kind at every draw, and it
// had gone through every variation there is each time (OR-13306).
export class CreatureStructural {
  private static readonly kept = new WeakMap<Record<string, Variation>, WeakMap<Species, readonly string[]>>();
  static for(s: Species, variations: Record<string, Variation>): readonly string[] {
    if (s.variantOf || !s.requires) { return []; }
    let of = this.kept.get(variations);
    if (!of) { this.kept.set(variations, of = new WeakMap()); }
    let ids = of.get(s);
    if (!ids) { of.set(s, ids = this.read(s, variations)); }
    return ids;
  }
  private static read(s: Species, variations: Record<string, Variation>): string[] {
    return Object.entries(variations).filter(([, variation]) =>
      variation.axis === s.requires && !variation.unplaced
      && variation.kinds.includes(s.kind ?? 'animal')
      && (!variation.types || variation.types.includes(s.type ?? ''))).map(([id]) => id);
  }
}
