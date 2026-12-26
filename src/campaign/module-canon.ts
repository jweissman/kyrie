import { type Entity, type Module, ModuleParser, type ReadAmong, SceneModules, type VocabularyContext, WorldMade }
  from 'kyr-lang';
import type { BundleSource } from './bundle-source';

// What the canon declares: the ids that are the world's (its manifest's globals), and each one's declaration.
export interface CanonDeclarations { ids: Set<string>; entities: Map<string, Entity>; catalog?: Module['catalog'] }
// The canon as it is written: its files' words, and the ids that are the world's.
interface CanonText { key: string; globals: string[]; texts: string[] }
// The world's canon, data/imbar: Imbar, the planes beyond it and their thresholds, and the names (the College of Dun
// Rì, its House of Doors, the world events) that every world holds before any module is installed (see
// CanonInstall). A module names those it uses in its manifest's "canon", and is given their declarations from this
// one source, bound to the world's own: it writes no stand-in, and declares none of them itself. It may set regions
// of its own within a canonical plane, join its ways to a canonical threshold, and say of a canonical identity where
// it is seated (seatOf); it puts no law on a canonical place, which would hold for every author's places within it.
export class ModuleCanon {
  static readonly id = 'canon';
  static readonly path = 'data/imbar/module.json';
  // Imbar, the material world: every country is a region within it, generated or authored, and a place an author set
  // in no plane is in it too (see Passages.transition, and ModuleBundle.nest).
  static readonly imbar = 'imbar';
  // Its files as each source has them, read once; and what they come to, kept by their words and by what the reading
  // asked of the kinds it was read among (ReadAmong), as every parse is (ParseCache): kept by the source alone, the
  // canon read among one installation's kinds had been given to the next, whose own of that name mean another thing
  // (OR-8711).
  private static readonly sources = new WeakMap<BundleSource, Promise<CanonText | undefined>>();
  private static readonly parsed = new Map<string, ReadAmong<CanonDeclarations>[]>();
  static request(source: BundleSource): { id: string; bundle: string } {
    return { id: ModuleCanon.id, bundle: source.resolve(ModuleCanon.path) };
  }
  static is(path: string, source: BundleSource): boolean { return path === source.resolve(ModuleCanon.path); }
  // The canon a source holds, its files read once for it; none, for a source without data/imbar (a test's handful of
  // files).
  static async declarations(
    source: BundleSource, vocabulary: VocabularyContext,
  ): Promise<CanonDeclarations | undefined> {
    let read = this.sources.get(source);
    if (!read) { read = this.read(source); this.sources.set(source, read); }
    const written = await read;
    if (!written) { return undefined; }
    const key = `${vocabulary.id}\u0000${written.key}`, variants = this.parsed.get(key);
    let canon = vocabulary.kept(variants);
    if (!canon) {
      canon = vocabulary.reading(() => this.made(written, vocabulary.fork()));
      this.parsed.set(key, vocabulary.keep(variants, canon));
    }
    vocabulary.install(canon.value.catalog);
    return canon.value;
  }
  private static async read(source: BundleSource): Promise<CanonText | undefined> {
    const path = source.resolve(ModuleCanon.path);
    const text = await source.read(path).catch(() => undefined);
    if (text === undefined) { return undefined; }
    const manifest = JSON.parse(text) as { source: string | string[]; globals?: string[] };
    const files = typeof manifest.source === 'string' ? [manifest.source] : manifest.source;
    const texts = await SceneModules.texts(files.map(f => source.resolve(f, path)), source);
    return { key: [text, ...texts].join('\u0000'), globals: manifest.globals ?? [], texts };
  }
  private static made({ globals, texts }: CanonText, local: VocabularyContext): CanonDeclarations {
    const modules = texts.map(text => {
      const module = ModuleParser.parseWithin(local, text);
      local.install(module.catalog);
      return module;
    });
    const entities = modules.flatMap(module => module.entities);
    const items = Object.assign({}, ...modules.map(module => module.catalog?.items ?? {}));
    const species = Object.assign({}, ...modules.map(module => module.catalog?.species ?? {}));
    const peoples = Object.assign({}, ...modules.map(module => module.catalog?.peoples ?? {}));
    const callings = Object.assign({}, ...modules.map(module => module.catalog?.callings ?? {}));
    const catalog = {
      ...Object.keys(items).length ? { items } : {},
      ...Object.keys(species).length ? { species } : {},
      ...Object.keys(peoples).length ? { peoples } : {},
      ...Object.keys(callings).length ? { callings } : {},
    };
    return { ids: new Set(globals), entities: new Map(entities.map(e => [e.id, e])),
      ...Object.keys(catalog).length ? { catalog } : {} };
  }
  // The declarations a module names in its "canon", given to it with the canonical places they lie within and those
  // within them (a plane's threshold comes with the plane): the ids given, which it binds as globals. A module that
  // declares a canonical id itself is refused, as is one naming what the canon does not declare.
  static give(module: Module, names: string[], canon: CanonDeclarations | undefined, path: string): string[] {
    if (!canon) {
      if (names.length) { throw new Error(`${path} names the canon (${names.join(', ')}), but there is no data/imbar`); }
      return [];
    }
    const own = module.entities.find(e => canon.ids.has(e.id));
    if (own) {
      throw new Error(`${path} declares ${own.id}, which is the canon's (data/imbar): name it in the manifest's `
        + '"canon", and declare it nowhere');
    }
    const unknown = names.find(n => !canon.ids.has(n));
    if (unknown) { throw new Error(`${path} names ${unknown} in its "canon", which data/imbar does not declare`); }
    const given = [...canon.ids].filter(id => names.some(n => this.line(canon, id).includes(n)
      || this.line(canon, n).includes(id)));
    module.entities.push(...given.map(id => structuredClone(canon.entities.get(id)!)));
    return given;
  }
  // A canonical entity and the canonical places it lies within, nearest first.
  private static line(canon: CanonDeclarations, id: string): string[] {
    const line: string[] = [];
    for (let at: string | undefined = id; at && !line.includes(at); at = canon.entities.get(at)?.space?.parent) {
      line.push(at);
    }
    return line;
  }
  // The module, composed, as it may stand beside the canon: with no law on a canonical place, and without what its
  // places' setting says of the canon's (indoors, settled), which the canon's own installation has said already and
  // which an installation may not say again of what it imports.
  static settle(module: Module, given: string[]) {
    if (!given.length) { return; }
    const ours = new Set(given), changes = [...module.initial, ...(module.rules ?? []).flatMap(r => r.effects),
      ...module.actions.flatMap(a => WorldMade.written([...a.success, ...a.failure]))];
    const law = changes.find(c => c.call.name === 'law' && ours.has(c.call.args[0] ?? ''));
    if (law) {
      throw new Error(`law(${law.call.args.join(', ')}): a module puts no law on a place of the canon (data/imbar), `
        + 'which would hold for every author\'s places within it; put it on a place of its own');
    }
    module.initial = module.initial.filter(c => !(['indoors', 'settled'].includes(c.call.name)
      && ours.has(c.call.args[0] ?? '')));
  }
}
