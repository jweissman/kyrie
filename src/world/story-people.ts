import type { DeemValue } from 'deem';
import { SceneModules } from 'kyr-lang';
import type { BundleSource } from '../campaign/bundle-source';
import { BundleManifests } from '../campaign/bundle-manifests';
import type { Entry, Placement, ScenarioManifest } from './world-assembler';
import { RegionKey } from './region-key';
import type { Region } from './region-writer';
import { Outfitters } from './outfitters';
import { FileValues, ModuleSource } from './kyr-values';
import { RegionShops } from './region-shops';
import { RegionMarket } from './region-market';
import { RegionTraffic } from './region-traffic';
import { RegionPeoples } from './region-peoples';
import { ReferenceSettlement } from './reference-settlement';
import { KyrTemplates } from './kyr-template';

// One authority for the names of a country's people, its stories' and its own. The people a story's author named
// (Silkholme's Odile and Garth, Gosse's players) keep their names, and none of the country's own people is given one
// of them (one drawn is drawn again: see Communities.pick): a tin-miner and an armourer called Odile had been the
// folk of a country whose talk was of Odile the silk-gatherer's trouble, in two seeds of twelve (NAV-04). The people
// a story's generation casts (a sick child's mother) are drawn apart from every one of the country's people, its
// shopkeepers and the travellers at its inns among them (see FantasyRules.apart).
export class StoryPeople {
  // A person as Kyr declares one (Kyr.ohm: Person ident string "at" ident), by the name its author gave them.
  static readonly declared = /\bPerson\s+([A-Za-z_]\w*)\s+"((?:[^"\\]|\\.)*)"\s+at\s/g;
  static async library(base: BundleSource, index: string): Promise<Entry[]> {
    const path = base.resolve(index);
    const list = JSON.parse(await base.read(path)) as { scenarios: string[] };
    return Promise.all(list.scenarios.map(file => this.entry(base, base.resolve(file, path))));
  }
  // A scenario of the library, with the names its modules give their people.
  static async entry(base: BundleSource, path: string): Promise<Entry> {
    const manifest = JSON.parse(await base.read(path)) as ScenarioManifest, named = new Set<string>();
    for (const m of manifest.modules) {
      const { texts, cast } = await this.module(base, base.resolve(m.bundle, path));
      for (const text of texts) {
        for (const [, id, name] of text.matchAll(this.declared)) {
          if (!cast.has(id!) && this.proper(name!)) { named.add(name!); }
        }
      }
    }
    return { path, manifest, ...named.size ? { named: [...named] } : {} };
  }
  // The names the stories placed in a country give their people, kept on the country (region.reserved) and said in
  // each placement (named), before any of its own people but its innkeepers, priests, merchants and travellers are
  // named; those, named already, are named again where one has such a name.
  static reserve(region: Region, placements: Placement[], library: Entry[]): void {
    const reserved = new Set<string>(this.met(region));
    for (const p of placements) {
      const named = library.find(e => e.manifest.id === p.scenario)?.named ?? [];
      if (named.length) { p.named = named; }
      for (const n of named) { reserved.add(n); }
    }
    region.reserved = [...reserved];
    RegionPeoples.apart(region, region.reserved);
  }
  // The names of those the encounters of the country's town bring (uneasy.kyrt). They stand among a full town's folk
  // since a life begins in a village (DR-510): a fencing master called Wat had been on one green with the boy Wat.
  private static met(region: Region): string[] {
    if (!ReferenceSettlement.of(region)) { return []; }
    const lines = KyrTemplates.fill(ReferenceSettlement.encounters(region).flatMap(x => x.lines), { t: 'town' });
    return [...lines.join('\n').matchAll(this.declared)].map(m => m[2]!).filter(n => this.proper(n));
  }
  // Every name the country's people have, which a story's generated people are drawn apart from: its settled folk and
  // chandlers, its shopkeepers, the travellers on its roads, who spend their nights at its inns, and its stories'.
  // Named once for a country as it stands (by its settlements and the names reserved for its stories), each caller its
  // own copy: a world's assembly had named them again for each placement, a tenth of a second of every start.
  static country(region: Region): string[] {
    const had = this.named.get(region);
    if (had?.settlements === region.settlements && had.reserved === region.reserved) { return [...had.names]; }
    const settled = Outfitters.everyone(region), reserved = region.reserved ?? [];
    const names = [...new Set([...settled, ...RegionShops.keepers(region), ...RegionMarket.keepers(region),
      ...RegionTraffic.names(region), ...reserved])];
    this.named.set(region, { settlements: region.settlements, reserved: region.reserved, names });
    return [...names];
  }
  private static readonly named = new WeakMap<Region, { settlements: Region['settlements'];
    reserved: Region['reserved']; names: string[] }>();
  // Every name a country's people have as its module was written (its region's files under dir: the ledge-waiter
  // below the town, whom the folk do not count, among them), and those of country (OR-418: what a story's generated
  // people are drawn apart from is the world's, never who is installed already: see StoryCasts).
  static held(region: Region, files: Record<string, string>, dir: string): string[] {
    const written = Object.entries(files).filter(([path]) => path.startsWith(dir) && /(?<!\.ir)\.kyr$/.test(path))
      .map(([path, text]) => this.whole(text, files[`${path}.ir.json`]))
      .flatMap(text => [...text.matchAll(this.declared)].map(m => m[2]!).filter(n => this.proper(n)));
    return [...new Set([...this.country(region), ...written])];
  }
  // A file as it was written, what was declared beside it as values in its place (ModuleSource.whole), where any of
  // that declares a person: most of a country's files declare none, and are read as they stand. (Asked of the JSON,
  // where a line's end is written `\\n`: no word's edge is looked for before it.)
  private static whole(text: string, values: string | undefined): string {
    return values?.includes('Person ') ? ModuleSource.whole(text, new FileValues(values)) : text;
  }
  // Someone with a name of their own ("Odile", "Absalom Gosse"), not what they are ("the brood-mother", "The sick
  // child's mother", whom generation names).
  private static proper(name: string): boolean { return name.split(' ').every(w => /^\p{Lu}/u.test(w)); }
  // A module's sources, and the people its generation casts (the tower's necromancer, declared "Someone"), whom
  // generation names and not their author: the keys of the templates its casting is generated by.
  private static async module(base: BundleSource, path: string): Promise<{ texts: string[]; cast: Set<string> }> {
    const manifest = await BundleManifests.read(path, base), cast = new Set<string>();
    const files = Array.isArray(manifest.source) ? manifest.source : [manifest.source];
    const texts = await SceneModules.texts(files.map(f => base.resolve(f, path)), base);
    const g = manifest.generation;
    if (g?.templates) {
      const templates = JSON.parse(await base.read(base.resolve(g.templates, path))) as Record<string, unknown>;
      const casting = String((templates[g.type] as { casting?: unknown } | undefined)?.casting ?? '');
      for (const [, t] of casting.matchAll(/gen\((\w+)\)/g)) {
        for (const id of Object.keys(templates[t!] ?? {}).filter(k => !k.startsWith('_'))) { cast.add(id); }
      }
    }
    return { texts, cast };
  }
  // The people of the settlement a placement is set in, for its modules to name their own people by; and the names
  // the country's people have already, which its people are drawn apart from (two Caelynns on one quay: PT-28).
  // The protagonist's own family (kin) are of the protagonist's people; and no one of a story is called by the
  // protagonist's own name (a dwarf's brother had been Harbek, as Harbek was, and a dwarf Rangrim met a Rangrim: the
  // fresh playtests of 7 November).
  static folk(placement: Pick<Placement, 'bindings'>, region: Region, kin?: { folk?: string; own?: string }): Record<string, DeemValue> {
    const town = region.settlements.find(t => Object.values(placement.bindings).includes(t.id));
    // The protagonist's own name is not among them: creation draws and takes it apart from the country's (Setting.held)
    // so that the country is the same whoever comes (OR-4544).
    return { taken: this.country(region), ...town ? { folk: town.folk ?? region.ancestry, townName: town.name,
      townKey: RegionKey.town(region, town) } : {},
      ...kin?.folk ? { folk: kin.folk, kin: true, ...kin.own ? { own: kin.own } : {} } : {} };
  }
}
