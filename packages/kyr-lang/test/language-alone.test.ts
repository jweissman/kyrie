import { describe, expect, it } from 'bun:test';
import { readFileSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';
import { Glob } from 'bun';
import kept from './timings.json';

// The package stands alone (OR-8703, OR-10369): its sources, its tools and its specs import what is in it and what
// its package.json names, nothing of Kyrie; run from its own folder nothing is preloaded (the root's bunfig boots
// Kyrie); and its whole proof stays short, by the times kept beside its specs (`bun run timings` keeps them).
class Package {
  static readonly root = join(import.meta.dir, '..');
  static read(file: string): string { return readFileSync(join(this.root, file), 'utf8'); }
  static files(...dirs: string[]): string[] {
    return dirs.flatMap(dir => [...new Glob(`${dir}/**/*.ts`).scanSync(this.root)].sort());
  }
  static named(key: 'dependencies' | 'devDependencies'): string[] {
    return Object.keys((JSON.parse(this.read('package.json')) as Record<typeof key, Record<string, string>>)[key]);
  }
  // What the files of a folder import that is neither within the package nor named.
  static beyond(files: string[], named: RegExp): string[] {
    return files.flatMap(file => [...this.read(file).matchAll(/(?:from |import\(|^import )'([^']+)'/gm)]
      .map(m => m[1]!).filter(to => to.startsWith('.') ? relative(this.root, join(this.root, dirname(file), to))
        .startsWith('..') : !named.test(to)).map(to => `${file}: ${to}`));
  }
  // A source and every one it is made of, each with what it imports, its types among them; not looked into: `past`.
  static made(root: string, past: string): Map<string, string[]> {
    const found = new Map<string, string[]>(), due = [root];
    for (const file of due) {
      if (found.has(file)) { continue; }
      const to = [...this.read(`src/${file}.ts`).matchAll(/(?:from |import\(|^import )'([^']+)'/gm)].map(m => m[1]!);
      found.set(file, to);
      for (const t of to) { if (t !== past && t.startsWith('./')) { due.push(t.slice(2)); } }
    }
    return found;
  }
}
describe('the language alone', () => {
  it('imports in its sources only itself and what it depends on, no file system among them', () => {
    expect(Package.files('src').length).toBeGreaterThan(100);
    expect(Package.beyond(Package.files('src'), new RegExp(`^(${Package.named('dependencies').join('|')})$`)))
      .toEqual([]);
  });
  it('is proved by specs and tools that import nothing of Kyrie', () => {
    const named = new RegExp(`^(bun|bun:test|node:.*|kyr-lang|${
      [...Package.named('dependencies'), ...Package.named('devDependencies')].join('|')})$`);
    expect(Package.beyond(Package.files('test', 'scripts'), named)).toEqual([]);
  });
  // OR-10482: a world is of a definition (world-definition.ts), and none of its files knows what else a module says.
  it('has a World made of files that name no module, but for what a World unsaid is of', () => {
    const files = Package.made('world', './module'), imports = [...files].flatMap(([file, to]) => to.map(t => [file, t]));
    expect(files.size).toBeGreaterThan(15);
    expect(files.get('world-definition')).toEqual([]);
    expect(imports.filter(([, to]) => to === './module' || !to!.startsWith('./'))).toEqual([['world', './module']]);
    expect(Package.read('src/world.ts').replace(/^\s*\/\/.*$/gm, '').match(/.*\bModule\b.*/g)).toEqual([
      expect.stringContaining("import type { Module } from './module';"),
      'export class World<D extends WorldDefinition = Module> {']);
  });
  it('preloads nothing', () => { expect(Package.read('bunfig.toml')).not.toMatch(/^\s*preload/m); });
  it('keeps a time for each spec, the whole well under a minute', () => {
    const times: Record<string, number> = kept.files, specs = Package.files('test').filter(f => f.endsWith('.test.ts'));
    expect(specs.filter(f => times[f] === undefined)).toEqual([]);
    expect(Object.keys(times).filter(f => !specs.includes(f))).toEqual([]);
    expect(specs.filter(f => times[f]! > 5000)).toEqual([]);
    expect(Object.values(times).reduce((a, b) => a + b, 0)).toBeLessThan(30000);
  });
});
