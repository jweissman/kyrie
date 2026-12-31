import type { MercyPhrases } from './mercy-phrases';
import { FrontMatter } from './front-matter';
import { SceneValues } from './scene-values';
import { SceneNames } from './scene-names';
import { ScenePages, type PageWhere } from './scene-pages';
import { SceneScript } from './scene-script';
import { SceneMap, type SceneLine } from './scene-map';
import { SceneDeclarations } from './scene-declarations';
import { sections, type Beat, type Seam, type SceneFile, type ScenePage } from './scene-types';
import { Wikilinks, type WikiIndex } from './wikilinks';
import { KyrText } from './kyr-text';
import { KeptLowerings } from './kept-lowerings';
import { SceneActNames } from './scene-act-names';
import { SceneOptions } from './scene-options';
import { SceneLinks, type ShutPage } from './scene-links';
import { SceneGlossary } from './scene-glossary';
import { SceneAims } from './scene-aims';
import { SceneStakes } from './scene-stakes';
import { SceneClaims } from './scene-claims';
import { SceneRisks } from './scene-risks';
import { SceneCounters } from './scene-counters';
import { SceneHeads } from './scene-heads';
import { SceneCast } from './scene-cast';
import { SceneSets } from './scene-sets';
import { SceneSockets } from './scene-sockets';
import { SceneSources } from './scene-sources';

// The scene script lowered to World Kyr (OR-5630;
// doc/design/direction-2026-12-01-authoring.md (archived: docs-prune-2026-12-28)): every .scene file of
// a module read at once (its cast and sets are the module's), each lowered to a Module of World Kyr, page by page
// (ScenePages), its acts through Mercy's phrases (data/rules/scene.mercy). Kyr stays the one language that runs: what
// this writes is what `kyrie scene lower` prints, and what the module compiles. Its seams are every line the engine
// can only fictionalise, each with the capability it asks for; one that cannot be lowered at all fails the module.
export interface SceneText { file: string; text: string }
// map: for each line of the Kyr, the script's line it came from (0 where none: the module's own head), and whether it
// is a fenced line written as it stands (so its column is the script's, less the module's indent).
export interface LoweredScene { file: string; kyr: string; map: SceneLine[] }
export interface SceneCounts { files: number; lines: number; fences: number; fenceLines: number; inline: number;
  pages: Record<string, number> }
// shut: each page a choice's link may leave shut, with the facts missing (SceneLinks), for the lint to say.
export interface SceneLowered { modules: LoweredScene[]; seams: Seam[]; counts: SceneCounts; shut: ShutPage[];
  origins: Record<string, { file: string; line: number }> }
