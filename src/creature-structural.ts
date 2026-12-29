import { Caches } from 'kyr-lang';
import type { Species } from './rules/catalog-schema';
import type { Variation } from './creature-variants';

interface Read { of: Record<string, Variation>; ids: readonly string[] }

// The variations a kind is always made of (CreatureVariants.structurals), kept by the axis, the kind and the type they
// are asked for: a country's bands ask it of every kind at every draw, and it had gone through every variation there
// is each time (OR-13306).
export class CreatureStructural {
  private static readonly kept = Caches.make<string, Read>({ name: 'variations a kind is made of', layer: 'runtime',
    scope: 'process', weigh: CreatureStructural.weight });
  private static weight(key: string, { ids }: Read): number {
    return [key, ...ids].reduce((all, id) => all + Caches.text(id), 0);
  }
  static for(s: Species, variations: Record<string, Variation>): readonly string[] {
    if (s.variantOf || !s.requires) { return []; }
    const key = [s.requires, s.kind ?? 'animal', s.type ?? ''].join('\u0000'), had = this.kept.get(key);
    if (had?.of === variations) { return had.ids; }
    const ids = this.read(s, variations);
    this.kept.set(key, { of: variations, ids });
    return ids;
  }
  private static read(s: Species, variations: Record<string, Variation>): string[] {
    return Object.entries(variations).filter(([, variation]) =>
      variation.axis === s.requires && !variation.unplaced
      && variation.kinds.includes(s.kind ?? 'animal')
      && (!variation.types || variation.types.includes(s.type ?? ''))).map(([id]) => id);
  }
}
