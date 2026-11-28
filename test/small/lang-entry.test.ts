import { describe, expect, it } from 'bun:test';
import { readFileSync } from 'node:fs';
import { Glob } from 'bun';

// Kyr's one public entry: the package kyr-lang (packages/kyr-lang; platform-separation.md, stage 2), whose exports
// name only its entry (src/index.ts). Code outside the package imports it by its name, never a file within it by a
// path, nor a subpath the package does not export, so that the language's files can move and change behind it. The
// parse store, node's file system, is the runtime's adapter (ParseCache.store), not the language's surface.
// Deep imports into the language counted 1237 on 24 November and fell one by one (the history is this file's in git);
// on 28 November the rest were re-pointed at the entry by one codemod, a file's imports of it merged into one, and the
// language moved into its package (OR-2230). None is kept.
const kept = 0;
class Deep {
  // Imported from, when wanted, or as a type: a path into the package's folder, or a subpath of its name.
  private static readonly into = /(?:from\s+|import\(\s*)'(?:[^']*\/packages\/kyr-lang\/[^']*|kyr-lang\/[^']+)'/g;
  static count(): number {
    const roots = ['src/**/*.ts', 'web/**/*.{ts,tsx}', 'scripts/**/*.ts', 'test/**/*.ts', 'bin/**/*.ts', 'index.ts'];
    let n = 0;
    for (const f of roots.flatMap(g => [...new Glob(g).scanSync('.')])) {
      n += [...readFileSync(f, 'utf8').matchAll(this.into)].length;
    }
    return n;
  }
}
describe("Kyr's public entry", () => {
  const now = Deep.count();
  it('gains no deep import into the language', () => {
    expect(now).toBeLessThanOrEqual(kept);
  });
  it('keeps its count as it falls', () => {
    expect(kept).toBeLessThanOrEqual(now);
  });
});
