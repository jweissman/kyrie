import { existsSync, mkdirSync, readFileSync, readdirSync, renameSync, statSync, writeFileSync } from 'node:fs';
import { readFile, writeFile } from 'node:fs/promises';
import { gunzipSync, gzipSync } from 'node:zlib';
import { join, resolve } from 'node:path';
import type { SnapshotStore } from '../session/start-snapshots';

// Snapshot starts kept on disk (StartSnapshots, OR-2710): one gzipped file a start, under the engine's and the data's
// content hash, so that a change to either keys every start afresh and nothing made by other code is ever read. The
// hash is of every file's bytes the engine is (src, the page's engine, the data, and the packages it is built on, by
// their lock); worked out once for each state of the tree and kept by the files' sizes and times (a stat of each, ten
// milliseconds, where reading them all is seventy to three hundred).
export class StartSnapshotFiles implements SnapshotStore {
  // The language among them (packages/kyr-lang): the site keeps parses under this hash too (ParsePack), and a grammar
  // changed alone had kept the parses of the one before.
  static readonly engine = ['src', 'web/engine', 'web/scenarios.ts', 'data', 'packages/kyr-lang/src', 'package.json',
    'bun.lock'];
  static readonly dir = 'node_modules/.cache/kyrie-snapshots';
  // zipped: kept gzipped (the terminal's own), or as plain JSON (the site's, which its server compresses).
  private constructor(private readonly dir: string, readonly content: string, private readonly zipped = true) {}
  // Plain JSON snapshots under a content hash given (the site's, as it is built: scripts/site-snapshots).
  static plain(dir: string, content: string): StartSnapshotFiles {
    return new StartSnapshotFiles(dir, content, false);
  }
  // The store under a tree (the checkout's own, by default), or another directory. Its content is the tree's, and
  // where the tree is: a start drawn from the files on disk names them where they are (a module's bundle by its path),
  // so a snapshot made in one checkout is never taken up in another.
  static open(root = process.cwd(), dir = join(root, this.dir)): StartSnapshotFiles {
    return new StartSnapshotFiles(dir, `${this.hash(root)}.${Bun.hash(resolve(root)).toString(36)}`);
  }
  async read(key: string): Promise<string | undefined> {
    const path = this.path(key);
    if (!existsSync(path)) { return undefined; }
    const bytes = await readFile(path);
    return (this.zipped ? gunzipSync(bytes) : bytes).toString('utf8');
  }
  readNow(key: string): string | undefined {
    const path = this.path(key);
    if (!existsSync(path)) { return undefined; }
    const bytes = readFileSync(path);
    return (this.zipped ? gunzipSync(bytes) : bytes).toString('utf8');
  }
  async write(key: string, text: string): Promise<void> {
    mkdirSync(this.dir, { recursive: true });
    const path = this.path(key), part = `${path}.${process.pid}`;
    await writeFile(part, this.zipped ? gzipSync(text, { level: 6 }) : text);
    renameSync(part, path);
  }
  path(key: string): string { return join(this.dir, `${key}.json${this.zipped ? '.gz' : ''}`); }
  // The content hash of the engine under a tree.
  static hash(root: string): string {
    const files = this.engine.flatMap(p => this.files(resolve(root, p))).sort();
    const stats = new Bun.CryptoHasher('sha1');
    for (const f of files) { const s = statSync(f); stats.update(`${f}\0${s.size}\0${s.mtimeMs}\n`); }
    const fingerprint = stats.digest('hex'), memo = join(root, this.dir, 'content.json');
    try {
      const kept = JSON.parse(readFileSync(memo, 'utf8')) as { fingerprint: string; content: string };
      if (kept.fingerprint === fingerprint) { return kept.content; }
    } catch { /* none kept yet, or unreadable: worked out again */ }
    const bytes = new Bun.CryptoHasher('sha1');
    for (const f of files) { bytes.update(f.slice(root.length)).update('\0').update(readFileSync(f)); }
    const content = bytes.digest('hex').slice(0, 16);
    try {
      mkdirSync(join(root, this.dir), { recursive: true });
      writeFileSync(memo, JSON.stringify({ fingerprint, content }));
    } catch { /* only slower next time */ }
    return content;
  }
  private static files(path: string): string[] {
    if (!existsSync(path)) { return []; }
    if (!statSync(path).isDirectory()) { return [path]; }
    return readdirSync(path, { withFileTypes: true }).flatMap(e =>
      e.isDirectory() ? this.files(join(path, e.name)) : [join(path, e.name)]);
  }
}
