import { describe, expect, it } from 'bun:test';
import { existsSync, readFileSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';

// The author's mode costs play nothing (Studio, OR-3820; the brief: "off unless the mode asks for it, and the quality
// gate's turn and heap measures hold"): what the page's worker and the page run (the site's two entries), and what the
// terminal's player runs, reach no part of Studio, nor the source index it traces words by. Only Studio's own host
// (AuthoredHost) reads a source; the plain host, which every client and the gate's walk play, never does, so with the
// mode off a turn does the same work it did. And the deployed site has no author's mode: its bundles hold none of it.
class Reached {
  private static readonly scan = new Bun.Transpiler({ loader: 'tsx' });
  static from(entries: string[]): Set<string> {
    const seen = new Set<string>(), queue = [...entries];
    while (queue.length) {
      const file = queue.pop()!;
      if (seen.has(file)) { continue; }
      seen.add(file);
      for (const i of this.scan.scanImports(readFileSync(file, 'utf8'))) {
        const to = i.path.startsWith('.') ? this.resolved(join(dirname(file), i.path)) : undefined;
        if (to) { queue.push(to); }
      }
    }
    return new Set([...seen].map(f => relative(process.cwd(), f)));
  }
  private static resolved(path: string): string | undefined {
    return [path, `${path}.ts`, `${path}.tsx`, join(path, 'index.ts')].find(p => /\.tsx?$/.test(p) && existsSync(p));
  }
}
describe('the author\'s mode, off', () => {
  it('is reached by neither the page, its worker, nor the terminal\'s player', () => {
    const reached = Reached.from(['web/engine/engine-worker.ts', 'web/reader/reader-main.tsx', 'src/cli/runner.ts']);
    expect(reached.has('web/engine/engine-host.ts')).toBe(true);
    const studio = [...reached].filter(f => f.startsWith('src/cli/studio/')
      || /^src\/frame\/(provenance|source-index|source-literals)\.ts$/.test(f));
    expect(studio).toEqual([]);
  });
});
