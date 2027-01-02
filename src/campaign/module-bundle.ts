import type { DeemValue } from 'deem';
import { Costs } from '../costs'; import { Content } from '../content';
import { RoleRequirements, type RoleContract } from './role-requirements';
import { WorldConstructs, ModuleParser, FileValues, TextHash, type VocabularyContext, type ReadAmong, type KindReads,
  type Module, Diagnostics, type SourceFile, Superseded, WayLaws, Bringing, ModuleSource,
  SemanticRecords, Routes, Caches, SceneMap, type WorldRule } from 'kyr-lang';
import { ModuleKinds } from '../rules/module-kinds';
import { RandomStreams } from '../rules/random-streams';
import { ModuleAssembly, type AdventureManifest } from './module-assembly';
import { ModuleNamespace, type ModuleDraft } from './module-namespace';
import type { InstalledModule } from './definition';
import type { BundleSource } from './bundle-source';
import { ModuleShadow } from './module-shadow';
import { CompiledModules, type Compiled } from './compiled-modules';
import { ModuleCanon } from './module-canon';
import { FictionalTime } from '../time/fictional-time';
import { ManifestEntries, Realiser, type Realised, type ManifestEntry } from '../ports/realiser';
import { ModuleExports, type ExportEntry } from './module-exports';
import { ModuleFiles } from './module-files'; import { BundleManifests } from './bundle-manifests';
import { StandardRules } from './standard-rules'; import { ModuleSymbols } from './module-symbols';
import { ActionBinding } from './action-binding';
import { StoryCasts } from './story-casts'; import type { OwedChecks } from './owed-checks'; import { PendingPlacements } from './pending-placements';
import { StagedSituations } from './staged-situations'; import { ModuleDrafts } from './module-drafts';
import { LaidSource } from './laid-source'; import { ModuleExtension } from './module-extension'; import { ParseWeights } from './parse-weights';
// A file read ahead: its text, the kinds it was read among, and what was declared for it as values.
interface Ahead { text: string; kinds: string; values?: FileValues }

