import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { EngineAhead } from '../../web/engine/engine-ahead';
import { StartSnapshotFiles } from './start-snapshot-files';

// The worlds the terminal's New Game takes up, made ahead in the checkout as the site makes its own (OR-7712;
// EngineAhead, OR-2711): `bun scripts/site-snapshots.ts node_modules/.cache/kyrie-ahead`. Where they are made, the
// title names a seed of the pool and Set out now takes up its start, kept under the tree's content hash, instead of
// drawing and composing a world (some three seconds); where none is made, or the tree has changed since, the world is
// drawn as ever. A cache: nothing in play knows which it was.
export class TerminalAhead {
  static readonly dir = 'node_modules/.cache/kyrie-ahead';
  static open(root = process.cwd()): boolean {
    const dir = join(root, this.dir);
    if (!existsSync(join(dir, `${EngineAhead.indexKey}.json`))) { return false; }
    EngineAhead.store = StartSnapshotFiles.plain(dir, StartSnapshotFiles.hash(root));
    return true;
  }
}
