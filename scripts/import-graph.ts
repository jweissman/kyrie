import { existsSync, readFileSync } from 'node:fs';
import { dirname, relative, resolve } from 'node:path';
import type { Import } from 'bun';

// What each file imports when it runs, read from its text (an import of types alone is erased, and is none): the
// graph the specs a change touches are found by (scripts/test-for.ts). The packages by their names too.
// data: the files of data it is given as values (a .json, a script's text), which nothing here follows.
interface Read { all: string[]; atOnce: string[]; data: string[] }
export class ImportGraph {
  private static readonly loaders = { ts: new Bun.Transpiler({ loader: 'ts' }), tsx: new Bun.Transpiler({ loader: 'tsx' }) };
  private static readonly memo = new Map<string, Read>();
  static readonly packages: Partial<Record<string, string>> = { 'kyr-lang': 'packages/kyr-lang/src/index.ts',
    'kyr-cartographer': 'packages/kyr-cartographer/src/index.ts' };
  static deps(file: string): string[] { return this.read(file).all; }
  // Those of its imports that load as it does, and not those brought in later by import().
  static atOnce(file: string): string[] { return this.read(file).atOnce; }
  static data(file: string): string[] { return this.read(file).data; }
  // Everything brought in at once by a file and what it brings in, itself among them.
  static brought(file: string): Set<string> {
    const seen = new Set([file]);
    for (const f of seen) { for (const dep of this.atOnce(f)) { seen.add(dep); } }
    return seen;
  }
  private static read(file: string): Read {
    const known = this.memo.get(file);
    if (known) { return known; }
    const imports = this.imports(file), found = imports.flatMap(({ kind, path }) => {
      const to = this.resolved(file, path);
      return to === undefined ? [] : [{ kind, to }];
    });
    const read = { all: [...new Set(found.map(i => i.to))],
      atOnce: [...new Set(found.filter(i => i.kind !== 'dynamic-import').map(i => i.to))],
      data: imports.filter(i => /^\..*\.(?!tsx?$)[a-z]+$/.test(i.path) && this.resolved(file, i.path) === undefined)
        .map(i => relative(process.cwd(), resolve(dirname(file), i.path))) };
    this.memo.set(file, read);
    return read;
  }
  // Read without a first line of `#!`, and as the kind of file it is: the scanner takes neither that line nor, of a .ts
  // read as a page, a cast or a generic, and such a file had been said to import nothing (263 of them, OR-13845). What
  // cannot be read at all is said, not passed over.
  private static imports(file: string): Import[] {
    if (!existsSync(file)) { return []; }
    const text = readFileSync(file, 'utf8').replace(/^#!.*/, '');
    try { return this.loaders[file.endsWith('x') ? 'tsx' : 'ts'].scanImports(text); } catch (e) {
      throw new Error(`the imports of ${file} cannot be read`, { cause: e });
    }
  }
  static resolved(from: string, path: string): string | undefined {
    if (!path.startsWith('.')) { return this.packages[path]; }
    const base = resolve(dirname(from), path);
    const file = [base, `${base}.ts`, `${base}.tsx`, `${base}/index.ts`].find(c => /\.tsx?$/.test(c) && existsSync(c));
    return file && relative(process.cwd(), file);
  }
  // How many imports a file stands from the nearest of the files asked for: 0 for one of them, 1 for its importer.
  static distances(files: readonly string[], targets: ReadonlySet<string>): Map<string, number> {
    const importers = new Map<string, string[]>(), seen = new Set<string>(files), stack = [...files];
    while (stack.length) {
      const file = stack.pop()!;
      for (const dep of this.deps(file)) {
        importers.set(dep, [...importers.get(dep) ?? [], file]);
        if (!seen.has(dep)) { seen.add(dep); stack.push(dep); }
      }
    }
    const far = new Map([...targets].map(target => [target, 0]));
    let front = [...targets];
    for (let steps = 1; front.length; steps++) {
      front = [...new Set(front.flatMap(file => importers.get(file) ?? []))].filter(file => !far.has(file));
      for (const file of front) { far.set(file, steps); }
    }
    return far;
  }
}