export interface BundleRequest {
  id: string; bundle: string; imports?: Record<string, string>; context?: Record<string, DeemValue>;
  // begun: the watch its own time counts from, where not the watch it is installed at (a placement held back is taken
  // up as at the world's start: see PendingPlacements).
  randomIdentity?: string; begun?: number;
  // Installed into a world already under way, which goes on after it (a country beyond a march): reaching one of its
  // endings closes its chapter, and the world goes on.
  chapter?: boolean;
  // A place the module's own top-level regions are set inside: an adventure installed as a province of the country
  // it is placed in, not as a country of its own (Mission 18's Gate B). Its places then lie in that country, and the
  // map, the sky and the news are that country's.
  // A local entrance places its destination on the host chart when the link is installed.
  within?: string; anchor?: { land: string; place: string; cell: number };
  // The module that staged it (StagedSituations): what it tells of a place, it tells as that module does.
  stagedBy?: string;
  // The query of that module's that brings it into the world, where it is not there from the start (AwaitedStagings).
  // found: the roles its staging leaves to be found as it comes in, its place first where that is one, each with the
  // type it must be; meets: the conditions its situation puts on them, by its roles' names; filled: once it comes, who
  // or what each is (FoundRoles).
  awaits?: string; found?: Record<string, string>; meets?: string[]; filled?: Record<string, string>;
  // One that asks a table for any situation as it comes in: what it asked, and each row it may be (TableDraws).
  asks?: { order: string; about?: string; on?: string }; among?: readonly import('./table-draws').TableRow[];
  // The installed module it is a part of (ModuleExtension): named under that one's namespace, drawing on its random
  // identity, compiled against what it declares; installed after it, as no installation of its own.
  // whole: the whole of which the module it is under is the head (AdventureHeads), compiled as itself, with no
  // header, completing what the head declared (JoinedDeclarations.completes); head: an adventure's head, standing for
  // its whole until the whole joins it.
  // lean: compiled against no more of its host than it names (LentNames).
  // heads: the requests of many heads, installed at once as one (HeadDrafts), each an installation by its own.
  under?: string; whole?: true; lean?: true; head?: true; heads?: readonly BundleRequest[];
  // The company chosen for the one that declares the company (CompanyChoices), where a campaign assembles it.
  chosen?: import('../content').CreatureGenerationContext[];
}
export interface CampaignManifest {
  version: 1; name: string; modules: BundleRequest[]; party?: import('../content').CreatureGenerationContext[];
  // What the company is being asked to do, shown when it is formed.
  pitch?: { heading: string; text: string };
  // The names its country's own people have, as its world was drawn, which its stories' generated people are drawn
  // apart from, as from those its stories drawn before them cast (see StoryCasts, OR-418).
  names?: string[];
  // The date it begins on: a day of a month of a year of the Sun and Moon; and the hours of its night, when they are
  // not nine in the evening and six in the morning ("night": { "falls": 17, "lifts": 7 }).
  calendar?: import('../time/calendar').CalendarStart; night?: import('../time/fictional-time').Night | 'none';
  // A campaign of a setting of its own, without the canon (data/imbar): see CanonInstall (BX-01); and the word for its
  // money, where it is not coin.
  canon?: false; currency?: string;
  // How the campaign's kits were composed into it, when it asks for any, as the setting's realiser gave it (the setting
  // reads the rest of it back: Composition.of); what it may hold back until the company nears it (PendingPlacements).
  composition?: Realised; lazy?: import('./pending-placements').LazyUnit[];
  // Where the company begins, as the country names it (its town), where its company comes in after the country (a
  // part: ModuleExtension): what is held back is held by its distance from there.
  // begins: where a life of a standing begins, where that is not with its company's own module (BegunWhere).
  start?: string; begins?: Readonly<Record<string, string>>;
  // What the country's own files are, as its assembler wrote them (a hash): a country made once is taken up again for
  // a life whose manifest names the same (CountryCache).
  // And the version of the drawing a generated world was drawn by (WorldAssembler.generation): its provenance only.
  country?: string; generation?: number;
}
// A module manifest: the Kyr source files it consists of, the rule modules it is written against, what it imports
// and exports, and optional DEEM generation. Every region, site, situation and institution is such a module.
export interface BundleManifest {
  // at: the role the place a staging is at binds, where a situation's places are more than one (StagedSituations).
  roles?: Record<string, RoleContract>; at?: string;
  // The role, of a fact, that is the thread it carries on, where it carries on one the world holds (TableDraws).
  carries?: string;
  version: 1; source: string | string[]; rules: string | string[]; globals?: string[]; imports?: string[];
  // Beside a source file, what a generator declared for it as values (ModuleSource), by the file's name: lowered into
  // its module where it stands, never parsed (AX-04, generated-ir.md).
  ir?: Record<string, string>;
  // Imports a module goes on without, keeping its own: what the country below says of it, in a world kept from before
  // it said so; or a role its situation has a default for, its own declaration of it (StagingRoles).
  optional?: string[];
  // The ids of the canon (data/imbar) it names: given their declarations from there, and bound to the world's own
  // (see ModuleCanon). A plane named brings its region and threshold; a place, the places it lies within.
  canon?: string[];
  // Each export's entity, or the entity and the part it plays ({ "entity": "held", "role": "fact" }: ModuleExports).
  exports?: Record<string, ExportEntry>;
  // given: what a staging may give in place of a draw (Given hint "…"), beside the context's keys (StagedSituations).
  generation?: { type: string; context?: Record<string, DeemValue>; given?: string[]; tables?: string;
    templates?: string };
  // Experience for each companion when the module's goal first holds.
  experience?: number;
  // What it is, in words, for whoever stages it or reads it as a value (ScenarioValues).
  about?: string;
  // Why a going-on keeps no clock, when it keeps none: it waits on the company, and grows no worse for it (PT-29).
  unclocked?: string;
  // A brick of the library (Bricks): its order, and what is at stake in it.
  order?: string; stakes?: string[];
  // A region's land, for its map (see LandChart): its own ids, which installing it prefixes.
  chart?: import('kyr-lang').LandChart;
}
export class ModuleBundle {
  // Rule modules named in a manifest resolve to data/rules; "world" is the standard set every world uses.
  static readonly world = StandardRules.world;
  static readonly ruleNames = StandardRules.names;
  private static strings(v: unknown, min = 0): boolean {
    return typeof v === 'string' || (Array.isArray(v) && v.length >= min && v.every(x => typeof x === 'string'));
  }
  private static check(m: BundleManifest) {
    const strings = ModuleBundle.strings.bind(ModuleBundle);
    const valid = m.version === 1 && strings(m.source, 1) && strings(m.rules, 1)
      && (!m.generation || typeof m.generation.type === 'string')
      && [m.imports, m.globals, m.canon].every(list => list === undefined || Array.isArray(list) && strings(list))
      && ModuleExports.valid(m.exports);
    if (!valid) { throw new Error('Invalid module manifest'); }
  }
  // A campaign's modules, in order; entries that ask for a kit are composed into modules with the campaign's seed.
  static async campaign(path: string, source: BundleSource, vocabulary: VocabularyContext, seed = ''):
    Promise<CampaignManifest> {
    const manifest = JSON.parse(await source.read(path)) as Omit<CampaignManifest, 'modules'> & { modules: ManifestEntry[] };
    if (manifest.version !== 1 || typeof manifest.name !== 'string' || !Array.isArray(manifest.modules)
      || !manifest.modules.length || (manifest.night && !FictionalTime.keeps(manifest.night))) {
      throw new Error('Invalid campaign manifest');
    }
    const entries = manifest.modules.map(m => ManifestEntries.isKit(m) ? { ...m, kit: source.resolve(m.kit, path) }
      : { ...m, bundle: source.resolve(m.bundle, path) });
    if (!entries.some(e => ManifestEntries.isKit(e))) { return { ...manifest, modules: entries as BundleRequest[] }; }
    const realiser = Realiser.given, composed = realiser.take(source, path, seed)
      ?? await Costs.timed('kits', () => realiser.expand(entries, { seed, source, vocabulary }));
    return { ...manifest, modules: composed.modules, composition: composed };
  }
  // The stream a module's draws are made by: the world's seed, the id its first file declares, and its random identity.
  static seeded(seed: string, id: string, request: BundleRequest): string {
    return RandomStreams.key(seed, 'module', id, request.randomIdentity ?? '');
  }
  // What DEEM contributes to a bundle. A bundle that declares no generation is entirely authored. Each drawn kept by
  // its seed, type, context and files, so that a story's cast read ahead of installing it (StoryCasts) is not drawn
  // again as it is installed; each caller gets its own copy.
  private static readonly drawn = Caches.make<string, AdventureManifest>({ name: 'situations drawn', layer: 'runtime',
    scope: 'process', weigh: ParseWeights.drawn, most: 256 });
  static generated(manifest: BundleManifest, [tables, templates]: [string, string], seed: string,
    context: Record<string, DeemValue>): AdventureManifest {
    if (!manifest.generation) { return { name: '', creatures: [], actors: { order: [] }, initial: [], outcomes: [] }; }
    const key = JSON.stringify([seed, manifest.generation.type, context, tables, templates]);
    let made = this.drawn.get(key);
    if (!made) {
      const setting = Content.settingWith(JSON.parse(tables), JSON.parse(templates));
      made = new Content(`${seed}:situation`, setting).generate(manifest.generation.type, context) as unknown as
        AdventureManifest;
      this.drawn.set(key, made);
    }
    return structuredClone(made);
  }
  // A country's requests drawn apart, in its order (see StoryCasts); and what a world holds back until it is neared
  // (see PendingPlacements), for the frontier, which takes it up.
  static drawApart(...a: Parameters<typeof StoryCasts.drawApart>) { return StoryCasts.drawApart(...a); }
  static get pending(): typeof PendingPlacements { return PendingPlacements; }
  // One file, parsed, or the parser's complaint with the file's path and line.
  // Parsing is the dearest part of loading, and the same text (the world rules every module is written against, a
  // situation installed twice) is parsed again and again; each text is parsed once, and each caller gets its own copy.
  // Under the caches' budget (Caches), each weighed as its text's parse is held (Caches.parse).
  private static readonly parses = Caches.make<string, ReadAmong<Module>[]>({ name: 'file parses', layer: 'runtime',
    scope: 'process', weigh: ParseWeights.parses });
  // A text read before is kept, and declares its own kinds as it did when it was read, for the files read after it:
  // two of wren's works leave one chalice, declared in one file of the region and placed in another.
  // Kept by its text, and each reading of it by what it read of the kinds it was read among (Vocabularies.reading):
  // a module's own file read before another declared a kind it places is read again after (see `own`).
  // values: what a generator declared for the file as values (ModuleSource), declared where their lines were.
  // The parse is the one kept, uncopied, for a reader that writes nothing of it, as all here are (test/frozen-modules:
  // the parses kept, frozen, read so): a module's own files, joined (own), and the shared rules', read for each install
  // by the verbs the vocabulary binds (FantasyVerbs.forRules), had each been copied whole for every install (OR-1744);
  // and a country's as its composer reads its places of them (Composition.region), which its loading then finds.
  static parsed(context: VocabularyContext, file: SourceFile, values?: FileValues): Module {
    try { return this.kept(context, file.text, values); } catch (error) { throw Diagnostics.parse(error, file.path); }
  }
  // The parse kept, its own kinds declared again.
  private static kept(context: VocabularyContext, text: string, values?: FileValues): Module {
    const key = this.key(text, values);
    const variants = this.parses.get(key), known = context.kept(variants);
    if (known) { context.install(known.value.catalog); return known.value; }
    const reading = context.reading(() => ModuleParser.keptWithin(context, text, values));
    this.parses.set(key, context.keep(variants, reading));
    return reading.value;
  }
  // The shared rules a module is read with, joined once for each set of them and kept: every module of a world is read
  // with the same few, and joining them again for each (each file copied out of the parse cache, then joined) had
  // been most of what reading a generated world cost (M19-49). Kept, never changed: compose writes nothing of it.
  private static readonly rulesets = Caches.make<string, ReadAmong<Module>[]>({ name: 'shared rules joined',
    layer: 'runtime', scope: 'process', most: 8, weigh: ParseWeights.rules });
  private static shared(context: VocabularyContext, files: SourceFile[]): ReadAmong<Module> {
    const key = files.map(f => TextHash.of(f.text)).join('\u0001');
    const variants = this.rulesets.get(key);
    const known = context.kept(variants);
    if (known) { context.install(known.value.catalog); return known; }
    // Each file's parse as kept, uncopied: joining them makes arrays of their own, and writes nothing of any file's
    // (test/frozen-modules: the parses frozen, the rules joined again from them).
    const read = context.reading(() => this.merge(context, files.map(f => this.parsed(context, f))));
    const merged = { value: read.value, reads: context.apart(read.reads, read.value.catalog) };
    this.rulesets.set(key, context.keep(variants, merged));
    return merged;
  }
  // And what a generator declared for it as values, where it did (the same text with other values is another module).
  // By their hashes (TextHash), as the parse cache keeps them: kept by the text itself, each parse and set of shared
  // rules kept held its sources again as its key, the world's rules three times over (OR-2283).
  // (What was declared by its JSON's, hashed once for every key of it: FileValues.)
  private static key(text: string, values?: FileValues): string {
    return `${TextHash.of(text)}${values?.key ? `\u0000${values.key}` : ''}`;
  }
  private static catalogs(contexts: VocabularyContext[], catalogs: readonly Module['catalog'][]): void {
    for (const context of contexts) { for (const catalog of catalogs) { context.install(catalog); } }
  }
  // A module's own files, each read among every kind its files declare, as one file's are read among its own wherever
  // in it they are written: a felter in one file selling a cloak declared in another sold a trade good of that name,
  // which was no good at all (found with the architecture review's A7, its law read as the module's own).
  // Each is read again only if a file after it declared kinds (a file knows its own wherever in it they are written);
  // one that could not be read for a kind not yet declared is read again too, once every file has declared its own
  // (Half the Hive's 8: kinds had to come in a file before the one that used them).
  static own(context: VocabularyContext, files: SourceFile[],
    sources: (FileValues | undefined)[] = []): Module[] {
    const local = context.fork();
    const read = files.map((f, i) => {
      try {
        const reader = local.fork(), module = this.parsed(reader, f, sources[i]);
        local.install(module.catalog);
        return { module, kinds: local.fingerprint() };
      }
      catch { return undefined; }
    });
    const all = local.fingerprint();
    return read.map((r, i) => {
      if (r?.kinds === all) { return ActionBinding.filed(r.module, files[i]!.path); }
      const reader = local.fork(), module = this.parsed(reader, files[i]!, sources[i]);
      local.install(module.catalog); return ActionBinding.filed(module, files[i]!.path);
    });
  }
  // Several files of one module, joined: the first's identity, everything each declares. What each file declares
  // for itself as it is read (a way's kind, a thing's state) is declared once; anything else declared twice is still
  // an error.
  private static merge(context: VocabularyContext, modules: Module[], part = false): Module {
    const merged = WayLaws.lower(this.joined(modules, part), part);
    WorldConstructs.given(context, merged); Routes.company(merged);
    return merged;
  }
  // Where each file's names were declared is each file's, and the module joined has none (DeclarationSites).
  private static joined(modules: Module[], part = false): Module {
    const first = { ...modules[0]! }, seen = new Set<string>(), entities = modules.flatMap(m => m.entities)
      .filter(e => seen.size < seen.add(`${e.id}\u0000${JSON.stringify(e)}`).size);
    delete first.sites;
    const company = modules.find(m => m.company)?.company;
    // The goal is whichever file declares one (The Long Man's is in its second file, and was lost as false).
    const goals = modules.map(m => m.goal).filter(g => !(g.kind === 'boolean' && g.value === false));
    if (goals.length > 1) { throw new Error('A module declares its Goal once, in one of its files'); }
    return Superseded.lower({ ...first, ...goals[0] ? { goal: goals[0] } : {}, ...company ? { company } : {},
      entities,
      kinds: [...new Set(modules.flatMap(m => m.kinds))],
      relations: ModuleBundle.once(modules.flatMap(m => m.relations)), measures: modules.flatMap(m => m.measures),
      queries: modules.flatMap(m => m.queries), initial: modules.flatMap(m => m.initial),
      ...modules.some(m => m.verbs) ? { verbs: modules.flatMap(m => m.verbs ?? []) } : {},
      actions: modules.flatMap(m => m.actions), people: modules.flatMap(m => m.people ?? []),
      pursuits: modules.flatMap(m => m.pursuits ?? []),
      rules: this.settled(modules, Bringing.once(modules.flatMap(m => m.rules ?? []))),
      observations: modules.flatMap(m => m.observations ?? []), objectives: modules.flatMap(m => m.objectives ?? []),
      ...modules.some(m => m.semantic) ? { semantic: modules.flatMap(m => m.semantic ?? []) } : {},
      ...modules.some(m => m.stagings) ? { stagings: modules.flatMap(m => m.stagings ?? []) } : {},
      ...modules.some(m => m.bound) ? { bound: { acts: modules.flatMap(m => m.bound?.acts ?? []) } } : {},
      ...ModuleKinds.merge(...modules.map(m => m.catalog)) }, !part);
  }
  // `Rules settle.` is the module's, whichever of its files says it: every rule of every file settles (OR-8052). Read
  // as one file's alone, the rules of a script lowered beside its companion Kyr could never settle (a script cannot
  // say it), and splitting a module across files would decide which of its rules come to rest.
  private static settled(modules: readonly Module[], rules: WorldRule[]): WorldRule[] {
    return modules.some(m => m.settles) ? rules.map(r => r.settles ? r : { ...r, settles: true }) : rules;
  }
  // A relation declared alike in two files is one relation: what an Ending declares for itself in each file it is in
  // (concluded) was declared twice, and a module with endings in two files would not load (the review's A16).
  private static once<T>(declared: T[]): T[] {
    const seen = new Set<string>();
    return declared.filter(d => seen.size < seen.add(JSON.stringify(d)).size);
  }
  // Each declared import bound to an entity, a relation or a measure another installation exports; globals keep their
  // own names.
  private static imports(manifest: BundleManifest, request: BundleRequest, installed: InstalledModule[] | undefined,
    module: Module): Record<string, string> {
    const imports: Record<string, string> = {};
    if (Object.keys(request.imports ?? {}).some(key => !manifest.imports?.includes(key))) {
      throw new Error('Undeclared module import');
    }
    ModuleExports.bound(request.id, manifest.roles, request.imports, installed);
    for (const name of manifest.imports ?? []) {
      const reference = request.imports?.[name];
      const [owner, exported, extra] = reference?.split('.') ?? [];
      const id = request.filled?.[name] ?? installed?.find(m => m.id === owner)?.exports[exported ?? ''];
      // An entity of its own, or a relation or measure it declares (KX-03), bound to the one another exports.
      const own = module.entities.some(e => e.id === name) || ModuleExports.word(name, module) !== undefined;
      if (!id || extra || !own) {
        if (manifest.optional?.includes(name)) { continue; }
        throw new Error(`Unresolved module import ${name}: ${reference ?? 'missing'}`);
      }
      imports[name] = id;
    }
    for (const name of manifest.globals ?? []) {
      if ((imports[name] && imports[name] !== name) || !module.entities.some(e => e.id === name)) {
        throw new Error(`Invalid global declaration ${name}`);
      }
      if (installed?.some(m => StagedSituations.owns(m, name))) { imports[name] = name; }
    }
    return imports;
  }
  // Reads and parses a module's files ahead of its loading (a country while its protagonist is chosen), one file at a
  // time with a pause between, so that whatever else is asked meanwhile is answered; its loading then finds them.
  static async warm(context: VocabularyContext, path: string, source: BundleSource): Promise<void> {
    const manifest = await BundleManifests.read(path, source);
    const { situations, rules } = await StandardRules.paths(manifest, path, source);
    await this.read(context, [...situations, ...rules], source, { own: situations.length,
      values: await this.sources(manifest, path, source) });
  }
  // The same for a module not yet in the game in play (the country beyond a march, while the player reads the choice
  // that leads to it): what each file declares of its own kinds is taken out of the catalogs again once it is parsed,
  // the kinds of the files before it put in for it alone, so a country never gone to leaves none behind.
  // left: whether it is wanted no longer, asked before each file: the rest is then not read (EngineTakeUp.leave).
  static async prepare(context: VocabularyContext, path: string, source: BundleSource, left?: () => boolean):
    Promise<void> {
    if (left?.()) { return; }
    const local = context.fork();
    const manifest = await BundleManifests.read(path, source);
    const { situations, rules } = await StandardRules.paths(manifest, path, source), read: Ahead[] = [];
    // Its scene scripts lowered first, as its loading lowers them (ModuleFiles.scenes): read raw, a script had parsed
    // as nothing, and the journey to it had lowered and parsed them all cold (test/prepared-toward, OR-8672).
    const values = await this.sources(manifest, path, source), lowered = await ModuleFiles.scenes(situations, source);
    for (const [i, file] of [...situations, ...rules].entries()) {
      const own = i < situations.length, text = own ? lowered[i]! : await source.read(file), said = values[i];
      this.ahead(local, text, said);
      if (own) { read.push({ text, kinds: local.fingerprint(), ...said ? { values: said } : {} }); }
      await new Promise(resolve => setTimeout(resolve, 0));
      if (left?.()) { return; }
    }
    // Those of its own read before all its kinds were known, read again among them, as its loading will (see `own`).
    const all = local.fingerprint();
    for (const r of read.filter(x => x.kinds !== all)) { this.ahead(local, r.text, r.values); }
  }
  // One file read ahead, kept as its loading will look for it (see `key`).
  private static ahead(context: VocabularyContext, text: string, values?: FileValues): Module | undefined {
    const local = context.fork();
    try {
      const module = this.kept(local, text, values);
      context.install(module.catalog);
      return module;
    } catch { return undefined; }
  }
  // The rules every game is played by, read before any game is asked for (while the title is up).
  static async warmRules(context: VocabularyContext, source: BundleSource): Promise<void> {
    await this.read(context, this.ruleNames.map(name => source.resolve(`data/rules/${name}.kyr`)), source);
  }
  // The first `own` of them a module's own files (see `key`), each with what was declared for it as values.
  private static async read(context: VocabularyContext, files: string[], source: BundleSource,
    at: { own: number; values: (FileValues | undefined)[] } = { own: 0, values: [] }): Promise<void> {
    const local = context.fork();
    const read: Ahead[] = [];
    for (const [i, file] of files.entries()) {
      const text = await source.read(file), own = i < at.own, values = own ? at.values[i] : undefined;
      const fresh = !local.kept(this.parses.peek(this.key(text, values)));
      // The parse kept, uncopied: whoever is given it copies what it changes (see parsed); a failure said when it is
      // loaded.
      this.ahead(local, text, values);
      if (fresh) { await new Promise(resolve => setTimeout(resolve, 0)); }
      if (own) { read.push({ text, kinds: local.fingerprint(), ...values ? { values } : {} }); }
    }
    // Its own read before all its kinds were known, read again among them, as its loading will (see `own`).
    const all = local.fingerprint();
    for (const r of read.filter(x => x.kinds !== all)) { this.ahead(local, r.text, r.values); }
  }
  // Only the named rules are shared (world, elements, devotion): any other file a manifest names among its rules is
  // its own, read as its sources are and named for it (a rules file of its own had declared another module's private
  // relation and written it, and a rule of the same id as another's was dropped unsaid: the architecture review's A7).
  // A world of a setting of its own (canonless: BX-01's L6) is played by the world's rules without the canon's.
  // A module's own files compiled before, or each read (among the kinds they declare) with what was declared for it
  // as values put in its place (ModuleSource), by the key of both and the shared rules.
  private static async reading(context: VocabularyContext, own: SourceFile[], rules: SourceFile[],
    at: { manifest: BundleManifest; path: string; source: BundleSource }) {
    const sources = await this.sources(at.manifest, at.path, at.source);
    const texts = [...own.map(f => f.text), ...sources.some(Boolean) ? sources.map(x => x?.key ?? '') : []];
    const key = CompiledModules.key(context, CompiledModules.edition(rules.map(f => f.text)), texts);
    const kept = CompiledModules.get(context, key, true,
      own.reduce((n, f, i) => n + f.text.length + (sources[i]?.size ?? 0), 0));
    // A lowered script compiled before is still read again within its vocabulary to place a fault (SceneMap), as a
    // parse of it would have said: on a kept store's start, nothing had (OR-8398).
    if (kept) { for (const f of own) { SceneMap.within(f.text, context); } }
    // What reading them asked of the kinds, kept with what they compile to (see CompiledModules).
    const mine = kept ? { value: [], reads: [] } : context.reading(() => this.own(context, own, sources));
    return { key, kept, sources, read: mine.reads,
      mine: mine.value.map((m, i) => SemanticRecords.filed(m, own[i]!.path)) };
  }
  // What was declared for each of a module's own files as values, in their order (none where nothing was).
  private static sources(manifest: BundleManifest, path: string, source: BundleSource):
    Promise<(FileValues | undefined)[]> {
    return ModuleSource.sources(manifest, path, source);
  }
  // names: the names the world holds, which a module asking to be drawn apart, and given nothing to be drawn apart
  // from, is drawn apart from (see StoryCasts: never who is installed already, OR-418). kinds: the campaign's own, any
  // of which the module gives to something else being, in it, its installation's own (see ModuleNamespace.renamed).
  static load(...a: Parameters<typeof ModuleBundle.loading>): Promise<ModuleDraft> {
    return Costs.timed('install', () => ModuleBundle.loading(...a), { id: a[0].id });
  }
  static async loading(request: BundleRequest, options: {
    seed: string; installed?: InstalledModule[]; elapsed?: number; names?: readonly string[]; party?: number;
    canonless?: boolean; kinds?: Module['catalog']; vocabulary: VocabularyContext;
    // The campaign's module as it stands, for a part of one installed (request.under) to be compiled against.
    host?: Module;
    // Read on its own, its imports unbound (what its exports are: ExportRoles), never to be played.
    unbound?: boolean;
    // Its checks kept to be made later, by a life that owes them.
    owed?: OwedChecks;
  }, source: BundleSource): Promise<ModuleDraft> {
    if (!/^[A-Za-z][A-Za-z0-9-]*$/.test(request.id)) { throw new Error('Invalid module installation ID'); }
    const path = source.resolve(request.bundle), manifest = await BundleManifests.read(path, source);
    ModuleBundle.check(manifest);
    const canon = ModuleCanon.is(path, source) ? undefined : await ModuleCanon.declarations(source, options.vocabulary);
    // Its own files first, each read among every kind they declare (see `own`), and then the shared rules; or its own
    // as they were compiled before beside the same rules (see CompiledModules).
    // A building that no file has is laid as it is read, and is this installation's own (LaidSource).
    const laying = new LaidSource(source, RandomStreams.key(options.seed, 'laid', request.randomIdentity ?? request.id));
    const { texts, own, rules } = await Costs.timed('read', () => this.files(manifest, path, laying, options.canonless));
    const ruleSources = rules.map(f => ({ file: f.path, module: this.parsed(options.vocabulary.fork(), f) }));
    const vocabulary = options.vocabulary.withRuleSources(ruleSources);
    const { key, kept, mine, sources, read } = await this.reading(vocabulary, own, rules, { manifest, path, source });
    const host = ModuleExtension.of(request, options), id = host?.record.id ?? request.id;
    const seed = host?.record.seed ?? this.seeded(options.seed, kept?.id ?? mine[0]!.id, request);
    const generated = { ...this.generated(manifest, texts.slice(-2) as [string, string], seed,
      StoryCasts.context(manifest, request, { names: options.names, now: options.elapsed })),
    imports: manifest.imports ?? [] };
    const ruled = this.shared(vocabulary, rules), combined = ruled.value, reads = [...read, ...ruled.reads];
    // It is shared, the one kept or the one made now to be kept: of it, only what is changed here is copied (its
    // company, sized; its entities, given the canon's), and the shared rules too go to compose uncopied, which writes
    // into neither (ModuleCompiler.instantiate lowers into a module of its own: AX-04, test/frozen-modules).
    const made = kept ?? this.compiled({ context: vocabulary, key, own, mine, combined,
      valued: sources.some(Boolean), reads, part: !!host });
    const composed = ModuleBundle.owned(CompiledModules.filed(made, own.map(f => f.path))), told = made.told;
    // Each act it names bound among its own and the shared rules', or refused where it was written (OR-7968).
    ModuleBundle.sized(composed, options.party); ActionBinding.of(request.id, host, composed, combined);
    const staged = await StagedSituations.read(composed, source, own, { manifest, rules: combined, seed, id });
    // What it names of the canon is given it, and bound as the world's own (see ModuleCanon).
    const given = ModuleCanon.give(composed, manifest.canon ?? [], canon, path);
    const bound = given.length ? { ...manifest, globals: [...manifest.globals ?? [], ...given] } : manifest;
    // A module read before (and kept parsed) puts its own kinds back for the campaign being assembled.
    ModuleBundle.catalogs([vocabulary, options.vocabulary], [combined.catalog, composed.catalog]);
    let draft: ModuleDraft, imports: Record<string, string>;
    const rolled = { n: 0 }, header = host && !request.whole ? ModuleExtension.header(host.module, host.record.id,
      composed, { rules: combined, globals: bound.globals ?? [], ...request.lean ? { lean: true } : {} }) : undefined;
    try {
      const instance = ModuleAssembly.compose(header?.module ?? composed, combined, generated,
        { seed, kinds: options.kinds, vocabulary, rolled, ...header ? { declared: header.declared } : {},
          owing: options.owed?.owing(e => Diagnostics.explain(e, own, rules)) });
      ModuleCanon.settle(instance.module, given); StagedSituations.check(staged, instance.module, own);
      if (told.length) { instance.campaign = { ...instance.campaign!, shadows: told }; }
      imports = this.imports(options.unbound ? { ...bound, optional: bound.imports } : bound, request,
        host ? options.installed?.filter(m => m !== host.record) : options.installed, instance.module);
      // What its stagings are bound to is exported for them, a relation bound as a role among it (KX-03).
      const exports = StagedSituations.exports(ModuleExports.locals(manifest.exports), staged);
      draft = new ModuleNamespace(instance, combined, { id, seed, imports,
        globals: bound.globals ?? [], exports, kinds: options.kinds, lent: header?.lent }).draft();
      ModuleExtension.drafted(draft, { host, rolled: rolled.n, compiled: instance.module, own: composed, request });
      ModuleSymbols.prepare(draft, { id: draft.id, context: vocabulary, imports, source, module: instance.module,
        requested: request.imports, exports: { ...exports, ...manifest.exports }, installed: options.installed,
        unbound: options.unbound,
        mine, files: own, rules, declared: sources, parse: this.parsed.bind(this), parseOwn: this.own.bind(this) });
    } catch (error) {
      throw Diagnostics.explain(error, own, rules);
    }
    draft.roles = options.unbound ? [] : RoleRequirements.bind(manifest.roles ?? {}, imports, manifest.optional);
    return ModuleDrafts.finish(draft, { request, manifest, staged, laid: laying.record });
  }
  // A module's files read: its own, then the shared rules it is read with; and the texts of all, in that order.
  static async files(manifest: BundleManifest, path: string, source: BundleSource, canonless?: boolean) {
    const { situations, rules } = await StandardRules.paths(manifest, path, source, canonless);
    const texts = await ModuleFiles.read({ manifest, path, source, situations, rules });
    const files = [...situations, ...rules].map((p, i) => ({ path: p, text: texts[i]! }));
    return { texts, own: files.slice(0, situations.length), rules: files.slice(situations.length) };
  }
  // A module's own files joined, and what it names that the shared rules name too made its own, within it (see
  // ModuleShadow); kept by its texts and the rules' edition.
  // A module of a generator's values naming a shared rule's own (none does) is refused: renamed in the text, the
  // values would be read where their lines are no more.
  // reads: what reading its files and the shared rules asked of the kinds (see CompiledModules). part: a part of a
  // module (ModuleExtension), whose lines told instead of its host's are lowered as it joins the host.
  private static compiled(at: { context: VocabularyContext; key: string; own: SourceFile[];
    mine: Module[]; combined: Module; valued: boolean; reads: KindReads; part?: boolean }): Compiled {
    const { context, key, own, mine, combined } = at;
    const made = context.reading(() => {
      const local = context.fork();
      local.install(ModuleKinds.merge(...mine.map(m => m.catalog)).catalog);
      const parsed = this.merge(local, mine, at.part), shadowed = ModuleShadow.shared(parsed, combined);
      if (at.valued && shadowed.functions.length) {
        throw new Error(`A module declared in part as values names the shared rules' ${shadowed.functions.join(', ')}`);
      }
      let module = parsed;
      if (shadowed.functions.length) {
        module = this.merge(local, own.map(f => SemanticRecords.filed(
          this.parsed(local, { ...f, text: ModuleShadow.text(f.text, shadowed) }), f.path)), at.part);
      }
      module = ModuleShadow.apart(module, shadowed);
      return { module, id: mine[0]!.id, told: ModuleShadow.told(shadowed), files: own.map(f => f.path) };
    });
    const dependencies = context.apart([...at.reads, ...made.reads], made.value.module.catalog);
    const reads = [...new Map([...dependencies].reverse())];
    CompiledModules.set(context, key, made.value, reads);
    return made.value;
  }
  // A company of one to three is of as many as are chosen for it, within those: a campaign of three had been refused
  // a module written for one ("Choose 1 companions"), and the Lull kept a copy of its company for its tests (its F12,
  // LUL-09). Chosen by no one, it is of the fewest.
  private static owned(m: Module): Module {
    return { ...m, entities: [...m.entities], ...m.company ? { company: { ...m.company } } : {} };
  }
  private static sized(module: Module, chosen?: number) {
    const c = module.company;
    if (!c?.most || chosen === undefined) { return; }
    if (chosen < c.size || chosen > c.most) { throw new Error(`Choose ${c.size} to ${c.most} companions`); }
    c.size = chosen;
  }
}
