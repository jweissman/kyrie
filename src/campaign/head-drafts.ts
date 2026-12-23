import { ParseCache, TextHash, type Module, type VocabularyContext } from 'kyr-lang';
import { ModuleKinds } from '../rules/module-kinds';
import { Costs } from '../costs';
import type { BundleSource } from './bundle-source';
import { DeclaredChoices } from './declared-choices';
import type { InstalledModule } from './definition';
import { ModuleBundle, type BundleManifest, type BundleRequest } from './module-bundle';
import { ModuleInstallations } from './module-installations';
import { ModuleNamespace, type ModuleDraft } from './module-namespace';

// The heads of a world's adventures (AdventureHeads) as one draft, installed at once (BundleRequest.heads), each
// still an installation of its own by its record (OR-9821). Installed one by one, fifty-nine heads had each been read,
// composed with the whole of the shared rules, named and joined to the world: two seconds of a warm start for what
// adds to the world a tenth of what each was composed with. A head declares, does nothing and draws nothing, so what
// the heads come to is the same in every world but for their seeds: worked out once, kept where the process keeps its
// parses (ParseCache.store) by the heads' texts and the engine's content, and given each world's seed as it is taken.
// Of the shared rules it keeps nothing: the country has them (both are played by the standard set).
interface Kept {
  module: Module; actors: Draft['actors']; creatures: Draft['creatures']; records: InstalledModule[];
  imports: string[]; roles: NonNullable<ModuleDraft['roles']>;
  // The kinds of item of their own the country gave to something else, so that they were named apart from it.
  apart: string[];
}
type Draft = NonNullable<ModuleDraft['instance']['campaign']>;
interface Joining {
  seed: string; module: Module; installed: InstalledModule[]; vocabulary: VocabularyContext;
}
export class HeadDrafts {
  static readonly id = 'heads';
  // What the engine and its data are (a hash), given by whoever has heads drawn (scripts/performance/heads-start
  // today; each root, once a world has them: StartSnapshotFiles.hash, or the page's KYRIE_CONTENT): what is kept here
  // is made by the engine's own code and catalogs, not the language's alone. None, and nothing is kept.
  static content?: () => string;
  // One request for all the heads among a world's.
  static request(modules: readonly BundleRequest[]): BundleRequest {
    const heads = modules.filter(m => m.head);
    return { id: this.id, bundle: heads[0]!.bundle, heads };
  }
  // A request's draft: the heads', where it is for them; else its own module's, as it is loaded.
  static load(request: BundleRequest, at: Parameters<typeof ModuleBundle.load>[1], module: Module,
    source: BundleSource): Promise<ModuleDraft> {
    const { seed, vocabulary, installed = [] } = at;
    return request.heads ? Costs.timed('install', () => this.of(request.heads!, { seed, module, installed, vocabulary },
      source), { id: this.id }) : ModuleBundle.load(request, at, source);
  }
  static async of(requests: readonly BundleRequest[], world: Joining, source: BundleSource): Promise<ModuleDraft> {
    const key = this.content && ParseCache.store ? await this.key(requests, source) : undefined;
    const known = key ? ParseCache.store!.get(key) as unknown as Kept | undefined : undefined;
    if (known && this.apart(known.module, world.module).join() === known.apart.join()) {
      const kept = ParseCache.store!.copies ? known : structuredClone(known);
      world.vocabulary.install(kept.module.catalog);
      return this.draft(kept, world.seed);
    }
    const made = await this.made(requests, world, source);
    if (key) { ParseCache.store!.set(key, structuredClone(made) as unknown as Module); }
    return this.draft(made, world.seed);
  }
  private static async key(requests: readonly BundleRequest[], source: BundleSource): Promise<string> {
    const texts = await Promise.all(requests.map(async r => {
      const path = source.resolve(r.bundle), manifest = await source.read(path);
      const own = [(JSON.parse(manifest) as BundleManifest).source].flat();
      return [r.id, r.within ?? '', JSON.stringify(r.imports), manifest,
        ...await Promise.all(own.map(s => source.read(source.resolve(s, path))))].join('\u0001');
    }));
    return `\u0005heads:${this.content!()}:${TextHash.of(texts.join('\u0001'))}`;
  }
  // The kinds of item the heads declare that the world has as something else (ModuleNamespace.renamed).
  private static apart(heads: Module, world: Module): string[] {
    const taken = world.catalog?.items ?? {};
    return Object.entries(heads.catalog?.items ?? {}).flatMap(([id, kind]) => {
      const had = taken[DeclaredChoices.bare(id)];
      return had && ModuleKinds.differs(had, kind) ? [id] : [];
    });
  }
  // Each head loaded as an installation is, and what they declare joined.
  private static async made(requests: readonly BundleRequest[], world: Joining, source: BundleSource): Promise<Kept> {
    const drafts: ModuleDraft[] = [];
    let kinds = world.module.catalog;
    for (const request of requests) {
      const draft = await ModuleBundle.load(request, { seed: world.seed, installed: world.installed, kinds,
        vocabulary: world.vocabulary }, source);
      this.declares(draft);
      ModuleInstallations.declared(draft, kinds, { canonless: false });
      ModuleInstallations.admit(world.module.entities, draft.instance.module, draft);
      kinds = ModuleKinds.merge(kinds, draft.instance.module.catalog).catalog;
      drafts.push(draft);
    }
    const roles = new Map(drafts.flatMap(d => (d.roles ?? []).map(r => [JSON.stringify(r), r])));
    const module = this.joined(drafts);
    return { module, actors: drafts.flatMap(d => d.instance.campaign!.actors),
      creatures: drafts.flatMap(d => d.instance.campaign!.creatures),
      records: drafts.map(d => ModuleNamespace.record(d, 0)),
      imports: [...new Set(drafts.flatMap(d => d.imports))], roles: [...roles.values()],
      apart: this.apart(module, world.module) };
  }
  // What is kept for every world is what every world is given alike: a head that did anything, or drew on the world's
  // seed for more than its people's bodies, could not be.
  private static declares(draft: ModuleDraft): void {
    const c = draft.instance.campaign!;
    if (c.pressures.length || c.outcomes.length || c.extensions?.length || draft.staged?.length || draft.rolled
      || draft.anchor || !draft.head) {
      throw new Error(`${draft.id} is no head: a head declares, and does nothing`);
    }
  }
  private static scoped(this: void, name: string): boolean { return name.includes('__'); }
  private static own<T>(lists: (T[] | undefined)[], id: (x: T) => string): T[] {
    const by = new Map<string, T>();
    for (const x of lists.flatMap(l => l ?? [])) { if (!by.has(id(x))) { by.set(id(x), x); } }
    return [...by.values()];
  }
  private static named<T extends { name: string }>(lists: (T[] | undefined)[]): T[] {
    return this.own(lists, x => x.name).filter(x => this.scoped(x.name));
  }
  private static ided<T extends { id: string }>(lists: (T[] | undefined)[]): T[] {
    return this.own(lists, x => x.id).filter(x => this.scoped(x.id));
  }
  // The heads' declarations in their order, each once, without the shared rules' (named without an installation's
  // scope): those the world has.
  private static joined(drafts: readonly ModuleDraft[]): Module {
    const modules = drafts.map(d => d.instance.module), first = modules[0]!;
    const rules = new Set(drafts.flatMap(d => [...d.ruleEntities ?? []]));
    const actions = this.ided(modules.map(m => m.actions)), semantic = modules.flatMap(m => m.semantic ?? []);
    return { ...first, id: this.id, name: this.id,
      kinds: [...new Set(modules.flatMap(m => m.kinds))].filter(this.scoped),
      entities: this.own(modules.map(m => m.entities), e => e.id).filter(e => !rules.has(e.id)),
      relations: this.named(modules.map(m => m.relations)), measures: this.named(modules.map(m => m.measures)),
      queries: this.named(modules.map(m => m.queries)), rules: this.ided(modules.map(m => m.rules)), actions,
      observations: this.ided(modules.map(m => m.observations)), objectives: this.ided(modules.map(m => m.objectives)),
      pursuits: modules.flatMap(m => m.pursuits ?? []), ...semantic.length ? { semantic } : {},
      initial: this.own([modules.flatMap(m => m.initial)], c => JSON.stringify(c)),
      ...modules.some(m => m.seen) ? { seen: Object.assign({}, ...modules.map(m => m.seen)) as Module['seen'] } : {},
      ...ModuleKinds.merge(...modules.map(m => m.catalog)) };
  }
  // A person's or a beast's seed, its installation's with its own after it.
  private static reseeded(seed = '', seeds: ReadonlyMap<string, string>): string {
    const at = seed.lastIndexOf(':creature:'), of = seed.slice(0, at);
    return at < 0 ? seed : `${seeds.get(of) ?? of}${seed.slice(at)}`;
  }
  // The kept draft as a world of this seed takes it: its people's bodies drawn on the world's own.
  private static draft(kept: Kept, seed: string): ModuleDraft {
    const seeds = new Map(kept.records.map(r =>
      [r.seed, JSON.stringify([seed, ...(JSON.parse(r.seed) as string[]).slice(1)])]));
    const records = kept.records.map(r => ({ ...r, seed: seeds.get(r.seed)! }));
    const module = kept.module, creatures = kept.creatures.map(c => ({ ...c, seed: this.reseeded(c.seed, seeds) }));
    const campaign: Draft = { schemas: module.actions, actors: kept.actors, creatures, pressures: [], outcomes: [] };
    return { id: this.id, seed, instance: { module, budget: 0, campaign } as unknown as ModuleDraft['instance'],
      imports: kept.imports, exports: {}, roles: kept.roles, heads: records };
  }
}