export class SceneLowering {
  // A wikilink in a line (`[[label|Entry]]`) is resolved against the encyclopedia's names (links), before anything is
  // read, and fails the module at its line where the encyclopedia holds no such entry, or none is given.
  // kyr: the module's own Kyr beside its scripts, whose people, places and things the scripts name (SceneNames.of).
  static lower(texts: readonly SceneText[], phrases: MercyPhrases, links?: WikiIndex, kyr: readonly string[] = [])
    : SceneLowered {
    return KeptLowerings.of(texts, { phrases, ...links ? { links } : {}, kyr },
      () => this.lowering(texts, phrases, links, { kyr }));
  }
  // What a folder's scripts declare, as their lowering declares it, and no page's play lowered (SceneDeclarations:
  // OR-8411): its head's declarations, its fenced Kyr, its PERSON and THING pages. Never kept: a reader of the whole
  // lowers it whole.
  static declarations(texts: readonly SceneText[], phrases: MercyPhrases, links?: WikiIndex): LoweredScene[] {
    return this.lowering(texts.map(t => ({ ...t, text: SceneDeclarations.reduced(t.text, t.file) })), phrases, links,
      { only: true }).modules;
  }
  // only: the declarations alone (SceneDeclarations); kyr: the module's own Kyr beside its scripts (SceneNames.of).
  private static lowering(texts: readonly SceneText[], phrases: MercyPhrases, links?: WikiIndex,
    { only = false, kyr = [] }: { only?: boolean; kyr?: readonly string[] } = {}): SceneLowered {
    try {
      return this.lowered(texts.map(t => ({ ...t, text: Wikilinks.lines(t.text, links, t.file) })), phrases, only, kyr);
    } catch (error) {
      if (!(error instanceof Error)) { throw error; }
      const said = SceneMap.column(error.message, texts);
      throw said === error.message ? error : new Error(said, { cause: error });
    }
  }
  private static lowered(texts: readonly SceneText[], phrases: MercyPhrases, only = false, kyr: readonly string[] = [])
    : SceneLowered {
    const files = this.joined(texts.map(t => SceneScript.read(t.text, t.file))), names = SceneNames.of(files, kyr);
    const { open, done } = this.flags(files), seams: Seam[] = [], declared = new Map<string, string>();
    const shut: ShutPage[] = [], acts = new SceneActNames(files);
    const origins: SceneLowered['origins'] = {};
    const counts: SceneCounts = { files: files.length, lines: texts.reduce((n, t) => n + t.text.trimEnd().split('\n').length, 0),
      fences: 0, fenceLines: 0, inline: 0, pages: {} };
    const modules = files.map((f, i) => {
      const out: string[] = [], from: PageWhere['from'] = [], before = new Set(declared.keys());
      const pages = f.pages.filter(p => !sections.includes(p.kind)), glossary = SceneGlossary.of(f);
      const at: PageWhere = { file: f.file, names, phrases, seams, declared, who: 'party', page: '', front: f.front, out,
        from, open, done, counts, origins, order: pages.map(p => SceneNames.ident(p.id)),
        heads: SceneLinks.heads(pages), shut, acts,
        counters: SceneCounters.of(f.front, declared) };
      // `gear: …`: the company's gear taken from it at the start, laid where the opening's manifest holds it, by the
      // opening's own slot ({held}: StockOpenings.write).
      if (f.front.gear) { declared.set('held', '{held}'); }
      // `company: You`: the company the script's you is, where the script stands alone (the oubliette, OR-8097): its
      // module's party, as an opening's module is bound to it. A brick's is always its host's.
      const company = f.front.company?.trim() ?? (f.front.order && 'You');
      if (company) { declared.set('company', SceneValues.entity('party', 'group', company)); }
      // `bound: merchant (the store-keeper)`: whoever of the world around it the script names, declared as its
      // installation binds them (an opening's binds), never a Person of its own: who they are is the world's. A brick
      // says what else it needs of where it stands (SceneSockets: a place, a mark, another brick).
      this.sockets(f, texts[i]!.text);
      for (const b of SceneValues.bound(f.front.bound)) { declared.set(`bound_${b.id}`, b.kyr); }
      // `claims:` and `facts:`: what its people hold true, and what tells for or against it (belief.kyr).
      for (const d of SceneClaims.lower(f.front, names, f.file)) { declared.set(`claim_${declared.size}`, d); }
      // `flags:`: the facts the script keeps for itself, declared by the glossary that names them.
      if (f.front.flags && !glossary) { throw new Error(`${f.file}: flags: with no glossary to name them`); }
      // And the conditions it defines, each a query (OR-8434).
      for (const d of glossary?.queries() ?? []) { declared.set(`query_${declared.size}`, d); }
      for (const d of glossary?.declared(SceneNames.list(f.front.flags ?? '')) ?? []) {
        declared.set(`flag_${declared.size}`, d);
      }
      // `harms:`: what a thing of the script's may hurt with, said as a choice's risk is.
      SceneRisks.harms(f.front, { file: f.file, declared });
      if (f.front.start && !glossary) { throw new Error(`${f.file}: start: with no glossary to say it in`); }
      // `start:`: what is so before the first page, in the glossary's phrases.
      for (const d of glossary?.start(f.front.start ?? '') ?? []) { declared.set(`start_${declared.size}`, d); }
      SceneHeads.glossary = glossary;
      try {
        // The cast in words (## Cast): each a Person, and what is so of them at the start.
        for (const d of SceneCast.lower(f, names)) { declared.set(`cast_${declared.size}`, d); }
        // The sets in words (## Places, ## Ways, ## Things).
        for (const d of SceneSets.lower(f, names)) { declared.set(`set_${declared.size}`, d); }
        // What is at stake (## Stakes): its Situation.
        for (const d of SceneStakes.lower(f, names, origins)) { declared.set(`stakes_${declared.size}`, d); }
        // The aims it offers (## Aims): its Objectives.
        for (const d of SceneAims.lower(f, names)) { declared.set(`aims_${declared.size}`, d); }
        f.lead.forEach(b => { this.fenced(b, { ...at, counts }); });
        for (const page of pages) {
          counts.pages[page.kind] = (counts.pages[page.kind] ?? 0) + 1;
          page.beats.forEach(b => { this.fenced(b, { ...at, counts }); });
          if (only && page.kind !== 'PERSON' && page.kind !== 'THING') { continue; }
          if (SceneOptions.has(page)) { SceneOptions.lower(page, at); } else { ScenePages.lower(page, at); }
        }
      } finally { SceneHeads.glossary = undefined; }
      // Where its sections' told lines were written, beside its pages' (SceneSources): a page's own stands.
      for (const [id, o] of Object.entries(SceneSources.of(f, names))) { origins[id] ??= o; }
      const own = [...declared].filter(([k]) => !before.has(k)).map(([, v]) => v);
      const flags = i ? [] : [...open].map(p => SceneValues.relation(`${p}_open`, ['group']))
        .concat([...done].map(p => SceneValues.relation(`${p}_done`, ['group'])));
      const head = [...flags, ...own].map(() => ({ line: 0 }));
      const lowered = { file: f.file, ...this.module(f, [...flags, ...own, ...out], [...head, ...from]) };
      SceneMap.keep(lowered.kyr, f.file, lowered.map, texts[i]!.text);
      return lowered;
    });
    this.linked(files); acts.read([...texts.map(t => t.text), ...kyr]);
    return { modules, seams, counts, shut, origins };
  }
  // What a front matter says wrongly of its brick or its sockets, said at the line that says it.
  private static sockets(f: SceneFile, text: string): void {
    const wrong = SceneSockets.wrong(f.front);
    if (!wrong) { return; }
    throw new Error(`${f.file}:${FrontMatter.line(text, wrong.key, wrong.name)}: ${wrong.said}`);
  }
  // A person's own file (.persona) joins the module its folder's scripts are (their id and title), unless it names one.
  private static joined(files: SceneFile[]): SceneFile[] {
    const host = files.find(f => !f.persona);
    return files.map(f => {
      if (!f.persona || f.front.id) { return f; }
      if (!host) { throw new Error(`${f.file}:1: a persona with no script beside it names its module (module: <id>)`); }
      const id = host.front.module ?? host.front.id, title = f.front.title ?? host.front.title;
      return { ...f, front: { ...id ? { id } : {}, ...title ? { title } : {} } };
    });
  }
  // World Kyr in place, as written, from its line on.
  private static fenced(b: Beat, at: PageWhere & { counts: SceneCounts }): void {
    if (b.kind !== 'fence') { return; }
    at.out.push(b.text.trimEnd()); at.from.push({ line: b.line, fence: true });
    at.counts.fences++; at.counts.fenceLines += b.lines;
  }
  // The lowered text of each file, failing where a line cannot be lowered (an act no phrase reads).
  static texts(texts: readonly SceneText[], phrases: MercyPhrases, links?: WikiIndex, kyr: readonly string[] = [])
    : LoweredScene[] {
    const lowered = this.lower(texts, phrases, links, kyr), errors = lowered.seams.filter(s => s.error);
    if (errors.length) {
      throw new Error(errors.map(s => `${s.file}:${s.line}: ${s.text} is no act: wants ${s.wants}`).join('\n'));
    }
    return lowered.modules;
  }
  private static module(f: SceneFile, body: string[], from: PageWhere['from']): { kyr: string; map: SceneLine[] } {
    // An installation's id is letters and figures: `wayworn-cult` is the module wayworncult.
    const id = (f.front.module ?? f.front.id ?? 'scene').split('.')[0]!.toLowerCase().replace(/[^a-z0-9]/g, '');
    const title = f.front.title ?? f.front.id ?? id;
    const indented = body.flatMap(d => d.split('\n')).map(l => l ? `  ${l}` : l);
    // Each declaration's lines from its script line; a fence's line by line.
    const map: SceneLine[] = body.flatMap((d, i) => d.split('\n').map((_l, j) => from[i]?.fence
      ? { line: from[i]!.line + j, fence: true } : { line: from[i]?.line ?? 0, fence: false }));
    const description = f.front.description ? [`  Description ${JSON.stringify(f.front.description)}.`] : [];
    return { kyr: KyrText.module(id, title, [...description, ...indented]),
      map: [{ line: 0, fence: false }, ...description.map(() => ({ line: 0, fence: false })), ...map] };
  }
  // The pages a link opens, and those another waits on (`after`): each given a flag of its own.
  private static flags(files: readonly SceneFile[]): { open: Set<string>; done: Set<string> } {
    const open = new Set<string>(), done = new Set<string>();
    for (const f of files) {
      // A choice's own words (`about: … go in after it`, `cost: …`) are none of its conditions.
      const conditions = [f.front.when ?? '', ...f.pages.flatMap(p => [p.head, ...p.beats.flatMap(b =>
        'guards' in b ? b.guards.map(g => g.replace(/(?:cost|about):[^;]*/g, '')) : [])])];
      for (const c of conditions) {
        for (const m of c.matchAll(/(?:^|\s)after\s+([\w.-]+)/g)) { done.add(SceneLinks.flag(m[1]!, f.front)); }
      }
      const pages = f.pages.filter(p => !sections.includes(p.kind)), heads = SceneLinks.heads(pages);
      for (const [i, page] of pages.entries()) {
        for (const link of this.links(page)) {
          const to = link === 'next' ? pages[i + 1]?.id : link;
          const flag = to && link !== 'again' && link !== 'back' ? SceneLinks.flag(to, f.front) : undefined;
          // A page whose head says when it stands has no flag of its own: it stands when that is so.
          if (flag && !heads.has(flag)) { open.add(flag); }
        }
      }
    }
    return { open, done };
  }
  // Where a page's lines lead: a choice's, a bullet's, a branch's and any line's tail.
  static links(page: ScenePage): string[] {
    return page.beats.flatMap(b => 'link' in b && b.link ? [b.link] : []);
  }
  // Every link and every page waited on is a page of the module.
  private static linked(files: readonly SceneFile[]): void {
    const pages = new Set(files.flatMap(f => f.pages.map(p => SceneNames.ident(p.id))));
    for (const f of files) {
      for (const p of f.pages) {
        for (const b of p.beats) {
          const flow = ['next', 'back', 'again'].includes(('link' in b && b.link) || '');
          if ('link' in b && b.link && !flow && !pages.has(SceneLinks.flag(b.link, f.front))) {
            throw new Error(`${f.file}:${b.line}: -> ${b.link}: no page of this module has that id`);
          }
        }
      }
    }
  }
}
