// How many of the corpus's scene declarations are handed to the compiler as values, and how many fall back to Kyr
// (OR-8360, OR-8395): every folder of data/ that holds scene scripts lowered as its module is (SceneLowering), and
// each declaration of its lowering counted by its kind, a value's line (DeclaredLines) or a line of Kyr. A fallback is
// a declaration of a kind the dialect hands over as values that was written as Kyr all the same (its condition holds
// a slot the world fills, a part a phrase gives, an author's own Kyr in place): held by a ratchet that only falls
// (ratchets.json's scene-values.fallbacks, test/scene-values-census), a fall written back by --write.
//   bun scripts/census/scene-values.ts [--write] [--json]
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative, resolve } from 'node:path';
import { DeclaredLines, SceneLowering, SceneModules } from 'kyr-lang';
import { SceneTexts } from '../../src/cli/scene-texts';
import { Ratchets } from '../ratchet-ledger';

export class SceneValuesCensus {
  static readonly root = resolve(import.meta.dir, '..', '..');
  // The kinds a scene's lowering hands over as values (SceneValues).
  static readonly kinds = ['Action', 'Topic', 'Observe', 'Event', 'Rule', 'Place', 'Thing', 'Entity', 'Relation',
    'Measure'];
  // The page declarations counted as fallbacks where they are Kyr: every one the dialect could hand over as values.
  static readonly pages = ['Action', 'Topic', 'Observe', 'Event', 'Rule', 'Place', 'Thing'];
  static dirs(dir = join(this.root, 'data')): string[] {
    const here = readdirSync(dir), own = here.some(f => SceneModules.is(f)) ? [dir] : [];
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
        const word = DeclaredLines.is(t) ? DeclaredLines.read(t).kyr.split(/[ (:]/)[0]! : /^(\w+)\s/.exec(t)?.[1];
        if (!word || !this.kinds.includes(word) || line.length - t.length !== 2) { continue; }
        const into = DeclaredLines.is(t) ? values : kyr;
        into[word] = (into[word] ?? 0) + 1;
      }
    }
    const fallbacks = this.pages.reduce((n, k) => n + (kyr[k] ?? 0), 0);
    return { values, kyr, fallbacks, folders };
  }
  static main(args: string[]): void {
    const c = this.count();
    if (args.includes('--json')) { console.log(JSON.stringify(c)); return; }
    for (const k of this.kinds) { console.log(`${k.padEnd(10)} values ${String(c.values[k] ?? 0).padStart(5)}   Kyr ${c.kyr[k] ?? 0}`); }
    console.log(`${c.folders} folders; written as Kyr of the kinds handed over as values (${this.pages.join(', ')}): `
      + `${c.fallbacks}`);
    if (args.includes('--write')) { Ratchets.update(Ratchets.falling('scene-values', { fallbacks: c.fallbacks })); }
  }
}
if (import.meta.main) { SceneValuesCensus.main(process.argv.slice(2)); }
