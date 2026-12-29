import { readFileSync } from 'node:fs';
import { Glob } from 'bun';
import { KyrScan } from './scan';

// Where a name is written: in the corpus's Kyr (read as KyrScan masks it, so that words and comments do not count),
// and outside it, in everything a replay, a spec or the engine reads it by (the engine's and the specs' sources, the
// manifests, the golden walk). A latch the census would rename must be written nowhere but its own rule.
export interface Corpus { file: string; text: string; masked: string }
export class KyrNames {
  static readonly kyr = 'data/**/*.{kyr,kyrt}';
  static readonly outside = ['data/**/*.{json,jsonl,txt}', 'src/**/*.{ts,json,kyr,kyrt,txt}',
    'test/**/*.{ts,json,jsonl,txt,kyr,kyrt}', 'scripts/**/*.{ts,json}', 'web/**/*.{ts,tsx}', 'packages/**/*.{ts,kyr}',
    'doc/architecture/**/*.{json,txt}', 'deem.run.json'];
  private static outsideText?: string;
  static corpus(root = '.'): Corpus[] {
    return [...new Glob(this.kyr).scanSync(root)].sort().map(file => {
      const text = readFileSync(`${root}/${file}`, 'utf8');
      return { file, text, masked: KyrScan.masked(text) };
    });
  }
  // Every text outside the corpus that could name a fact, joined; read once.
  static outsideAll(root = '.'): string {
    if (this.outsideText === undefined) {
      const files = this.outside.flatMap(g => [...new Glob(g).scanSync({ cwd: root, dot: false })])
        .filter(f => !f.endsWith('bundles.generated.json') && !f.includes('node_modules/') && !f.includes('kyr-modern'));
      this.outsideText = [...new Set(files)].map(f => readFileSync(`${root}/${f}`, 'utf8')).join('\n');
    }
    return this.outsideText;
  }
  // Whether a name is written outside, whole or as a namespaced one's own part (adventure__name is name). Looked for
  // where it is asked: every name of fifty megabytes had been gathered for the forty the census asks after (OR-13306).
  static whole(name: string, root = '.'): boolean {
    const text = this.outsideAll(root);
    for (let i = text.indexOf(name); i >= 0; i = text.indexOf(name, i + 1)) {
      if (!this.within(text, i + name.length) && (!this.within(text, i - 1) || text.startsWith('__', i - 2))) { return true; }
    }
    return false;
  }
  // Whether the character there is one of a name's.
  private static within(text: string, at: number): boolean { return KyrScan.ident.test(text.charAt(at)); }
  // How often each whole name is written in the corpus's masked Kyr (a namespaced one counted by its own part too),
  // and how often declared (Relation name, Measure name).
  // A scene script's words, where a flag a rule latches is retracted or read by a page of the same module (overexall:
  // `(no longer barbelSeen)`): its tokens are uses as the corpus's are.
  static readonly scripts = 'data/**/*.{scene,persona}';
  static scripted(root = '.'): Corpus[] {
    return [...new Glob(this.scripts).scanSync(root)].sort().map(file => {
      const text = readFileSync(`${root}/${file}`, 'utf8');
      return { file, text, masked: text.replace(/\*[^*\n]*\*/g, ' ') };
    });
  }
  static counts(corpus: Corpus[], scripts: Corpus[] = []):
    { uses: Map<string, number>; declared: Map<string, number> } {
    const uses = new Map<string, number>(), declared = new Map<string, number>();
    for (const c of [...corpus, ...scripts]) {
      for (const [t] of c.masked.matchAll(/[A-Za-z0-9_]+/g)) {
        this.add(uses, t);
        const i = t.lastIndexOf('__');
        if (i > 0 && i + 2 < t.length) { this.add(uses, t.slice(i + 2)); }
      }
      for (const m of c.masked.matchAll(/(?<![\w.])(?:Relation|Measure)\s+([A-Za-z0-9_]+)/g)) {
        this.add(declared, m[1]!);
      }
    }
    return { uses, declared };
  }
  private static add(m: Map<string, number>, k: string) { m.set(k, (m.get(k) ?? 0) + 1); }
  // Whether a name (as the source writes it, a template's placeholders and all) is written outside the corpus: by its
  // longest literal piece where it has placeholders, which is how a generator or a spec would write it.
  static named(source: string, root = '.'): boolean {
    if (!/\{\w+\}/.test(source)) { return this.whole(source, root); }
    // A piece too short to tell by is taken as named.
    const pieces = source.split(/\{\w+\}/).filter(p => p.replace(/^_+|_+$/g, '').length >= 4);
    if (!pieces.length) { return true; }
    const piece = pieces.reduce((a, b) => (b.length > a.length ? b : a));
    return this.outsideAll(root).includes(piece);
  }
}
