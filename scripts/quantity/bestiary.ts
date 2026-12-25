import { Canon } from '../../src/canon/canon';
import { RegionEcology } from '../../src/world/region-ecology';
import { DeepLayouts } from '../../src/world/deep/deep-layout';
import { DeepBelow } from '../../src/world/deep/deep-below';
import { DeepPacing } from '../../src/world/deep/deep-pacing';
import { DeepPurposes, type DeepGroup, type DeepPurpose } from '../../src/world/deep/deep-purposes';
import { DeepCountries } from '../../src/world/deep/deep-country';
import { Communities } from '../../src/world/community/community';

// How much of the bestiary the world can field (the owner, 26 November: "make sure we're deploying as much of our
// bestiary as possible"). In the deep: the kinds a deep site's own tables name (its dwellers, its elites, its
// keeper), and the kinds its rooms are found holding over a fixed sample of sites of every purpose (a party composed
// from the purpose's habitats, below the first level: DeepPacing.composed). Placed: those, and every kind the
// country's dens and open ground can choose by its record (RegionEcology), the kinds the country above gives its deep
// (DeepCountries), and the animals a settlement keeps (Communities: the inn's dog, a household's cat, an occupation's
// animal). Each by its base kind (a cave spider is a
// spider); a people (a mine's goblins) is an ancestry, not a kind of the bestiary, and is not counted. Held by a
// ratchet in test/small/deep-bestiary and said by the quantity gate.
export class QuantityBestiary {
  static readonly sample = 40;
  static base(species: string): string { return Canon.resolve('species', species).split('/')[0]!; }
  // The kinds a purpose's own tables name.
  static written(purpose: DeepPurpose): Set<string> {
    const groups: DeepGroup[] = [...purpose.dwellers, ...purpose.elites ?? []].flatMap(r => r.groups);
    return new Set([...groups, purpose.keeper].flatMap(g => g.species ? [this.base(g.species)] : []));
  }
  // The kinds the rooms of so many sites of a purpose hold, as paced.
  static met(art: string, purpose: DeepPurpose, sample = this.sample): Set<string> {
    const out = new Set<string>();
    for (let n = 0; n < sample; n++) {
      const key = `census:${art}:${n}`, layout = DeepLayouts.make(purpose, `census${n}`, key);
      for (const d of DeepPacing.plan(purpose, layout, key).flatMap(c => c.dwellers ? [c.dwellers] : [])) {
        for (const g of [d.group, d.beside?.group]) { if (g?.species) { out.add(this.base(g.species)); } }
      }
    }
    return out;
  }
  // The kinds of the old dark below a deep site's makers' works and of its floors, their wardens among them: a table of
  // its own, which no purpose names (it had been left out, and with it the wyrm, the hook-claw and the plesiosaur).
  static under(): Set<string> {
    const { file } = DeepBelow;
    return new Set([file, ...file.floors].flatMap(f => [...f.dwellers, ...f.elites, ...f.wardens])
      .flatMap(g => g.species ? [this.base(g.species)] : []));
  }
  // Every kind the deep can field, with the purposes that field it.
  static fielded(sample = this.sample): Map<string, string[]> {
    const out = new Map<string, string[]>();
    for (const [art, purpose] of Object.entries(DeepPurposes.all)) {
      for (const kind of new Set([...this.written(purpose), ...this.met(art, purpose, sample)])) {
        out.set(kind, [...out.get(kind) ?? [], art]);
      }
    }
    for (const kind of this.under()) { out.set(kind, [...out.get(kind) ?? [], 'the old dark']); }
    return out;
  }
  // The kinds the country above gives its deep (data/generation/deep/country.json): its dwellers, elites and leaders.
  static country(): string[] {
    const { dwellers, elites, leaders } = DeepCountries.table;
    return [dwellers, elites, leaders].flatMap(t => Object.values(t).flat())
      .flatMap(g => g.species ? [this.base(g.species)] : []);
  }
  // The animals a settlement keeps (Communities.animals): every inn's dog, a household's cat, an occupation's animal.
  static kept(): string[] {
    return ['dog', 'cat', ...Object.values(Communities.occupations).flatMap(o => o.animal ?? [])];
  }
  // Every kind some generated placement can field: the deep's, a den's, the open ground's, a settlement's.
  static placed(sample = this.sample): Set<string> {
    const habitats = Object.keys(Canon.habitats);
    const dens = [...habitats.flatMap(h => RegionEcology.recorded(h)),
      ...Object.values(RegionEcology.tables.denBeast.groups).flat()].map(r => this.base(r._key));
    const open = [...RegionEcology.seen(new Set(habitats)), ...RegionEcology.holding(new Set(habitats))]
      .map(([id]) => this.base(id));
    return new Set([...this.fielded(sample).keys(), ...dens, ...open, ...this.country(), ...this.kept()]
      .filter(k => Canon.catalogued.includes(k)));
  }
  // The bestiary's kinds nothing generated fields.
  static unplaced(sample = this.sample): string[] {
    const placed = this.placed(sample);
    return Canon.catalogued.filter(k => !placed.has(k)).sort();
  }
}
