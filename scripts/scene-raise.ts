#!/usr/bin/env bun
import { readFileSync, rmSync, writeFileSync, readdirSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { SceneNames } from 'kyr-lang';
import { KyrDeclarations as K } from './scene-raise/kyr-declarations';
import { RaisedPages, type RaisedPage } from './scene-raise/raised-pages';

// An adventure's Kyr raised to scene scripts (OR-5632; doc/design/direction-2026-12-01-authoring.md, the experiment):
// each .kyr of its module a .scene of the same name, each declaration a page's lines where a page writes it (talk, an
// act, what a place shows, a rule, a person, an ending: RaisedPages), every other kept as Kyr in a fence. A passage of
// prose is raised to speakers' lines only where they lower to it again word for word. It prints what it raised and
// what stayed Kyr; --write writes the scripts, names them in the module's manifests and removes the .kyr.
//   bun scripts/scene-raise.ts data/adventures/leaven [--write | --speech]
interface Counted { pages: number; raised: number; fenced: number; fenceLines: number; kyr: number; spoken: number;
  passages: number; lines: Record<string, number> }
export class SceneRaise {
  static main(args: string[]): number {
    const dir = args.find(a => !a.startsWith('--'));
    if (!dir) { console.error('usage: bun scripts/scene-raise.ts <adventure dir> [--write]'); return 1; }
    const manifests = readdirSync(dir).filter(f => f.endsWith('.json')).map(f => join(dir, f))
      .filter(f => { const m = JSON.parse(readFileSync(f, 'utf8')) as { source?: unknown }; return Array.isArray(m.source); });
    const sources = [...new Set(manifests.flatMap(f => (JSON.parse(readFileSync(f, 'utf8')) as { source: string[] }).source))]
      .filter(s => s.endsWith('.kyr'));
    const texts = sources.map(s => readFileSync(join(dir, s), 'utf8'));
    const names = SceneNames.of([{ file: 'all', front: {}, pages: [],
      lead: [{ kind: 'fence', text: texts.join('\n'), line: 0, lines: 0 }] }]);
    const counted: Counted = { pages: 0, raised: 0, fenced: 0, fenceLines: 0, kyr: 0, spoken: 0, passages: 0,
      lines: {} };
    // --speech: the counts alone, without looking for what outside the module names its acts (the corpus's census).
    const kept = args.includes('--speech') ? new Set<string>() : this.named(texts.join('\n'), dir);
    // A source with no page to raise (all of it Kyr: a company's start, a module's placement) stays Kyr: a script of
    // fences alone is no script, and is not counted as one.
    const raised = texts.map(t => {
      const c = SceneRaise.counted();
      return { script: this.script(t, { names, kept }, c), c };
    });
    const chosen = sources.map((s, i) => ({ s, i })).filter(({ i }) => raised[i]!.c.pages > 0);
    for (const { i } of chosen) { SceneRaise.add(counted, raised[i]!.c); }
    console.log(JSON.stringify({ sources: chosen.map(x => x.s), keptKyr: sources.filter((_, i) => !raised[i]!.c.pages),
      kyrLines: chosen.reduce((n, { i }) => n + texts[i]!.trimEnd().split('\n').length, 0),
      sceneLines: chosen.reduce((n, { i }) => n + raised[i]!.script.scene.trimEnd().split('\n').length, 0), ...counted },
      null, 1));
    if (args.includes('--write')) {
      this.write(dir, chosen.map(x => x.s), chosen.map(({ i }) => raised[i]!.script), manifests);
    }
    return 0;
  }
  private static counted(): Counted {
    return { pages: 0, raised: 0, fenced: 0, fenceLines: 0, kyr: 0, spoken: 0, passages: 0, lines: {} };
  }
  private static add(to: Counted, c: Counted): void {
    for (const k of ['pages', 'raised', 'fenced', 'fenceLines', 'kyr', 'spoken', 'passages'] as const) { to[k] += c[k]; }
    for (const [k, n] of Object.entries(c.lines)) { to.lines[k] = (to.lines[k] ?? 0) + n; }
  }
  // Each source a script, and beside it, where some of it stays Kyr, that Kyr under the source's own name.
  private static write(dir: string, sources: string[], scripts: { scene: string; kyr: string }[], manifests: string[]):
    void {
    sources.forEach((s, i) => {
      writeFileSync(join(dir, s.replace(/\.kyr$/, '.scene')), scripts[i]!.scene);
      if (scripts[i]!.kyr) { writeFileSync(join(dir, s), scripts[i]!.kyr); } else { rmSync(join(dir, s)); }
    });
    const kept = new Set(sources.filter((_, i) => scripts[i]!.kyr));
    for (const f of manifests) {
      const m = JSON.parse(readFileSync(f, 'utf8')) as { source: string[] };
      m.source = m.source.flatMap(s => !sources.includes(s) ? [s]
        : [s.replace(/\.kyr$/, '.scene'), ...kept.has(s) ? [s] : []]);
      writeFileSync(f, `${JSON.stringify(m, null, 2)}\n`);
    }
  }
  // The ids of the module's acts that something outside it names (another module's Kyr, a spec, the engine).
  private static named(kyr: string, dir: string): Set<string> {
    const ids = [...kyr.matchAll(/^ {2}(?:Topic|Action) (\w+)/gm)].map(m => m[1]!), own = resolve(dir);
    const files = ['data', 'test', 'src'].flatMap(d => readdirSync(d, { recursive: true }).map(f => join(d, String(f))))
      .filter(f => /\.(kyr|ts|json)$/.test(f) && !resolve(f).startsWith(own));
    // An act its own module names again (a reply `answering` it, a guard on its said_ latch) keeps its id too, or
    // the latch it lowers to is renamed and the module fails to load (OR-7830).
    const named = new Set(ids.filter(id => SceneRaise.again(kyr, id)));
    for (const f of files) {
      const text = readFileSync(f, 'utf8');
      for (const id of ids) { if (!named.has(id) && new RegExp(`\\b${id}\\b`).test(text)) { named.add(id); } }
    }
    return named;
  }
  private static again(kyr: string, id: string): boolean {
    return (kyr.match(new RegExp(`\\b(?:said_|answered_|tried_)?${id}\\b`, 'g')) ?? []).length > 1;
  }
  private static script(text: string, by: { names: SceneNames; kept: Set<string> }, counted: Counted):
    { scene: string; kyr: string } {
    const { names, kept } = by;
    const { id, title, declarations } = K.split(text);
    const description = declarations.find(d => /^\s*Description "/.test(d.text) && !d.text.includes('\n'));
    const front = ['---', `id: ${id}`, `title: ${title}`,
      ...description ? [`description: ${K.unquote(/"(?:[^"\\]|\\.)*"/.exec(description.text)![0])}`] : [], '---'];
    const lead: string[] = [], pages: { page: RaisedPage; lines: string[] }[] = [];
    // Kyr kept between pages goes with the page after it, where its comments say what it is for.
    let pending: string[] = [];
    // What a page cannot say stays Kyr, in a companion file of the same name beside the script (the owner, 2 Dec: no
    // fences in a script; a scenario's setup is its own Kyr).
    const kyr: string[] = [];
    // A file's endings stay together on one side: their order and what one is over are read within one file
    // (EndingOrder), so where one cannot be a page, none is.
    const own = declarations.filter(x => x !== description);
    const endings = own.filter(d => /^(Ending|Chapter)$/.test(d.keyword));
    const split = endings.some(d => !RaisedPages.raise(d, names, kept));
    for (const d of own) {
      const page = split && endings.includes(d) ? undefined : RaisedPages.raise(d, names, kept);
      if (!page) {
        kyr.push(...d.comments.map(c => `  // ${c}`), d.text);
        counted.fenced++; counted.fenceLines += d.text.split('\n').length; continue;
      }
      counted.raised++; counted.kyr += page.kyr; counted.spoken += page.spoken; counted.passages += page.passages;
      for (const [k, n] of Object.entries(page.marks)) { counted.lines[k] = (counted.lines[k] ?? 0) + n; }
      const comments = d.comments.map(c => `// ${c}`);
      if (pages.at(-1)?.page.key === page.key && !/^(event|person|ending)/.test(page.key)) {
        pages.at(-1)!.lines.push(...pending, ...comments, ...page.lines); pending = []; continue;
      }
      counted.pages++;
      if (!pages.length) { lead.push(...pending); pending = []; }
      pages.push({ page, lines: [...comments, page.header, ...pending, ...page.lines] }); pending = [];
    }
    (pages.at(-1)?.lines ?? lead).push(...pending);
    const scene = [...front, ...this.merged(lead), ...pages.flatMap((p, i) => [...i || lead.length ? ['---'] : [],
      ...this.merged(p.lines)]), ''].join('\n');
    return { scene, kyr: kyr.length ? [`Module ${id} ${JSON.stringify(title)} {`, ...kyr, '}', ''].join('\n') : '' };
  }
  // Fences one after another made one.
  private static merged(lines: readonly string[]): string[] {
    const out: string[] = [];
    for (const l of lines) {
      if (l === '```kyr' && out.at(-1) === '```') { out.pop(); continue; }
      out.push(l);
    }
    return out;
  }
}
if (import.meta.main) { process.exit(SceneRaise.main(process.argv.slice(2))); }
