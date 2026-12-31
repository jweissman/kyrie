import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';
import { ModuleParser, type Module } from 'kyr-lang';
import { ModuleBundle, type BundleManifest } from '../../src/campaign/module-bundle';
import { NodeBundleSource } from '../../src/campaign/node-bundle-source';
import type { BundleSource } from '../../src/campaign/bundle-source';
import { CanonVocabulary } from '../../src/canon/canon-vocabulary';
import { DrawnWorld } from '../../src/composition/drawn-world';
import { WorldAssembler } from '../../src/world/world-assembler';
import type { Part, Waiting } from './placement-writes';
import { Asker } from './asker';
import { CountryAsker } from './country-asker';
import { Settled } from './settled';
import type { Term } from './terms';

// A scenario's manifest or a kit's, of what is read of it here.
export interface Waits {
  lazy?: boolean | 'frame'; due?: unknown; settles?: (string | { when: Record<string, string>; fact: string })[];
  modules: { id: string; bundle: string; imports?: Record<string, string>; when?: string | Record<string, string> }[];
}
// The library as the check of what waits reads it: every scenario and kit that may wait, compiled as a placement of it
// is; every module written in data/, which may stand in the same world; and one country of the generator's.
export class HeldLibrary {
  static readonly root = join(import.meta.dir, '../..');
  // A country as the generator writes it, its rules and the shared ones compiled together: whatever a world held back
  // is held back from.
  static async country(seed = 's0'): Promise<CountryAsker> {
    const party = [{ name: 'Mira', raceId: 'human', classId: 'warrior' }];
    const world = await WorldAssembler.assemble(seed, NodeBundleSource.shared,
      DrawnWorld.options({ party, origin: 'debt' }));
    const { modules } = JSON.parse(await world.source.read(world.path)) as Waits, first = modules[0]!;
    const module = await this.compiled(first.id, world.source.resolve(first.bundle, world.path), world.source);
    const lent = modules.flatMap(m => Object.values(m.imports ?? {})).filter(x => x.startsWith(`${first.id}.`));
    return new CountryAsker(module, `${first.id}__`,
      new Set(lent.map(x => CountryAsker.alike(x.slice(first.id.length + 1)))));
  }
  // The scenarios and kits whose placements may wait, each by its path.
  static manifests(): string[] {
    const { root } = this, kits = readdirSync(join(root, 'data/kits')).map(k => join(root, 'data/kits', k, 'kit.json'));
    const scenarios = readdirSync(join(root, 'data/scenarios')).filter(f => f.endsWith('.scenario.json'));
    return [...scenarios.map(f => join(root, 'data/scenarios', f)), ...kits.filter(k => existsSync(k))]
      .filter(p => this.json<Waits>(p).lazy);
  }
  // over: what its manifest would say otherwise, for a check of what a manifest must say.
  static async waiting(path: string, over: Partial<Waits> = {}): Promise<Waiting> {
    const { modules, settles = [], lazy, due } = { ...this.json<Waits>(path), ...over }, parts: Part[] = [];
    // A kit's modules of one id are the shapes it may take, one alone in any world: each is read as a part of its own.
    for (const [i, m] of modules.entries()) {
      const id = modules.findIndex(x => x.id === m.id) === i ? m.id : `${m.id}Or${i}`;
      parts.push(await this.part({ id, name: m.id }, join(dirname(path), m.bundle), m.imports ?? {}));
    }
    return { path: relative(this.root, path), parts, early: lazy === 'frame' && due !== 'neared',
      settles: new Settled(settles.map(s => typeof s === 'string' ? s : s.fact)) };
  }
  private static async part(as: Pick<Part, 'id' | 'name'>, path: string, given: Record<string, string>): Promise<Part> {
    const module = await this.compiled(as.id, path, NodeBundleSource.shared);
    const types = new Map(module.entities.map(e => [e.id, e.type]));
    const { imports = [], globals = [] } = this.json<BundleManifest>(path);
    const lent = new Map(imports.filter(x => !globals.includes(x)).map((x): [string, Term] => {
      const name = `${as.id}__${x}`, type = types.get(name);
      const [, of, what] = /^([\w-]+)\.(\w+)$/.exec(given[x] ?? '') ?? [];
      return [name, of ? { is: 'own', id: `${of}__${what}` } : { is: 'lent', id: name, ...type ? { type } : {} }];
    }));
    return { ...as, module, lent, path: relative(this.root, path) };
  }
  private static async compiled(id: string, bundle: string, source: BundleSource): Promise<Module> {
    const options = { seed: 'held', unbound: true, vocabulary: CanonVocabulary.context() };
    return (await ModuleBundle.load({ id, bundle }, options, source)).instance.module;
  }
  // Every folder of data/ with Kyr in it but the shared rules, its files read together as one module: what it asks, and
  // of what is the world's.
  static askers(country: CountryAsker): [CountryAsker, ...Asker[]] {
    const { relations, measures, queries, entities } = country.module;
    const words = new Set([...relations, ...measures, ...queries].map(w => w.name).filter(w => country.shared(w)));
    const shared = { queries, words, types: new Map(entities.map(e => [e.id, e.type])) };
    return [country, ...this.folders(join(this.root, 'data')).filter(([dir]) => !dir.endsWith('/rules'))
      .flatMap(([dir, files]) => this.read(dir, files, shared))];
  }
  private static folders(dir: string): [string, string[]][] {
    const of = readdirSync(dir, { withFileTypes: true });
    const kyr = of.filter(f => f.name.endsWith('.kyr')).map(f => join(dir, f.name));
    return [...kyr.length ? [[dir, kyr] as [string, string[]]] : [],
      ...of.filter(f => f.isDirectory()).flatMap(f => this.folders(join(dir, f.name)))];
  }
  private static read(dir: string, files: readonly string[], shared: { queries: Module['queries'];
    words: ReadonlySet<string>; types: ReadonlyMap<string, string> }): Asker[] {
    const context = CanonVocabulary.context(), read: Module[] = [];
    // One that names a kind a later file declares, read once all have been; what a hole is still in is no module yet.
    let left = files;
    for (let n = 0; n < 2; n++) {
      left = left.filter(f => {
        try { read.push(ModuleParser.parseWithin(context, readFileSync(f, 'utf8'))); } catch { return true; }
        return false;
      });
    }
    const queries = [...read.flatMap(m => m.queries), ...shared.queries], { words } = shared;
    const types = new Map([...shared.types, ...read.flatMap(m => m.entities.map(e => [e.id, e.type] as const))]);
    return read.map(m => new Asker(relative(this.root, dir), { ...m, queries }, { words, types }));
  }
  private static json<T>(path: string): T { return JSON.parse(readFileSync(path, 'utf8')) as T; }
}
