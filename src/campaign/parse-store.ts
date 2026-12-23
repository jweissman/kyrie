import { createHash } from 'node:crypto';
import { Config } from '../ports/config';
import { existsSync, mkdirSync, readFileSync, readdirSync, rmSync, statSync, utimesSync, writeFileSync, renameSync }
  from 'node:fs';
import { join, relative, resolve } from 'node:path';
import { deserialize, serialize } from 'node:v8';
import type { Module, ParseStorage } from 'kyr-lang';

// Parsed Kyr kept on disk between processes (Mission 18's measure of the test suite: a session's start was nine to
// eleven seconds, most of it parsing the same shared rules and adventures in every one of a suite's isolated workers).
// Each text is kept by what it was read with: the grammar and the code that reads it (the language's own sources, and
// the catalogs a module's kinds are read among), so that any change to the language reads every text afresh. For a
// process with a file system; the browser keeps its parses in IndexedDB instead (web/engine/parse-keep.ts), by the
// build's stamp, so that each deploy reads afresh (AX-09).
export class ParseStore implements ParseStorage {
  private constructor(private readonly dir: string, private readonly version: string, readonly root: string) {}
  // The language's edition: the hash of its sources (ParseStorage.edition).
  get edition(): string { return this.version; }
  // Written out as it is given and read back afresh: what it gives is the reader's own (see ParseCache.store).
  readonly copies = true;
  // And what a module's own files are compiled by, kept beside their parses (see CompiledModules).
  static readonly sources = ['packages/kyr-lang/src', 'src/information', 'src/canon', 'data/catalog',
    'src/campaign/module-bundle.ts', 'src/campaign/module-shadow.ts', 'src/campaign/compiled-modules.ts',
    'src/campaign/parse-store.ts', 'src/world/adventure-heads.ts'];
  static open(root = process.cwd()): ParseStore | undefined {
    if (!Config.current.parseStore || !existsSync(join(root, 'packages/kyr-lang/src/Kyr.ohm'))) {
      return undefined;
    }
    // Each source by its path within the root, so that every worktree of the same sources reads the same edition (a
    // worktree's seeded store, scripts/machine/cache-seed.sh, had been read by none: its paths were the gate's).
    const hash = createHash('sha1');
    for (const file of this.sources.flatMap(d => this.files(join(root, d))).sort()) {
      hash.update(relative(root, file)).update(readFileSync(file));
    }
    const store = Config.current.parseDir ?? resolve(root, 'node_modules/.cache/kyrie-parse'), version = hash.digest('hex');
    const dir = join(store, version.slice(0, 16));
    mkdirSync(dir, { recursive: true });
    // A version opened is in use: its directory's time says so (see prune).
    try { utimesSync(dir, new Date(), new Date()); } catch { /* only that it may be let go sooner */ }
    this.prune(store, dir);
    return new ParseStore(dir, version, resolve(root));
  }
  // Each version of the language keeps its parses apart, and only the newest few are kept, none past a day: the store
  // had grown to eight gigabytes of parses no version would read again, and once held to a day alone, to five in a
  // tree where the language was worked on (28 December), each edit to it leaving a version of 200 MB. And the store as
  // it was before, one file a parse of any version, all at once.
  static readonly most = 3;
  private static prune(store: string, keep: string) {
    const stale = Date.now() - 24 * 3600 * 1000, versions: { path: string; at: number; dir: boolean }[] = [];
    for (const name of readdirSync(store)) {
      const path = join(store, name);
      try {
        const s = statSync(path);
        if (path !== keep) { versions.push({ path, at: s.mtimeMs, dir: s.isDirectory() }); }
      } catch { /* Gone already. */ }
    }
    const held = new Set(versions.filter(v => v.dir && v.at >= stale).sort((x, y) => y.at - x.at)
      .slice(0, ParseStore.most - 1).map(v => v.path));
    for (const { path } of versions.filter(v => !held.has(v.path))) {
      try { rmSync(path, { recursive: true, force: true }); } catch { /* Another process's: only slower. */ }
    }
  }
  private static files(dir: string): string[] {
    if (!existsSync(dir)) { return []; }
    if (!statSync(dir).isDirectory()) { return [dir]; }
    return readdirSync(dir).flatMap(name => {
      const path = join(dir, name);
      return statSync(path).isDirectory() ? this.files(path) : /\.(ts|ohm|json)$/.test(name) ? [path] : [];
    });
  }
  private path(key: string): string {
    return join(this.dir, createHash('sha1').update(this.version).update(key).digest('hex'));
  }
  get(key: string): Module | undefined {
    const path = this.path(key), waiting = this.waiting.get(path);
    try { return deserialize(waiting ?? readFileSync(path)) as Module; } catch { return undefined; }
  }

  // Copied as it is given (its serialization), and written once writing rests (`rest` after the last given) or the
  // process ends, never within the work that gave it: a cold start's writes, every parse and shape kept a file of its
  // own, had been a tenth of its time (OR-7850). Read back from what waits until then.
  set(key: string, module: Module) {
    try { this.waiting.set(this.path(key), serialize(module)); } catch { return; }
    this.last = performance.now();
    this.pending ??= setTimeout(() => { this.rested(); }, ParseStore.rest);
    ParseStore.unwritten.add(this);
    if (!ParseStore.exiting) {
      ParseStore.exiting = true;
      process.once('exit', () => { for (const store of ParseStore.unwritten) { store.write(); } });
    }
  }
  static readonly rest = 250;
  private readonly waiting = new Map<string, Buffer>();
  private pending?: ReturnType<typeof setTimeout>;
  private last = 0;
  private static readonly unwritten = new Set<ParseStore>();
  private static exiting = false;
  private rested(): void {
    const quiet = performance.now() - this.last;
    if (quiet >= ParseStore.rest) { this.write(); return; }
    this.pending = setTimeout(() => { this.rested(); }, ParseStore.rest - quiet);
  }
  // What waits, written: each whole, then moved into place, so that a worker reading at the same moment reads all of
  // it or none.
  write(): void {
    clearTimeout(this.pending); this.pending = undefined;
    for (const [path, bytes] of this.waiting) {
      try {
        const part = `${path}.${process.pid}`;
        writeFileSync(part, bytes);
        renameSync(part, path);
      } catch { /* A store that cannot be written is only slower. */ }
    }
    this.waiting.clear(); ParseStore.unwritten.delete(this);
  }
}
