import { Glob } from 'bun';
import { readFileSync } from 'node:fs';
import { ImportGraph } from './import-graph';

// The specs that read a kind of file whole (every template's sentences, every pin, every sheet of style), which no
// import and no list of changed specs names (OR-14013): 33 specs stood red on main on 31 December, and four prose
// ratchets were passed by a branch whose three jobs were green. A spec reads what it names, or what a script or a tool
// (src/cli) it imports by name does: a glob ('data/**/*.kyrt'), a folder ('doc/'), a file, or a folder joined of its
// parts (join(root, 'data', 'origins')). What the game reads as it runs is not counted, since every world reads it; nor
// what a file reads that a great many specs reach, as a support of the worlds.
export class CorpusReaders {
  // One in thirty-three: the most widely shared census is reached by thirty of some three thousand.
  static readonly few = 0.03;
  private static readonly roots = 'data|doc|web|test|packages|src|scripts';
  private static readonly written = new RegExp(
    `(['"\`])((?:(?:\\.\\./)*(?:${this.roots})|\\{[^'"\`\\n]*\\})/[^'"\`\\n]*)\\1`, 'g');
  private static readonly joined = new RegExp(
    `(?:join|resolve)\\([^)]*?((?:, )?'(?:${this.roots})'(?:, '[^']*')*)`, 'g');
  // What no reading of its text finds: a spec that draws whole countries, and so reads every template there is.
  static readonly countries: readonly string[] = ['test/small/first-hex-common.test.ts'];
  private static readonly drawn = /^data\/(generation|origins|situations|goings-on|kits)\//;
  // Those among the specs given that read any of the files.
  static of(files: readonly string[], specs: readonly string[]): string[] {
    const reads = this.reads(specs), drawn = files.some(file => this.drawn.test(file));
    const hit = new Set([...new Set([...reads.values()].flat())]
      .filter(path => files.some(file => this.matches(path, file))));
    return specs.filter(spec => (drawn && this.countries.includes(spec)) || reads.get(spec)!.some(p => hit.has(p)));
  }
  // The globs, folders and files each spec reads by.
  static reads(specs: readonly string[]): Map<string, string[]> {
    const known = this.kept.get(specs) ?? this.read(specs);
    this.kept.set(specs, known);
    return known;
  }
  private static readonly kept = new WeakMap<readonly string[], Map<string, string[]>>();
  private static read(specs: readonly string[]): Map<string, string[]> {
    const reached = new Map(specs.map(spec => [spec, this.reach(spec)])), many = new Map<string, number>();
    for (const files of reached.values()) { for (const f of files) { many.set(f, (many.get(f) ?? 0) + 1); } }
    const most = Math.max(1, specs.length * this.few);
    const named = new Map([...many].map(([file, n]) => [file, n <= most ? this.at(file, this.named(readFileSync(file, 'utf8'))) : []]));
    return new Map([...reached].map(([spec, files]) => [spec, [...new Set([...files].flatMap(f => named.get(f)!))]]));
  }
  // The paths a file's code names, and not its comments: a file of code by its own name is an import's, and no reading.
  static named(source: string): string[] {
    const text = source.replace(/^\s*\/\/.*$/gm, '');
    const written = [...text.matchAll(this.written)].map(m => m[2]!.replace(/\$\{[^}]*\}/g, '*')
      .replace(/^(\.\.\/)+/, ''));
    const joined = [...text.matchAll(this.joined)].map(m => `${[...m[1]!.matchAll(/'([^']*)'/g)].map(p => p[1])
      .join('/')}/`);
    return [...new Set([...written, ...joined])].filter(path => /[*{]/.test(path) || !/\.tsx?$/.test(path));
  }
  // A package's scripts and specs are run in it: its own src/ is not the game's.
  private static at(file: string, paths: string[]): string[] {
    const home = /^packages\/[^/]+\//.exec(file)?.[0];
    return home ? paths.map(path => /^(src|test|scripts)\//.test(path) ? `${home}${path}` : path) : paths;
  }
  static matches(path: string, file: string): boolean {
    if (/[*{]/.test(path)) { return new Glob(path).match(file); }
    const own = path.replace(/\/$/, '');
    return own === file || file.startsWith(`${own}/`);
  }
  // A spec, its supports and the scripts it runs, and the tools they name; no further into the game.
  private static reach(spec: string): Set<string> {
    const seen = new Set([spec]), left = [spec];
    for (let file = left.pop(); file; file = left.pop()) {
      if (this.game(file)) { continue; }
      for (const dep of ImportGraph.deps(file)) {
        if (!seen.has(dep) && (!this.game(dep) || dep.startsWith('src/cli/'))) { seen.add(dep); left.push(dep); }
      }
    }
    return seen;
  }
  private static game(file: string): boolean { return /^(src|web|packages\/[^/]+\/src)\//.test(file); }
}
