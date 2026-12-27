import { SceneGlossary } from './scene-glossary';
import { SceneOptions } from './scene-options';
import { ScenePages } from './scene-pages';
import type { Beat, SceneFile, ScenePage } from './scene-types';

// What a script says that lowers without complaint and plays otherwise than it reads (the oubliette's rebuild, 9
// December: a debugging loop lost to each), said at the author's line for the lint (SceneLint) to report:
//   - a line spoken on a page that is only shown in the dark, and not said to be heard: a page's prose is what the
//     company sees there, and nothing is seen in the dark (Perceptions.after), so the line is never told. Only a
//     parenthetical the lowering hears (ScenePages.heard: through, overhead, off, in the dark…) or an aspect of its
//     own (`[as sound]`, `[as felt]`) makes it told. A warning, since a light of the company's own (a mage's) shows
//     an unlit place: then the line is seen.
//   - a glossary line that waits for a band's having yielded to the company, where nobody of the cast pleads: a band
//     that `yields` is beaten in a bout, and is routed by it; only the company, or a band heard to plead, yields. The
//     tin bird's man had never sat down (OR-12482).
export interface SceneTrap { line: number; level: 'error' | 'warning'; check: string; message: string }
export class SceneTraps {
  static of(file: SceneFile): SceneTrap[] {
    let glossary: SceneGlossary | undefined;
    try { glossary = SceneGlossary.of(file); } catch { return []; }
    return [...this.beaten(file), ...file.pages.filter(p => p.kind === 'SITUATION' || SceneOptions.has(p))
      .flatMap(p => this.unheard(p, file, glossary))];
  }
  private static beaten(file: SceneFile): SceneTrap[] {
    if (this.lines(file, 'CAST').some(l => /^pleads\b/.test(l.text))) { return []; }
    return this.lines(file, 'GLOSSARY').flatMap(l => {
      const who = /\byielded\((?!you\b|party\b)(\w+),\s*(?:you|party)\)/.exec(l.text)?.[1];
      return who ? [{ line: l.line, level: 'warning' as const, check: 'script beaten', message: `yielded(${who}, you) is `
        + `never so: a band beaten in a bout is routed, and only one that pleads yields. Say routed(${who})` }] : [];
    });
  }
  private static lines(file: SceneFile, kind: string): { line: number; text: string }[] {
    return file.pages.filter(p => p.kind === kind).flatMap(p => p.beats)
      .flatMap(b => 'line' in b && 'text' in b ? [{ line: b.line, text: b.text }] : []);
  }
  // The conditions that mean the dark: an unlit place, night (a NIGHT slugline's), the company benighted.
  private static readonly dark = /^(unlit\(\w+\)|dark\(\)|benighted\(\w+\))$/;
  // Each spoken line of a page's prose (what comes before its first choice), on a page or under a guard that holds
  // only in the dark, that nothing makes heard.
  private static unheard(page: ScenePage, file: SceneFile, glossary?: SceneGlossary): SceneTrap[] {
    const head = this.conditions(this.when(page.head), page.line, glossary)
      .concat(page.beats.some(b => b.kind === 'slug' && /\bNIGHT\b/i.test(b.text)) ? ['dark()'] : [])
      .concat(file.front.when ? this.conditions(file.front.when, page.line, glossary) : []);
    const first = page.beats.findIndex(b => b.kind === 'option' || b.kind === 'choice');
    return (first < 0 ? page.beats : page.beats.slice(0, first)).flatMap(b => {
      if (b.kind !== 'speech' || b.parentheticals.some(p => ScenePages.heard.test(p))) { return []; }
      if (b.guards.some(g => /^as\s/.test(g.trim()))) { return []; }
      const own = b.guards.flatMap(g => /^when\s/.test(g.trim()) ? this.conditions(g.trim().slice(5), b.line, glossary)
        : []);
      const dark = [...head, ...own].find(c => this.dark.test(c));
      return dark ? [this.trap(b, dark)] : [];
    });
  }
  private static trap(b: Extract<Beat, { kind: 'speech' }>, dark: string): SceneTrap {
    return { line: b.line, level: 'warning', check: 'script dark',
      message: `${b.speaker}'s line is shown only where ${dark} holds, and is seen, not heard: in the dark it is never `
        + 'told. Say how it is heard, e.g. (in the dark), (through the grate), (off to your left), or [as sound]' };
  }
  private static when(head: string): string { return /(?:^|\s)when\s+(.*)$/.exec(head)?.[1]?.trim() ?? ''; }
  // A condition's positive conjuncts, as Kyr: read by the glossary where the script has one (one it cannot read is
  // the lowering's to say), and none where any part is an `or`.
  private static conditions(text: string, line: number, glossary?: SceneGlossary): string[] {
    if (!text || /^after\s/.test(text)) { return []; }
    let kyr: string;
    try { kyr = glossary ? glossary.condition(text, line) : text; } catch { return []; }
    if (/\bor\b/.test(kyr)) { return []; }
    return kyr.split(/\s+and\s+/).map(c => this.bare(c.trim())).filter(c => !/^not\b/.test(c));
  }
  private static bare(c: string): string {
    let out = c;
    while (/^\(.*\)$/.test(out) && this.balanced(out.slice(1, -1))) { out = out.slice(1, -1).trim(); }
    return out;
  }
  private static balanced(text: string): boolean {
    let depth = 0;
    for (const ch of text) { depth += ch === '(' ? 1 : ch === ')' ? -1 : 0; if (depth < 0) { return false; } }
    return depth === 0;
  }
}
