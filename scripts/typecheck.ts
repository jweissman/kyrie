#!/usr/bin/env bun
// The whole tree typechecked by its parts (OR-13822, DR-636; the owner, 30 December: "I just keep thinking `tsc` should
// take tens of seconds, not minutes"). One program over the root held 7,000 files at once, 3.5 GB of it, and a second
// one read the page again beside it. Here each part is a program of its own that reads those beneath it by their
// declarations, never their sources: each package (packages/*/src, found by itself); the sources, src and the page; the
// tools, scripts and what the specs share; and then what nobody reads, the small specs, the others and each package's.
// tsgo builds them in that order, keeps what it found of each, and checks again only a part whose own files or the
// declarations it reads have changed, and in it only what those reach. Nothing is left unchecked: every file is in one
// part, no type a declaration leaves out may be leaned on (HiddenTypes), and the night checks the whole by tsc itself
// (typecheck:tsc).
// The parts are written afresh each time from the files as they are (node_modules/.cache/tsc/parts), so that a file or
// a package added is in one by being there. A package wants nothing of its own for it: no folder of types, no export of
// them.
//   bun scripts/typecheck.ts [--fresh] [packages/kyr-lang …]      (run by `bun run typecheck`, in a slot)
//     --fresh: with nothing kept, as CI does; a package named: it and its specs alone
//     --tsc: by tsc itself, a process to a part, with nothing kept, as the night does (`bun run typecheck:tsc`): over
//       the root in one program it had run out of node's own 4 GB
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';
import { HiddenTypes } from './hidden-types';

