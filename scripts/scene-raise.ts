#!/usr/bin/env bun
import { readFileSync, rmSync, writeFileSync, readdirSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { Glob } from 'bun';
import { SceneNames } from 'kyr-lang';
import { KyrDeclarations as K } from './scene-raise/kyr-declarations';
import { RaisedIds } from './scene-raise/raised-ids';
import { RaisedPages, type RaisedPage } from './scene-raise/raised-pages';

// An adventure's Kyr raised to scene scripts (OR-5632; doc/design/direction-2026-12-01-authoring.md, the experiment):
// each .kyr of its module a .scene of the same name, each declaration a page's lines where a page writes it (talk, an
// act, what a place shows, a rule, a person, an ending: RaisedPages), every other kept as Kyr in a fence. A passage of
// prose is raised to speakers' lines only where they lower to it again word for word. It prints what it raised and
// what stayed Kyr; --write writes the scripts, names them in the module's manifests and removes the .kyr.
//   bun scripts/scene-raise.ts data/adventures/leaven [--write | --speech]
// A raise is held (OR-7825) by: `bin/kyrie verify <its campaign>`'s reach line the same before and after, its scene
// lint clean, its specs (KYRIE_ADVENTURE=<id> test/adventures.test.ts) and verify's tests as before, and every other
// spec that names the adventure's files, by path or as a text import, as before; verify and the adventure's specs run
// none of those (test/corpus-aftercare cut wrongboat's Kyr by its text): find them with
//   grep -rlE "adventures/<id>/" test --include=*.ts
// Before and after are measured on one base: main moves (the-patient-star read 692 on an older main, 693 on the one
// raised on), so a before taken on another main reads as a raise's drift. Where they differ, diff the raised module
// against main's declaration by declaration, then the reach's walk step by step, before anything else.
interface Counted { pages: number; raised: number; fenced: number; fenceLines: number; kyr: number; spoken: number;
  passages: number; lines: Record<string, number> }
export class SceneRaise {
  static main(args: string[]): number {
    const dir = args.find(a => !a.startsWith('--'));
    if (!dir) { console.error('usage: bun scripts/scene-raise.ts <adventure dir> [--write]'); return 1; }
    // A module's manifests (module.json, placed.json), or an opening's (opening.json, whose one source is a string).
    const manifests = readdirSync(dir).filter(f => f.endsWith('.json')).map(f => join(dir, f))
      .filter(f => { const m = JSON.parse(readFileSync(f, 'utf8')) as { source?: unknown };
        return Array.isArray(m.source) || typeof m.source === 'string'; });
    const sources = [...new Set(manifests.flatMap(f => SceneRaise.listed(f)))]
      .filter(s => s.endsWith('.kyr'));
    const texts = sources.map(s => readFileSync(join(dir, s), 'utf8'));
    const names = SceneNames.of([{ file: 'all', front: {}, pages: [],
      lead: [{ kind: 'fence', text: texts.join('\n'), line: 0, lines: 0 }] }]);
    const counted: Counted = { pages: 0, raised: 0, fenced: 0, fenceLines: 0, kyr: 0, spoken: 0, passages: 0,
      lines: {} };
    // A source with no page to raise (all of it Kyr: a company's start, a module's placement) stays Kyr: a script of
    // fences alone is no script, and is not counted as one.
    const raised = texts.map(t => {
      const c = SceneRaise.counted();
      return { script: this.script(t, names, c), c };
    });
    const chosen = sources.map((s, i) => ({ s, i })).filter(({ i }) => raised[i]!.c.pages > 0);
    this.cast(chosen.map(({ i }) => raised[i]!.script), names, texts.join('\n'));
    for (const { i } of chosen) { SceneRaise.add(counted, raised[i]!.c); }
    console.log(JSON.stringify({ sources: chosen.map(x => x.s), keptKyr: sources.filter((_, i) => !raised[i]!.c.pages),
      kyrLines: chosen.reduce((n, { i }) => n + texts[i]!.trimEnd().split('\n').length, 0),
      sceneLines: chosen.reduce((n, { i }) => n + raised[i]!.script.scene.trimEnd().split('\n').length, 0), ...counted },
      null, 1));
    // A raise keeps every stable id (OR-7875): the scripts lowered, with the Kyr kept beside them, declare what the
    // Kyr raised declared, or nothing is written.
    const lost = args.includes('--speech') ? undefined : this.lost(dir, { sources, texts }, chosen.map(({ s, i }) => ({ s, script: raised[i]!.script })));
    if (lost) { console.error(`scene-raise: the raise changes ids: ${JSON.stringify(lost)}`); return 1; }
    if (args.includes('--write')) {
      this.write(dir, chosen.map(x => x.s), chosen.map(({ i }) => raised[i]!.script), manifests);
    }
    return 0;
  }
  // One a script's page is with whose Person stays Kyr (its words hold what a page cannot say) is named in the
  // script's front matter (`cast: chalk_boy (the chalk boy)`): the script names only who its pages declare.
  private static cast(scripts: { scene: string }[], names: SceneNames, kyr: string): void {
    const paged = new Set(scripts.flatMap(x => [...x.scene.matchAll(/^PERSON (\w+):/gm)].map(m => m[1]!)));
    for (const x of scripts) {
      // Whom its pages are with, and whom its lines cue (CAPTAIN. for Captain Morrow, kept Kyr).
      const cued = [...x.scene.matchAll(/^([A-Z][A-Z' -]*[A-Z])(?= ?\(|\.|:)/gm)]
        .flatMap(m => names.speaker(m[1]!)?.id ?? []);
      const kept = [...new Set([...[...x.scene.matchAll(/^(?:SCENE|SITUATION) \S+ with (\w+)/gm)].map(m => m[1]!),
        ...cued])]
        .filter(id => !paged.has(id)).flatMap(id => {
          // A person, or a group the Kyr declares as an entity (tallow's `Entity elland: group "Tib Elland"`).
          const n = names.cast.find(c => c.id === id)?.name
            ?? new RegExp(String.raw`\bEntity ${id}: group "([^"]*)"`).exec(kyr)?.[1];
          return n ? [/[(),]/.test(n) ? id : `${id} (${n})`] : [];
        });
      if (kept.length) { x.scene = x.scene.replace(/^---\n/, `---\ncast: ${kept.join(', ')}\n`); }
    }
  }
  private static listed(manifest: string): string[] {
    const source = (JSON.parse(readFileSync(manifest, 'utf8')) as { source: string[] | string }).source;
    return typeof source === 'string' ? [source] : source;
  }
  static counted(): Counted {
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
    // The Kyr kept beside a script is read before it: a rule that stays Kyr changes the world before an ending the
    // script raised is weighed in the same turn, as it did when both were one file (whaleface: the haul's third turn,
    // then the Lamp of Sennet; read the other way round, the ending waits a turn).
    const kept = new Set(sources.filter((_, i) => scripts[i]!.kyr));
    for (const f of manifests) {
      const m = JSON.parse(readFileSync(f, 'utf8')) as { source: string[] | string };
      m.source = SceneRaise.listed(f).flatMap(s => !sources.includes(s) ? [s]
        : [...kept.has(s) ? [s] : [], s.replace(/\.kyr$/, '.scene')]);
      writeFileSync(f, `${JSON.stringify(m, null, 2)}\n`);
    }
    this.fixtures(dir, sources, kept);
  }
  // A test's own module that names the adventure's Kyr by path (test/fixtures/thrume-tomb: ../../../data/adventures/
  // thrume/shoulder.kyr) names what replaced it, as the adventure's manifests do.
  private static fixtures(dir: string, sources: string[], kept: ReadonlySet<string>): void {
    const own = new Map(sources.map(s => [resolve(dir, s), s]));
    for (const f of [...new Glob('test/fixtures/**/*.json').scanSync('.')]) {
      const m = JSON.parse(readFileSync(f, 'utf8')) as { source?: unknown };
      if (!Array.isArray(m.source) || !m.source.some(x => own.has(resolve(dirname(f), String(x))))) { continue; }
      const listed = m.source as string[];
      // Once: a fixture that names the script already is left as it is.
      m.source = listed.flatMap(x => {
        const s = own.get(resolve(dirname(f), x)), scene = x.replace(/\.kyr$/, '.scene');
        return !s || listed.includes(scene) ? [x] : [...kept.has(s) ? [x] : [], scene];
      });
      writeFileSync(f, `${JSON.stringify(m, null, 2)}\n`);
    }
  }
  private static lost(dir: string, from: { sources: string[]; texts: string[] },
    raised: { s: string; script: { scene: string; kyr: string } }[]): { lost: string[]; gained: string[] } | undefined {
    const { sources, texts } = from;
    const scenes = raised.map(r => ({ file: join(dir, r.s.replace(/\.kyr$/, '.scene')), text: r.script.scene }));
    const kyr = texts.filter((_, i) => !raised.some(r => r.s === sources[i])).concat(raised.map(r => r.script.kyr));
    const d = RaisedIds.diff(RaisedIds.of(texts.join('\n')), RaisedIds.lowered(kyr, scenes, '.'));
    return d.lost.length || d.gained.length ? d : undefined;
  }
  // The kinds whose order within a module is read as written: the rules weighed in a pass, and what is offered (talk
  // and acts, people), the first of them taken first by a player who takes the first (OR-8052).
  // A person or thing, and what is set of it before play (Initially): what the person's declaration gives (their purse)
  // would else be given after the Kyr set it (the-house-that-grows: Dace's thousand marks).
  // A rule and an event are weighed in one pass (let-one-remember: Ida's hum, an Event, after a raised rule).
  static readonly orders: Record<string, string> = { Rule: 'rule', Event: 'rule', Topic: 'offer', Action: 'offer',
    Person: 'entity', Thing: 'entity', Initially: 'entity', Observe: 'seen', Ending: 'ending', Chapter: 'ending' };
  // The pages a file raises, each kind in the order it was written: its kept Kyr is read before its script, so a
  // declaration raised ahead of one of its kind kept as Kyr would come after it; it is kept as Kyr too.
  static ordered(pages: readonly (RaisedPage | undefined)[], own: readonly { keyword: string }[]):
    (RaisedPage | undefined)[] {
    const last = new Map<string, number>();
    own.forEach((d, i) => { const k = this.orders[d.keyword]; if (k && !pages[i]) { last.set(k, i); } });
    return pages.map((p, i) => {
      const k = this.orders[own[i]!.keyword];
      return p && k && i < (last.get(k) ?? -1) ? undefined : p;
    });
  }
  static script(text: string, names: SceneNames, counted: Counted): { scene: string; kyr: string } {
    const { id, title, declarations } = K.split(text);
    const description = declarations.find(d => /^\s*Description "/.test(d.text) && !d.text.includes('\n'));
    const front = ['---', `id: ${id}`, `title: ${title}`,
      ...description ? [`description: ${K.unquote(/"(?:[^"\\]|\\.)*"/.exec(description.text)![0])}`] : [], '---'];
    const lead: string[] = [], pages: { page: RaisedPage; lines: string[]; n: number }[] = [];
    // Kyr kept between pages goes with the page after it, where its comments say what it is for.
    let pending: string[] = [];
    // What a page cannot say stays Kyr, in a companion file of the same name beside the script (the owner, 2 Dec: no
    // fences in a script; a scenario's setup is its own Kyr).
    const kyr: string[] = [];
    // A file's endings stay together on one side: their order and what one is over are read within one file
    // (EndingOrder), so where one cannot be a page, none is.
    const own = declarations.filter(x => x !== description);
    const endings = own.filter(d => /^(Ending|Chapter)$/.test(d.keyword));
    const split = endings.some(d => !RaisedPages.raise(d, names));
    const raisedPages = SceneRaise.ordered(own.map(d => split && endings.includes(d) ? undefined
      : RaisedPages.raise(d, names)), own);
    for (const [at, d] of own.entries()) {
      const page = raisedPages[at];
      if (!page) {
        kyr.push(...d.comments.map(c => `  // ${c}`), d.text);
        counted.fenced++; counted.fenceLines += d.text.split('\n').length; continue;
      }
      counted.raised++; counted.kyr += page.kyr; counted.spoken += page.spoken; counted.passages += page.passages;
      for (const [k, n] of Object.entries(page.marks)) { counted.lines[k] = (counted.lines[k] ?? 0) + n; }
      const comments = d.comments.map(c => `// ${c}`);
      if (pages.at(-1)?.page.key === page.key && !/^(event|person|ending)/.test(page.key)) {
        pages.at(-1)!.lines.push(...pending, ...comments, ...page.lines); pages.at(-1)!.n++; pending = []; continue;
      }
      counted.pages++;
      if (!pages.length) { lead.push(...pending); pending = []; }
      pages.push({ page, lines: [...comments, page.header, ...pending, ...page.lines], n: 1 }); pending = [];
    }
    (pages.at(-1)?.lines ?? lead).push(...pending);
    // What a place shows alone on its page is lowered under the page's own id, which is its id already; where that id
    // would not come back as it is (a capital: ruleBroken_seen read as rulebroken_seen), its [id …] stays.
    for (const p of pages.filter(x => x.n === 1 && x.page.key.startsWith('seen:') && !/[A-Z]/.test(x.page.id))) {
      p.lines = p.lines.map(l => l.replace(`[id ${p.page.id}] `, ''));
    }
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
