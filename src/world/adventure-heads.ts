import { DeclarationParses, DeclaredLines, type Module, ModuleSource, ParseCache, SceneModules, TextHash }
  from 'kyr-lang';
import type { BundleSource } from '../campaign/bundle-source';
import { HeadDrafts } from '../campaign/head-drafts';
import type { BundleManifest, BundleRequest } from '../campaign/module-bundle';
import { OverlayBundleSource } from '../campaign/overlay-bundle-source';
import type { Country } from './countries';
import { AdventureHearsay } from './adventure-hearsay';
import { AfarWord } from './afar-word';
import { Provinces } from './provinces';
import { RegionWriter, type Region } from './region-writer';
import type { Placement, ScenarioManifest } from './world-assembler';
import fitted from '../../data/adventures/heads.json';

// An adventure's head (OR-9541, OR-8125; the owner, 14 December: every adventure "loaded just to the point of 'initial
// hooks and key places/faces' so that the topological connections within the hex are immutable from the jump"): its
// places and the ways between them, its key place or face (countries.json's marker), and what those name of its
// declarations (a fact a place is hidden until, a thing at it, a person a passage waits on), under the ids its whole
// installation gives them. Read from its own files, its scripts lowered, and written by no author. Installed as the
// province's installation as the world is drawn (WorldAssembler), its whole joins it later as a part
// (ModuleExtension, BundleRequest.whole: compiled as itself, named under the head's namespace, drawn on its random
// identity, completing what the head declared), the first time a company stands at a way in (Frontier.author). A
// world with its heads and their wholes is the world with the wholes alone (test/consequence-census).
// Its acts, rules, talk and pursuits are the whole's: a head declares, and does nothing.
type Read = { file: string; line: number; chunk: string; key?: string }[];
// What a head leaves out to compile without the rest (by kind:name), and the facts it declares in place of an act's
// (data/adventures/heads.json, written by bun scripts/adventure-heads.ts --write).
export interface Mends { drop: string[]; facts: string[] }
export class AdventureHeads {
  static readonly fitted: Readonly<Record<string, Mends>> = fitted;
  // A fact it declares in place of an act's, as a value (ModuleSource), never Kyr written to be read back.
  private static readonly made = { generator: 'AdventureHeads', construct: 'Entity' };
  // What a head begins from, and what it takes in besides where they name it: what is declared, never what is done.
  private static readonly words =
    /^(Entity|Relation|Measure|Query|Kind|Item|Thing|Species|Place|Passage|Discovery|Person)\s+(\w+)/;
  // A script's declaration lowered as values (SceneLowering: DeclaredLines.mark), by its field and id; a flag of its
  // front matter by its name, which a way of the script's may be open by.
  private static readonly values =
    /^\{"field":\{"field":"(person|thing|place|passage|item|entity|relation)","value":\{"(?:id|name)":"(\w+)"/;
  private static value(c: string): string | undefined {
    return c.startsWith(DeclaredLines.mark) ? c.slice(DeclaredLines.mark.length) : undefined;
  }
  // The first settlement an adventure declares, which its head exports for those who have heard of it to name
  // (AdventureHearsay).
  private static readonly town = /^Place (\w+) "[^"]*" is settlement\b/;
  private static seat(chunks: string[]): string | undefined {
    for (const c of chunks) {
      const value = this.value(c), at = value === undefined ? this.town.exec(c)?.[1]
        : /"kind":"settlement"/.test(value) ? this.values.exec(value)?.[2] : undefined;
      if (at) { return at; }
    }
    return undefined;
  }
  // The name a chunk declares, of the kinds a head may take in, and its kind.
  private static declared(c: string): { kind: string; name: string } | undefined {
    const value = this.value(c), m = value === undefined ? this.words.exec(c) : this.values.exec(value);
    return m ? { kind: m[1]!.toLowerCase(), name: m[2]! } : undefined;
  }
  private static key(c: string): string | undefined {
    const d = this.declared(c);
    return d && `${d.kind}:${d.name}`;
  }
  // The names a chunk uses: outside its strings, or, lowered as values, its strings that are names.
  private static uses(c: string): string[] {
    return this.value(c) !== undefined ? [...c.matchAll(/"(\w+)"/g)].map(m => m[1]!)
      : c.replace(/"(?:[^"\\]|\\.)*"/g, '').match(/\b\w+\b/g) ?? [];
  }
  // The adventure's own files lowered (its scripts as the Kyr they lower to), each split at its declarations.
  private static async lowered(base: BundleSource, country: Country) {
    const path = base.resolve(`data/adventures/${country.bundle}`), dir = path.replace(/[^/]*$/, '');
    const manifest = JSON.parse(await base.read(path)) as BundleManifest & { source: string | string[] };
    const own = Array.isArray(manifest.source) ? manifest.source : [manifest.source];
    const paths = own.map(s => base.resolve(s, path));
    const lowered = await SceneModules.lower(paths, await Promise.all(paths.map(p => base.read(p))), base);
    const read = own.map((s, i) => {
      const split = DeclarationParses.split(lowered[i]!, true);
      if (!split) { throw new Error(`${country.id}: ${s} does not split at its declarations`); }
      // A script's declarations lowered as values are one line each, which the split reads as one run.
      const mark = DeclaredLines.mark;
      const chunks = split.chunks.flatMap(c => c.text.split(mark).map((t, j) => j ? mark + t : t))
        .map(c => c.startsWith(mark) ? mark + c.slice(mark.length).trim() : c.trim()).filter(c => c && c !== mark);
      return { s: s.endsWith('.kyr') ? s : `${s}.kyr`, head: split.head, chunks };
    });
    return { manifest, dir, read };
  }
  // The head's files beside the adventure's own (its manifest, and a .kyr for each of its files), by path.
  static async files(base: BundleSource, country: Country,
    mends: Mends = this.fitted[country.id] ?? { drop: [], facts: [] })
    : Promise<{ bundle: string; files: Record<string, string>; read: Read }> {
    const { manifest, dir, read } = await this.lowered(base, country), dropped = new Set(mends.drop);
    const globals = new Set(manifest.globals ?? []);
    const all = read.flatMap(r => r.chunks).filter(c => !dropped.has(this.key(c) ?? c));
    const named = new Map<string, string[]>();
    for (const c of all) { const d = this.declared(c); if (d) { named.set(d.name, [...named.get(d.name) ?? [], c]); } }
    const taken = new Set(all.filter(c => {
      const d = this.declared(c);
      return d && (['place', 'passage'].includes(d.kind) || d.name === country.marker
        || (d.kind === 'entity' && globals.has(d.name)));
    }));
    for (let more = [...taken]; more.length;) {
      const words = new Set(more.flatMap(c => this.uses(c)));
      more = [...words].flatMap(w => named.get(w) ?? []).filter(c => !taken.has(c));
      for (const c of more) { taken.add(c); }
    }
    const files: Record<string, string> = {}, declared = new Set<string>(), lines: Read = [];
    for (const [i, r] of read.entries()) {
      const chunks = [...r.chunks.filter(c => taken.has(c)),
        ...i ? [] : mends.facts.map(f => ModuleSource.entity(this.made, f, 'fact', '').trim())];
      for (const c of chunks) { const d = this.declared(c); if (d) { declared.add(d.name); } }
      let line = r.head.split('\n').length + 1;
      for (const c of chunks) {
        lines.push({ file: r.s, line, chunk: c, key: this.key(c) }); line += c.split('\n').length;
      }
      files[`${dir}head/${r.s}`] = `${r.head}\n${chunks.join('\n')}\n}\n`;
    }
    const imports = (manifest.imports ?? []).filter(i => declared.has(i));
    // Its exports of its own declarations: never what it imports (the company), which the world's own company part,
    // installed after it as the world is assembled, would read as the head's.
    const exports = Object.fromEntries(Object.entries(manifest.exports ?? {}).filter(([, v]) => {
      const entity = typeof v === 'string' ? v : (v as { entity: string }).entity;
      return declared.has(entity) && !imports.includes(entity);
    }));
    exports.seat = this.seat(all) ?? exports.region!;
    files[`${dir}head/module.json`] = JSON.stringify({ ...manifest, source: read.map(r => r.s), imports, exports,
      rules: [manifest.rules ?? []].flat().map(r => r.includes('.') ? `../${r}` : r),
      optional: (manifest.optional ?? []).filter(i => imports.includes(i)),
      roles: Object.fromEntries(Object.entries(manifest.roles ?? {}).filter(([k]) => imports.includes(k))),
      chart: undefined });
    return { bundle: `${dir}head/module.json`, files, read: lines };
  }
  // The head's files as they were derived before, kept where the process keeps its parses by the content of what they
  // are derived from (the adventure's own texts, its mends, and what lowers its scripts) and by how its declarations
  // are written (ModuleSource.mode: as values, or as their Kyr), so that a world drawn reads the adventures and lowers
  // none (OR-9821: 35 s of a cold drawing, and the lowerings held after). Its lines (read) are the fitting's alone, and
  // are not kept.
  private static async kept(base: BundleSource, country: Country): Promise<{ bundle: string;
    files: Record<string, string> }> {
    const store = ParseCache.store;
    if (!store) { return this.files(base, country); }
    const path = base.resolve(`data/adventures/${country.bundle}`), manifest = await base.read(path);
    const own = [(JSON.parse(manifest) as BundleManifest).source].flat().map(s => base.resolve(s, path));
    const shared = [SceneModules.phrasesPath, SceneModules.namesPath].map(p => base.resolve(p));
    const texts = await Promise.all([...own, ...shared].map(p => base.read(p)));
    const from = [country.marker, JSON.stringify(this.fitted[country.id]), manifest, ...texts];
    const key = `\u0006head:${store.edition ?? ''}:${ModuleSource.mode}:${TextHash.of(from.join('\u0001'))}`;
    // Kept under each file's name alone, wherever the adventure lies (KeptFiles: every checkout reads the one kept).
    const dir = `${path.replace(/[^/]*$/, '')}head/`;
    let files = store.get(key) as unknown as Record<string, string> | undefined;
    if (!files) {
      const made = await this.files(base, country);
      files = Object.fromEntries(Object.entries(made.files).map(([f, text]) => [f.slice(dir.length), text]));
      store.set(key, files as unknown as Module);
    }
    return { bundle: `${dir}module.json`,
      files: Object.fromEntries(Object.entries(files).map(([f, text]) => [`${dir}${f}`, text])) };
  }
  // Whether a world is drawn with them: turned off only to measure what they cost (scripts/performance/heads-start),
  // or to compare a world with one that has none (test/consequence-census, scripts/adventure-heads).
  static drawing = true;
  // The heads of a country's provinces: their requests, in its order. One made ahead (HeadDrafts.built) names the
  // adventure's own bundle, of which nothing is read; another's files are derived, and written among the world's
  // (files) for it to be made of them.
  static async drawn(base: BundleSource, region: Region, files: Record<string, string>): Promise<BundleRequest[]> {
    if (!this.drawing || !region.provinces?.length) { return []; }
    const ahead = HeadDrafts.ahead();
    return Promise.all(region.provinces.map(async p => {
      const country = Provinces.country(p.country);
      if (ahead.has(Provinces.install(country.id))) {
        return this.request(country, base.resolve(`data/adventures/${country.bundle}`));
      }
      const head = await this.kept(base, country);
      Object.assign(files, head.files);
      return this.request(country, head.bundle);
    }));
  }
  // Set among a world's requests, after all it has so far, and what the first town has heard of them after them.
  static async into(requests: BundleRequest[], base: BundleSource, region: Region, at: { files: Record<string, string>;
    placements: readonly Placement[]; from: readonly { manifest: ScenarioManifest }[] }) {
    for (const head of await this.drawn(base, region, at.files)) { requests.push(head); }
    AdventureHearsay.into(requests, region, at.files, AfarWord.of(at.placements, at.from, RegionWriter.id));
  }
  // The head's request, for a world's manifest: the province's installation, set within the first country.
  static request(country: Country, bundle: string): BundleRequest {
    return { id: Provinces.install(country.id), bundle, imports: { party: `${RegionWriter.id}.party` }, chapter: true,
      within: `${RegionWriter.id}__region`, head: true };
  }
  // Its whole's request, joining the head installed (Frontier.author).
  static whole(request: BundleRequest): BundleRequest {
    return { ...request, id: `${request.id}whole`, under: request.id, whole: true };
  }
  // Whether a province's installation is its head alone, its whole not yet joined to it.
  static headOnly(installations: readonly { id: string; head?: boolean }[], install: string): boolean {
    return !!installations.find(m => m.id === install)?.head;
  }
  // A head fitted (bun scripts/adventure-heads.ts): installed by install, and each refusal mended (mend) until it is
  // taken. The mends it took.
  static async fit(base: BundleSource, country: Country,
    install: (request: BundleRequest, source: BundleSource) => Promise<void>): Promise<Mends> {
    const mends: Mends = { drop: [], facts: [] };
    for (let tries = 0; ; tries++) {
      const { bundle, files, read } = await this.files(base, country, mends);
      try {
        await install(this.request(country, bundle), new OverlayBundleSource(base, files));
        return mends;
      } catch (error) {
        const m = this.mend(error, read);
        if (!m || tries > 60) { throw error; }
        if (m.drop) { mends.drop.push(m.drop); }
        if (m.fact) { mends.facts.push(m.fact); }
      }
    }
  }
  // What a refused head's compiling says to leave out (by kind:name): the declaration at the line it names, or one
  // that asks of a function the head no longer declares; or the fact a place is hidden until, declared by an act.
  static mend(error: unknown, read: Read): { drop?: string; fact?: string } | undefined {
    const text = String(error), at = /\/head\/([^:]+):(\d+)/.exec(text);
    if (at) {
      const line = Number(at[2]), mine = read.filter(r => r.file === at[1] && r.line <= line).at(-1);
      return mine ? { drop: mine.key ?? mine.chunk } : undefined;
    }
    const fact = /until (\w+), which is not a fact/.exec(text)?.[1]
      ?? /(?<!head\/[^:]*):\d+: Invalid argument (\w+) in revealedBy\(/.exec(text)?.[1];
    if (fact) { return { fact }; }
    const unknown = /Unknown function or arity: (\w+)\(/.exec(text)?.[1];
    const using = unknown && read.find(r => new RegExp(`\\b${unknown}\\(`).test(r.chunk));
    return using ? { drop: using.key ?? using.chunk } : undefined;
  }
}
