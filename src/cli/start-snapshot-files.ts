import { existsSync, mkdirSync, readFileSync, renameSync } from 'node:fs';
import { readFile, writeFile } from 'node:fs/promises';
import { gunzipSync, gzipSync } from 'node:zlib';
import { join, resolve } from 'node:path';
import { TreeContent } from '../campaign/tree-content';
import type { SnapshotStore } from '../session/start-snapshots';

// Snapshot starts kept on disk (StartSnapshots, OR-2710): one gzipped file a start, under the engine's and the data's
// content hash, so that a change to either keys every start afresh and nothing made by other code is ever read
// (TreeContent).
export class StartSnapshotFiles implements SnapshotStore {
  static readonly dir = TreeContent.dir;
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
  static hash(root: string): string { return TreeContent.hash(root); }
}
