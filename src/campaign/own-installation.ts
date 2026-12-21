import { Caches, type KindsMade } from 'kyr-lang';
import type { InstalledDomain } from '../ports/installed';
import type { CharacterClass } from '../rules/catalog-schema';
import { LaidCallings } from './laid-callings';

// What a campaign holds of its installation: the one it was made within, and the one it runs within for the catalog
// it last asked for.
export interface HeldInstallation { readonly base: InstalledDomain; catalog?: object; laid?: InstalledDomain }

// A campaign's own installation (OR-8713;
// doc/architecture/mission-22/beta/design-people-in-kyr.md (archived: docs-prune-2026-12-28), "A calling"): the
// process's, with the callings its modules declare laid over, so that every reader of a calling through the port
// (Callings.of, Callings.table: creation, advancement, spellcasting, the company's choices) reads the campaign's own
// within it, and nothing is written into the process's. A campaign with none of its own runs within the process's
// installation itself. One made for a base and the callings laid over it (kept by their records as written), so that
// what is kept by the installation is kept for it as for any other; every part but its callings is the base's own
// object, so what is kept by those parts holds across both.
export class OwnInstallation {
  private static readonly laid = Caches.make<string, InstalledDomain>({ name: 'own installations', layer: 'runtime',
    scope: 'process', weigh: OwnInstallation.weigh, most: 64 });
  // A key's words, and the little a frozen installation of shared parts holds besides.
  private static weigh(key: string): number { return Caches.text(key) + 256; }
  // What a campaign made within the installation given holds of it.
  static hold(domain: InstalledDomain): HeldInstallation { return { base: this.base(domain) }; }
  // The installation a campaign holding this runs within for its catalog: asked again of the same catalog, the same.
  static held(held: HeldInstallation, catalog: KindsMade | undefined): InstalledDomain {
    if (held.laid && held.catalog === catalog) { return held.laid; }
    held.catalog = catalog; return held.laid = this.of(held.base, catalog);
  }
  // The installation a campaign of these catalogs runs within, laid over the one given (or over its base, if it is
  // itself laid over another).
  static of(domain: InstalledDomain, ...catalogs: (KindsMade | undefined)[]): InstalledDomain {
    const base = this.base(domain);
    if (!catalogs.some(c => c?.callings && Object.keys(c.callings).length)) { return base; }
    const own = Object.assign({}, ...catalogs.map(c => c?.callings ?? {})) as Record<string, CharacterClass>;
    const key = `${base.id}\u0000${JSON.stringify(own)}`, kept = this.laid.get(key);
    if (kept && this.base(kept) === base) { return kept; }
    const made: InstalledDomain = Object.freeze({ ...base, id: `${base.id}+${Object.keys(own).sort().join(',')}`,
      callings: new LaidCallings(own, base) });
    this.laid.set(key, made);
    return made;
  }
  private static base(domain: InstalledDomain): InstalledDomain {
    return domain.callings instanceof LaidCallings ? domain.callings.base : domain;
  }
}