interface Manifest { name: string; dependencies?: Record<string, string>; devDependencies?: Record<string, string> }
export interface Part { name: string; files: string[]; reads: string[]; read: boolean; base: string }
export class Typecheck {
  static readonly kept = 'node_modules/.cache/tsc/parts';
  // Every source read, by its path.
  readonly texts = new Map<string, string>();
  private shapes?: string[];
  // Where a compiler keeps what it found: each its own, for neither reads the other's.
  readonly kept: string;
  constructor(readonly root = '.', readonly by: 'tsgo' | 'tsc' = 'tsgo') {
    this.kept = by === 'tsgo' ? Typecheck.kept : 'node_modules/.cache/tsc/parts-tsc';
  }
  private glob(...patterns: string[]): string[] {
    return patterns.flatMap(p => [...new Bun.Glob(p).scanSync(this.root)]).filter(f => !f.includes('node_modules/')).sort();
  }
  // The packages, each after those its package.json names; and of each, those it names.
  packages(): Map<string, string[]> {
    const said = new Map(this.glob('packages/*/package.json').map(f => {
      const { name, dependencies, devDependencies } = JSON.parse(readFileSync(join(this.root, f), 'utf8')) as Manifest;
      return [name, { at: dirname(f), needs: Object.keys({ ...dependencies, ...devDependencies }) }] as const;
    }));
    const out = new Map<string, string[]>();
    for (const name of said.keys()) { Typecheck.after(name, said, out, []); }
    return out;
  }
  private static after(name: string, said: ReadonlyMap<string, { at: string; needs: string[] }>,
    out: Map<string, string[]>, under: readonly string[]): void {
    const { at, needs } = said.get(name)!, ours = needs.filter(n => said.has(n));
    if (under.includes(name)) { throw new Error(`Packages that need each other: ${[...under, name].join(' > ')}`); }
    for (const n of ours) { this.after(n, said, out, [...under, name]); }
    out.set(at, ours.map(n => said.get(n)!.at));
  }
  // Each part, those beneath it first. A file is the first part's that holds or imports it; a package's part holds
  // nothing from outside its folder, so that an import of the game's in it is an error.
  parts(): Part[] {
    const packages = this.packages(), all = [...packages.keys()], base = 'tsconfig.json', owned = new Set<string>();
    const src = { name: 'sources', read: true, reads: all, base }, tools = { name: 'tools', read: true, base };
    const above = { read: false, reads: [...all, 'sources', 'tools'], base };
    return [
      ...[...packages].map(([p, reads]) => this.part(owned, { name: p, read: true, reads, base: `${p}/tsconfig.json` },
        [`${p}/src/**/*.{ts,tsx}`], `${p}/`)),
      this.part(owned, src, ['index.ts', '{src,web}/**/*.{ts,tsx}']),
      this.part(owned, { ...tools, reads: [...all, 'sources'] },
        ['*.{ts,mts}', '{scripts,test}/**/*.{ts,tsx,mts}']),
      this.part(owned, { ...above, name: 'small' }, ['test/small/**/*.{ts,tsx}']),
      this.part(owned, { ...above, name: 'specs' }, ['test/**/*.{ts,tsx}']),
      ...[...packages].map(([p, reads]) => this.part(owned, { name: `${p}-specs`, read: false, reads: [p, ...reads],
        base: `${p}/tsconfig.json` }, [`${p}/{test,scripts}/**/*.{ts,tsx}`], `${p}/`)),
    ].filter(p => p.files.length);
  }
  // A part of what no part before it has (owned): no spec where others read it, nothing from outside its folder.
  private part(owned: Set<string>, part: Omit<Part, 'files'>, patterns: string[], within = ''): Part {
    const from = this.glob(...patterns).filter(f => !owned.has(f) && !(part.read && /\.test\.tsx?$/.test(f)));
    const files = this.with(from, f => f.startsWith(within) && !owned.has(f));
    for (const f of files) { owned.add(f); }
    const shapes = (this.shapes ??= this.glob('{src,web}/**/*.d.ts', 'packages/*/src/**/*.d.ts'))
      .filter(f => f.startsWith(within));
    return { ...part, files: files.length ? [...new Set([...shapes, ...files])] : [] };
  }
  // The files, with the tables of JSON they import, which a part must name, and any source not yet a part's.
  private with(from: string[], free: (file: string) => boolean): string[] {
    const files = new Set(from);
    for (const file of files) { for (const f of this.imported(file)) { if (free(f)) { files.add(f); } } }
    return [...files].sort();
  }
  private imported(file: string): string[] {
    if (!/\.m?tsx?$/.test(file)) { return []; }
    const text = readFileSync(join(this.root, file), 'utf8');
    this.texts.set(file, text);
    return [...text.matchAll(/(?:\bfrom|\bimport)\s*\(?\s*['"](\.[^'"]+)['"]/g)].flatMap(m => {
      const to = relative(resolve(this.root), resolve(this.root, dirname(file), m[1]!));
      const found = ['', '.ts', '.tsx', '/index.ts', '/index.tsx'].map(end => to + end)
        .find(f => /\.(m?tsx?|json)$/.test(f) && existsSync(join(this.root, f)));
      // One declared beside it (a grammar's recipe, 130 KB of it) is read as declared.
      if (found?.endsWith('.json') && existsSync(join(this.root, found.replace(/json$/, 'd.json.ts')))) { return []; }
      return found ? [found] : [];
    });
  }
  // A part's project: read by others, it writes its declarations; read by nobody, it writes nothing.
  private config({ name, files, reads, read, base }: Part): string {
    const { kept } = this, at = dirname(join(kept, name));
    return JSON.stringify({ extends: relative(at, base), include: [], exclude: [],
      files: files.map(f => relative(at, f)),
      references: reads.map(r => ({ path: relative(at, join(kept, `${r}.json`)) })),
      compilerOptions: { ...read ? { composite: true, noEmit: false, declaration: true, emitDeclarationOnly: true }
        : { incremental: true },
      // The page's own names (document, a style) are everybody's but a package's, as in one program over the root.
      ...name.startsWith('packages/') ? {} : { lib: ['ESNext', 'DOM', 'DOM.Iterable'] },
      rootDir: relative(at, '.'), outDir: relative(at, join(kept, 'out')),
      tsBuildInfoFile: relative(at, join(kept, `${name}.tsbuildinfo`)) } }, undefined, 1);
  }
  // Written only where it is other than it was: a project newer than what is kept of it is checked again.
  write(parts = this.parts()): void {
    const whole = JSON.stringify({ files: [], references: parts.map(p => ({ path: `./${p.name}.json` })) });
    for (const [name, text] of [...parts.map(p => [p.name, this.config(p)] as const), ['whole', whole] as const]) {
      const path = join(this.root, this.kept, `${name}.json`);
      if (existsSync(path) && readFileSync(path, 'utf8') === text) { continue; }
      mkdirSync(dirname(path), { recursive: true });
      writeFileSync(path, text);
    }
  }
  // Two checkers and one part at a time: four are five seconds sooner, and as much as half a gigabyte more. tsgo is
  // told to gather sooner above 2.5 GB (GOMEMLIMIT), so that it stays in the 3 GB `bun run typecheck` asks for.
  command(names = ['whole']): string[] {
    return [resolve('node_modules/.bin', this.by), '-b', ...names.map(n => join(this.kept, `${n}.json`)),
      ...this.by === 'tsgo' ? ['--checkers', '2', '--builders', '1'] : []];
  }
  static main(argv: string[]): number {
    const check = new Typecheck('.', argv.includes('--tsc') ? 'tsc' : 'tsgo'), asked = argv.filter(a => !a.startsWith('--')).map(a => a.replace(/\/$/, ''));
    const unknown = asked.filter(a => !check.packages().has(a));
    if (unknown.length) { throw new Error(`No package ${unknown.join(', ')}: ${[...check.packages().keys()].join(', ')}`); }
    if (check.by === 'tsc' || argv.includes('--fresh')) { rmSync(check.kept, { recursive: true, force: true }); }
    const parts = check.parts();
    check.write(parts);
    const hidden = HiddenTypes.found(check.texts, new Set(parts.filter(p => p.read).flatMap(p => p.files)));
    for (const place of hidden) { console.error(`${place}: a private member, which no other part can read the type of`); }
    const names = asked.flatMap(a => [a, `${a}-specs`]).filter(n => parts.some(p => p.name === n));
    // A part after those beneath it; what stands on one that fails is told of it, and the rest are still checked.
    const runs = check.by === 'tsc' ? (names.length ? names : parts.map(p => p.name)).map(n => [n])
      : [names.length ? names : undefined];
    const exits = runs.map(run => Bun.spawnSync(check.command(run),
      { stdout: 'inherit', stderr: 'inherit', env: { GOMEMLIMIT: '2500MiB', ...process.env } }).exitCode);
    return exits.find(e => e !== 0) ?? (hidden.length ? 1 : 0);
  }
}
if (import.meta.main) { process.exitCode = Typecheck.main(process.argv.slice(2)); }
