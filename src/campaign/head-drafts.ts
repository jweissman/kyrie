import type { KindsMade, Module, VocabularyContext } from 'kyr-lang';
import { ModuleKinds } from '../rules/module-kinds';
import { Costs } from '../costs';
import type { BundleSource } from './bundle-source';
import type { InstalledModule } from './definition';
import { HeadsText } from './heads-text';
import { ModuleBundle, type BundleRequest } from './module-bundle';
import { ModuleInstallations } from './module-installations';
import { ModuleNamespace, type ModuleDraft } from './module-namespace';

// The heads of a world's adventures (AdventureHeads) as one draft, installed at once (BundleRequest.heads), each
// still an installation of its own by its record (OR-9821). Installed one by one, fifty-nine heads had each been read,
// composed with the whole of the shared rules, named and joined to the world: two seconds of a warm start for what
// adds to the world a tenth of what each was composed with. A head declares, does nothing and draws nothing, so what
// each comes to is the same in every world but for its seed: made once, as the site and the bundles are built, and
// read from there by every start (built; OR-9541: making them reads every adventure's scripts, some seventeen seconds,
// which no page and no first start may pay). Of the shared rules they keep nothing: the country has them (both are
// played by the standard set).
export interface HeadPart {
  lists: Pick<Module, 'kinds' | 'entities' | 'relations' | 'measures' | 'queries' | 'initial'>;
  seen?: Module['seen']; semantic?: Module['semantic']; catalog?: KindsMade;
  actors: Draft['actors']; creatures: Draft['creatures']; record: InstalledModule;
  imports: string[]; roles: NonNullable<ModuleDraft['roles']>;
}
// Each head made, by its installation.
export type HeadParts = Record<string, HeadPart>;
// Where the heads made are read from, as text, read afresh each time so that what a world is given is its own: none
// where none were made, or by another state of the engine or its data. And where those made for want of any are kept.
export interface HeadsBuilt { read(): string | undefined; write?(text: string): void }
type Draft = NonNullable<ModuleDraft['instance']['campaign']>;
interface Joining {
  seed: string; module: Module; installed: InstalledModule[]; vocabulary: VocabularyContext;
}
export class HeadDrafts {
  static readonly id = 'heads';
  // Given by each root (NodeBoot: HeadsFile; the page's worker: what its engine was built with).
  static built?: HeadsBuilt;
  // The heads a world being drawn was told were made ahead, until they are joined to it. A start reads them once: read
  // again as they were joined, in a tree changed meanwhile, they had been refused, and the whole of an adventure, asked
  // for in their place, is no head (OR-10827).
  private static told?: string;
  private static parts(text = this.built?.read()): HeadParts { return text ? HeadsText.read(text) : {}; }
  // The installations whose heads were made ahead, so that none of their files is asked for (AdventureHeads.drawn).
  static ahead(): ReadonlySet<string> {
    this.told = this.built?.read();
    return new Set(Object.keys(this.parts(this.told ?? '')));
  }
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
    const parts = this.parts(this.told), missing = requests.filter(r => !(r.id in parts));
    this.told = undefined;
    if (missing.length) {
      Object.assign(parts, await this.made(missing, world, source));
      this.built?.write?.(HeadsText.of(parts));
    }
    // One whose own kind of thing the world has as something else (ModuleNamespace.renamed) is left out, its province
    // as it was before heads were drawn: come to, it is installed whole. No kit's is today (test/consequence-census).
    const taken = world.module.catalog?.items ?? {};
    const mine = requests.map(r => parts[r.id]!).filter(p => !Object.entries(p.catalog?.items ?? {})
      .some(([id, kind]) => taken[id] && ModuleKinds.differs(taken[id], kind)));
    world.vocabulary.install(ModuleKinds.merge(...mine.map(p => p.catalog)).catalog);
    return this.draft(mine, world.seed);
  }
  // Each head loaded as an installation is, and what each declares.
  static async made(requests: readonly BundleRequest[], world: Joining, source: BundleSource): Promise<HeadParts> {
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
    const rules = new Set(drafts.flatMap(d => [...d.ruleEntities ?? []]));
    return Object.fromEntries(drafts.map(d => [d.id, this.part(d, rules)]));
  }
  // What a head declares, without the shared rules' declarations (named without an installation's scope): the world's.
  private static part(d: ModuleDraft, rules: ReadonlySet<string>): HeadPart {
    const m = d.instance.module, campaign = d.instance.campaign!;
    return { lists: { kinds: m.kinds.filter(this.scoped), entities: m.entities.filter(e => !rules.has(e.id)),
      relations: this.named(m.relations), measures: this.named(m.measures), queries: this.named(m.queries),
      initial: m.initial },
    ...m.seen ? { seen: m.seen } : {}, ...m.semantic?.length ? { semantic: m.semantic } : {},
    ...m.catalog ? { catalog: m.catalog } : {}, actors: campaign.actors, creatures: campaign.creatures,
    record: ModuleNamespace.record(d, 0), imports: d.imports, roles: d.roles ?? [] };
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
  private static named<T extends { name: string }>(list: T[]): T[] { return list.filter(x => this.scoped(x.name)); }
  private static own<T>(lists: (T[] | undefined)[], id: (x: T) => string): T[] {
    const by = new Map<string, T>();
    for (const x of lists.flatMap(l => l ?? [])) { if (!by.has(id(x))) { by.set(id(x), x); } }
    return [...by.values()];
  }
  // The heads' declarations in their order, each once.
  private static joined(parts: readonly HeadPart[]): Module {
    const lists = parts.map(p => p.lists), semantic = parts.flatMap(p => p.semantic ?? []);
    return { id: this.id, name: this.id, description: '', goal: { kind: 'boolean', value: false },
      budget: { kind: 'number', value: 0 },
      kinds: [...new Set(lists.flatMap(l => l.kinds))], entities: this.own(lists.map(l => l.entities), e => e.id),
      relations: this.own(lists.map(l => l.relations), x => x.name),
      measures: this.own(lists.map(l => l.measures), x => x.name),
      queries: this.own(lists.map(l => l.queries), x => x.name),
      initial: this.own(lists.map(l => l.initial), c => JSON.stringify(c)),
      rules: [], actions: [], observations: [], objectives: [], pursuits: [], ...semantic.length ? { semantic } : {},
      ...parts.some(p => p.seen) ? { seen: Object.assign({}, ...parts.map(p => p.seen)) as Module['seen'] } : {},
      ...ModuleKinds.merge(...parts.map(p => p.catalog)) };
  }
  // A person's or a beast's seed, its installation's with its own after it.
  private static reseeded(seed = '', seeds: ReadonlyMap<string, string>): string {
    const at = seed.lastIndexOf(':creature:'), of = seed.slice(0, at);
    return at < 0 ? seed : `${seeds.get(of) ?? of}${seed.slice(at)}`;
  }
  // The heads as a world of this seed takes them: their people's bodies drawn on the world's own.
  private static draft(parts: readonly HeadPart[], seed: string): ModuleDraft {
    const seeds = new Map(parts.map(({ record: r }) =>
      [r.seed, JSON.stringify([seed, ...(JSON.parse(r.seed) as string[]).slice(1)])]));
    const records = parts.map(p => ({ ...p.record, seed: seeds.get(p.record.seed)! })), module = this.joined(parts);
    const creatures = parts.flatMap(p => p.creatures).map(c => ({ ...c, seed: this.reseeded(c.seed, seeds) }));
    const campaign: Draft = { schemas: module.actions, actors: parts.flatMap(p => p.actors), creatures, pressures: [],
      outcomes: [] };
    return { id: this.id, seed, instance: { module, budget: 0, campaign } as unknown as ModuleDraft['instance'],
      imports: [...new Set(parts.flatMap(p => p.imports))], exports: {}, heads: records,
      roles: this.own(parts.map(p => p.roles), r => JSON.stringify(r)) };
  }
}
