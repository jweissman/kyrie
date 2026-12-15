import type { KindsMade } from 'kyr-lang';
import type { Ancestry, CharacterClass, ItemKind, Species } from './catalog-schema';

// The kinds of thing modules declare for themselves (Kind and Species blocks: kyr-lang's KindsMade), as the campaign
// joins them: what each module made, one catalog, a kind two modules declare differently refused. Joining them asks
// nothing of the setting's catalog; what a kind is made like is read where the setting's vocabulary makes it
// (src/canon/local-catalog.ts, LocalKinds).
export interface LocalCatalog extends KindsMade {
  items?: Record<string, ItemKind & { mass?: number }>;
  species?: Record<string, Species>;
  peoples?: Record<string, Ancestry>;
  callings?: Record<string, CharacterClass>;
}
type Declared = { source?: object };
export class ModuleKinds {
  static merge(...catalogs: (KindsMade | undefined)[]): { catalog?: LocalCatalog } {
    for (const family of ['items', 'species', 'peoples', 'callings'] as const) {
      const seen = new Map<string, string>();
      for (const [id, kind] of catalogs.flatMap(c => Object.entries(c?.[family] ?? {}))) {
        const bare = this.bare(kind as Declared);
        if (seen.has(id) && seen.get(id) !== bare) {
          throw new Error(`The kind ${id} is declared differently by two modules`);
        }
        seen.set(id, bare);
      }
    }
    const items = Object.assign({}, ...catalogs.map(c => c?.items ?? {})) as NonNullable<LocalCatalog['items']>;
    const species = Object.assign({}, ...catalogs.map(c => c?.species ?? {})) as NonNullable<LocalCatalog['species']>;
    const peoples = Object.assign({}, ...catalogs.map(c => c?.peoples ?? {})) as NonNullable<LocalCatalog['peoples']>;
    const callings = Object.assign({}, ...catalogs.map(c => c?.callings ?? {})) as NonNullable<LocalCatalog['callings']>;
    const catalog = { ...Object.keys(items).length ? { items } : {},
      ...Object.keys(species).length ? { species } : {}, ...Object.keys(peoples).length ? { peoples } : {},
      ...Object.keys(callings).length ? { callings } : {} };
    return Object.keys(catalog).length ? { catalog } : {};
  }
  // Whether two declarations of a kind differ, whoever declared them (their sources aside).
  static differs(a: object, b: object): boolean { return this.bare(a) !== this.bare(b); }
  private static bare(x: object): string { return JSON.stringify({ ...x, source: undefined }); }
}
