import type { MercyPhrases } from './mercy-phrases';
import { SceneNames } from './scene-names';
import { ScenePages, type PageWhere } from './scene-pages';
import { SceneScript } from './scene-script';
import type { Beat, Seam, SceneFile } from './scene-types';

// The scene script lowered to World Kyr (OR-5630; doc/design/direction-2026-12-01-authoring.md): every .scene file of
// a module read at once (its cast and sets are the module's), each lowered to a Module of World Kyr, page by page
// (ScenePages), its acts through Mercy's phrases (data/rules/scene.mercy). Kyr stays the one language that runs: what
// this writes is what `kyrie scene lower` prints, and what the module compiles. Its seams are every line the engine
// can only fictionalise, each with the capability it asks for; one that cannot be lowered at all fails the module.
export interface SceneText { file: string; text: string }
export interface LoweredScene { file: string; kyr: string }
export interface SceneCounts { files: number; lines: number; fences: number; fenceLines: number; inline: number;
  pages: Record<string, number> }
export interface SceneLowered { modules: LoweredScene[]; seams: Seam[]; counts: SceneCounts;
  origins: Record<string, { file: string; line: number }> }
export class SceneLowering {
  static lower(texts: readonly SceneText[], phrases: MercyPhrases): SceneLowered {
    const files = texts.map(t => SceneScript.read(t.text, t.file)), names = SceneNames.of(files);
    const { open, done } = this.flags(files), seams: Seam[] = [], declared = new Map<string, string>();
    const origins: SceneLowered['origins'] = {};
    const counts: SceneCounts = { files: files.length, lines: texts.reduce((n, t) => n + t.text.trimEnd().split('\n').length, 0),
      fences: 0, fenceLines: 0, inline: 0, pages: {} };
    const modules = files.map((f, i) => {
      const out: string[] = [], before = new Set(declared.keys());
      const at: PageWhere = { file: f.file, names, phrases, seams, declared, who: 'party', page: '', front: f.front, out,
        open, done, counts, origins };
      for (const b of f.lead.filter((x): x is Extract<Beat, { kind: 'fence' }> => x.kind === 'fence')) {
        out.push(b.text.trimEnd()); counts.fences++; counts.fenceLines += b.lines;
      }
      for (const page of f.pages) {
        counts.pages[page.kind] = (counts.pages[page.kind] ?? 0) + 1;
        for (const b of page.beats.filter((x): x is Extract<Beat, { kind: 'fence' }> => x.kind === 'fence')) {
          out.push(b.text.trimEnd()); counts.fences++; counts.fenceLines += b.lines;
        }
        ScenePages.lower(page, at);
      }
      const own = [...declared].filter(([k]) => !before.has(k)).map(([, v]) => v);
      const flags = i ? [] : [...open].map(p => `Relation ${p}_open(group).`).concat([...done].map(p => `Relation ${p}_done(group).`));
      return { file: f.file, kyr: this.module(f, [...flags, ...own, ...out]) };
    });
    this.linked(files);
    return { modules, seams, counts, origins };
  }
  // The lowered text of each file, failing where a line cannot be lowered (an act no phrase reads).
  static texts(texts: readonly SceneText[], phrases: MercyPhrases): LoweredScene[] {
    const lowered = this.lower(texts, phrases), errors = lowered.seams.filter(s => s.error);
    if (errors.length) {
      throw new Error(errors.map(s => `${s.file}:${s.line}: ${s.text} is no act: wants ${s.wants}`).join('\n'));
    }
    return lowered.modules;
  }
  private static module(f: SceneFile, body: string[]): string {
    // An installation's id is letters and figures: `wayworn-cult` is the module wayworncult.
    const id = (f.front.module ?? f.front.id ?? 'scene').split('.')[0]!.toLowerCase().replace(/[^a-z0-9]/g, '');
    const title = f.front.title ?? f.front.id ?? id;
    const indented = body.flatMap(d => d.split('\n')).map(l => l ? `  ${l}` : l);
    return [`Module ${id} ${JSON.stringify(title)} {`,
      ...f.front.description ? [`  Description ${JSON.stringify(f.front.description)}.`] : [], ...indented, '}', ''].join('\n');
  }
  // The pages a link opens, and those another waits on (`after`): each given a flag of its own.
  private static flags(files: readonly SceneFile[]): { open: Set<string>; done: Set<string> } {
    const open = new Set<string>(), done = new Set<string>();
    for (const f of files) {
      const conditions = [f.front.when ?? '', ...f.pages.flatMap(p => [p.head, ...p.beats.flatMap(b =>
        'guards' in b ? b.guards : [])])];
      for (const c of conditions) {
        for (const m of c.matchAll(/(?:^|\s)after\s+([\w.-]+)/g)) { done.add(ScenePages.flag(m[1]!, f.front)); }
      }
      for (const b of f.pages.flatMap(p => p.beats)) {
        if (b.kind === 'choice' && b.link) { open.add(ScenePages.flag(b.link, f.front)); }
      }
    }
    return { open, done };
  }
  // Every link and every page waited on is a page of the module.
  private static linked(files: readonly SceneFile[]): void {
    const pages = new Set(files.flatMap(f => f.pages.map(p => SceneNames.ident(p.id))));
    for (const f of files) {
      for (const p of f.pages) {
        for (const b of p.beats) {
          if (b.kind === 'choice' && b.link && !pages.has(ScenePages.flag(b.link, f.front))) {
            throw new Error(`${f.file}:${b.line}: -> ${b.link}: no page of this module has that id`);
          }
        }
      }
    }
  }
}
