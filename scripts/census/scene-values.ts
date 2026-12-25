// How many of the corpus's scene declarations are handed to the compiler as values, and how many fall back to Kyr
// (OR-8360, OR-8395): every folder of data/ that holds scene scripts lowered as its module is (SceneLowering), and
// each declaration of its lowering counted by its kind, a value's line (DeclaredLines) or a line of Kyr. A fallback is
// a declaration of a kind the dialect hands over as values that was written as Kyr all the same (its condition holds
// a slot the world fills, a part a phrase gives, an author's own Kyr in place): held by a ratchet that only falls
// (ratchets.json's scene-values.fallbacks, test/scene-values-census), a fall written back by --write.
//   bun scripts/census/scene-values.ts [--write] [--json] [--differences]
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative, resolve } from 'node:path';
import { DeclaredLines, ModuleParser, ModuleSource, SceneLowering, SceneModules } from 'kyr-lang';
import { CanonVocabulary } from '../../src/canon/canon-vocabulary';
import { SceneTexts } from '../../src/cli/scene-texts';
import { Ratchets } from '../ratchet-ledger';

export class SceneValuesCensus {
  static readonly root = resolve(import.meta.dir, '..', '..');
  // The kinds a scene's lowering hands over as values (SceneValues).
  static readonly kinds = ['Action', 'Topic', 'Observe', 'Event', 'Rule', 'Place', 'Thing', 'Person', 'Entity',
    'Relation', 'Measure'];
  // The page declarations counted as fallbacks where they are Kyr: every one the dialect could hand over as values.
  static readonly pages = ['Action', 'Topic', 'Observe', 'Event', 'Rule', 'Place', 'Thing', 'Person'];
  // In the order of their names, so that a part is the same folders on every machine.
  static dirs(dir = join(this.root, 'data')): string[] {
    const here = readdirSync(dir).sort(), own = here.some(f => SceneModules.is(f)) ? [dir] : [];
    return [...own, ...here.flatMap(f => statSync(join(dir, f)).isDirectory() ? this.dirs(join(dir, f)) : [])];
  }
  static count(): { values: Record<string, number>; kyr: Record<string, number>; fallbacks: number; folders: number } {
    const values: Record<string, number> = {}, kyr: Record<string, number> = {};
    const phrases = SceneTexts.phrases(this.root);
    let folders = 0;
    for (const dir of this.dirs()) {
      const files = readdirSync(dir).filter(f => SceneModules.is(f)).sort()
        .map(f => ({ file: relative(this.root, join(dir, f)), text: readFileSync(join(dir, f), 'utf8') }));
      let lowered;
      try { lowered = SceneLowering.lower(files, phrases).modules; } catch { continue; }
      folders++;
      // An author's own Kyr (a fence) is Kyr by design, never a fallback: only what the dialect lowered is counted.
      for (const line of lowered.flatMap(m => m.kyr.split('\n').filter((_l, i) => !m.map[i]?.fence))) {
        const t = line.trimStart();
        const word = DeclaredLines.is(t) ? ModuleSource.twin(t).split(/[ (:]/)[0]! : /^(\w+)\s/.exec(t)?.[1];
        if (!word || !this.kinds.includes(word) || line.length - t.length !== 2) { continue; }
        const into = DeclaredLines.is(t) ? values : kyr;
        into[word] = (into[word] ?? 0) + 1;
      }
    }
    const fallbacks = this.pages.reduce((n, k) => n + (kyr[k] ?? 0), 0);
    return { values, kyr, fallbacks, folders };
  }
  // Every script lowered with its values and as their Kyr (ModuleSource.asText), each module parsed both ways: the
  // declarations whose parses differ, fact for fact (OR-8406), where a value's line has no column of its own (where
  // its characters begin; an act it names said at its line's first column, not its own: OR-8408). Those the canon's
  // vocabulary alone does not read (a module's own kinds of item) are counted apart.
  // part: the part'th of so many of the folders, in order (CI's shards spread the parts: OR-8412).
  static differences(part = 0, of = 1): { same: number; differ: string[]; unread: number; declared: string[] } {
    const phrases = SceneTexts.phrases(this.root), out = { same: 0, differ: [] as string[], unread: 0,
      declared: [] as string[] };
    for (const dir of this.dirs().filter((_d, i) => i % of === part)) {
      const files = readdirSync(dir).filter(f => SceneModules.is(f)).sort()
        .map(f => ({ file: relative(this.root, join(dir, f)), text: readFileSync(join(dir, f), 'utf8') }));
      let values, text;
      try { [values, text] = [this.lowered(files, phrases, false), this.lowered(files, phrases, true)]; } catch {
        continue;
      }
      // And what it declares read alone as its lowering declares it (SceneLowering.declarations, OR-8411), but the
      // difficulties its pages' checks declare and the hazards their risks do (dc_, risk_: OR-9162), or a script's
      // own list of harms.
      const own = this.declares(values.map(m => m.kyr)),
        only = this.declares(SceneLowering.declarations(files, phrases).map(m => m.kyr));
      if (own !== only) { out.declared.push(`${relative(this.root, dir)}: ${own} | ${only}`); }
      for (const [i, m] of values.entries()) {
        let x: Record<string, unknown>, y: Record<string, unknown>;
        try { [x, y] = [this.parsed(m.kyr), this.parsed(text[i]!.kyr)]; } catch { out.unread++; continue; }
        const keys = [...new Set([...Object.keys(x), ...Object.keys(y)])]
          .filter(k => this.unplaced(x[k]) !== this.unplaced(y[k]));
        if (keys.length) { out.differ.push(`${m.file}: ${keys.join(', ')}`); } else { out.same++; }
      }
    }
    return out;
  }
  private static declares(kyr: string[]): string {
    const declared = /^\s*(?:Person|Place|Thing|Item|Entity|Company|Hazard|Passage|Discovery)\s+(\w+)\b/gm;
    const ids = kyr.flatMap(k => [...DeclaredLines.text(k).matchAll(declared)].map(m => m[1]!));
    return [...new Set(ids.filter(id => !/^(dc|risk)_/.test(id)))].sort().join(' ');
  }
  private static lowered(files: { file: string; text: string }[], phrases: ReturnType<typeof SceneTexts.phrases>,
    asText: boolean) {
    ModuleSource.asText = asText;
    try { return SceneLowering.lower(files, phrases).modules; } finally { ModuleSource.asText = false; }
  }
  private static parsed(kyr: string): Record<string, unknown> {
    return ModuleParser.parseWithin(CanonVocabulary.context(), kyr) as unknown as Record<string, unknown>;
  }
  // Where its characters begin (at, end) apart, and the column of a parse's own span (a value's line has none of its
  // own: its declaration's); the authored places compared whole, line and column (OR-8408), each in the files its
  // reader named them by (OR-8409).
  private static unplaced(x: unknown): string {
    return JSON.stringify(x, (k, v: unknown) => ['at', 'end', 'references', 'signatureTypes'].includes(k) ? undefined
      : k === 'span' && v && typeof v === 'object' ? { ...v, column: undefined } : v) ?? '';
  }
  static main(args: string[]): void {
    const c = this.count();
    if (args.includes('--json')) { console.log(JSON.stringify(c)); return; }
    if (args.includes('--differences')) { console.log(this.differences()); return; }
    for (const k of this.kinds) { console.log(`${k.padEnd(10)} values ${String(c.values[k] ?? 0).padStart(5)}   Kyr ${c.kyr[k] ?? 0}`); }
    console.log(`${c.folders} folders; written as Kyr of the kinds handed over as values (${this.pages.join(', ')}): `
      + `${c.fallbacks}`);
    if (args.includes('--write')) { Ratchets.update(Ratchets.falling('scene-values', { fallbacks: c.fallbacks })); }
  }
}
if (import.meta.main) { SceneValuesCensus.main(process.argv.slice(2)); }
