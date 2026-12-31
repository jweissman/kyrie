import { existsSync, readFileSync } from 'node:fs';
import { dirname, relative, resolve } from 'node:path';

// What each file imports when it runs, read from its text (an import of types alone is erased, and is none): the
// graph the specs a change touches are found by (scripts/test-for.ts). The packages by their names too.
export class ImportGraph {
  private static readonly transpiler = new Bun.Transpiler({ loader: 'tsx' });
  private static readonly memo = new Map<string, string[]>();
  static readonly packages: Partial<Record<string, string>> = { 'kyr-lang': 'packages/kyr-lang/src/index.ts',
    'kyr-cartographer': 'packages/kyr-cartographer/src/index.ts' };
  static deps(file: string): string[] {
    const known = this.memo.get(file);
    if (known) { return known; }
    let found: string[] = [];
    try {
      const paths = this.transpiler.scanImports(readFileSync(file, 'utf8')).map(i => this.resolved(file, i.path));
      found = [...new Set(paths.filter(path => path !== undefined))];
    } catch { found = []; }
    this.memo.set(file, found);
    return found;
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
