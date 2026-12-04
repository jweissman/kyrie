import animals from '../../data/catalog/animals.json';
import monsters from '../../data/catalog/monsters.json';
import variationData from '../../data/catalog/variations.json';
import { CreatureStructural } from '../creature-structural';
import type { Variation } from '../creature-variants';
import type { Species } from '../rules/catalog-schema';
import type { RegistryEntry } from './orsino-extract';
import type { Bestiary } from './orsino-effects';

export class OrsinoVocabulary {
  static of(entries: RegistryEntry[]): Bestiary {
    const all = { ...animals.species, ...monsters.species } as unknown as Record<string, Species>;
    const variations = variationData.variations as Record<string, Variation>;
    const ids = Object.keys(all).sort();
    const byOrsino = Object.fromEntries(ids.filter(id => all[id]!.source.orsino)
      .map(id => [all[id]!.source.orsino!, id]));
    const composed = ids.filter(id => all[id]!.requires).flatMap(id =>
      CreatureStructural.for(all[id]!, variations).map(variation =>
        [id, `${id}/${variation}`, variations[variation] as { source?: { orsino?: string } }] as const));
    for (const [, kind, variation] of composed) {
      if (variation.source?.orsino) { byOrsino[variation.source.orsino] = kind; }
    }
    const byType: Record<string, string[]> = {};
    for (const id of ids.filter(id => this.value(all, id, 'kind') === 'monster' && this.whole(all, id)
      && !all[id]!.source.orsino?.startsWith('combatEntity:'))) {
      (byType[this.value(all, id, 'type') ?? 'monster'] ??= []).push(id);
    }
    for (const [base, kind] of composed) { (byType[all[base]!.type ?? 'monster'] ??= []).push(kind); }
    const companions = Object.fromEntries(entries.filter(entry => entry.family === 'companion').map(entry =>
      [entry.key, (entry.definition as string[]).map(kind => byOrsino[`animal:${kind}`]).filter((id): id is string => !!id)]));
    return { byOrsino, byType, companions };
  }
  private static whole(all: Record<string, Species>, id: string): boolean {
    const species = all[id]!;
    return !species.variantOf ? !species.requires : !!all[species.variantOf]?.requires && !!species.variations?.length;
  }
  private static value(all: Record<string, Species>, id: string, key: 'kind' | 'type'): string | undefined {
    const species = all[id]!;
    return species[key] ?? (species.variantOf ? all[species.variantOf]?.[key] : undefined);
  }
}