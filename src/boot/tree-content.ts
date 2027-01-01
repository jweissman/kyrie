import { existsSync, mkdirSync, readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { extname, join, resolve } from 'node:path';

// What the engine and its data are under a tree, as one hash of every file's bytes (src, the page's engine, the data,
// and the packages it is built on, by their lock): what is made by them is kept under it, so that nothing made by
// other code is ever read (StartSnapshotFiles, HeadsFile). Worked out once for each state of the tree and kept by the
// files' sizes and times (a stat of each, ten milliseconds, where reading them all is seventy to three hundred).
export class TreeContent {
  // The language among them (packages/kyr-lang): the site keeps parses under this hash too (ParsePack), and a grammar
  // changed alone had kept the parses of the one before.
  static readonly engine = ['src', 'web/engine', 'web/scenarios.ts', 'data', 'packages/kyr-lang/src', 'package.json',
    'bun.lock'];
  // Where the hash worked out last is kept, beside the starts kept under it.
  static readonly dir = 'node_modules/.cache/kyrie-snapshots';
  // The content hash of the engine under a tree; without: that of all but the files of one ending (.kyrt), for what is
  // made of none of them (HeadsFile).
  static hash(root: string, without = ''): string {
    const files = this.engine.flatMap(p => this.files(resolve(root, p))).filter(f => !without || extname(f) !== without)
      .sort();
    const stats = new Bun.CryptoHasher('sha1');
    for (const f of files) { const s = statSync(f); stats.update(`${f}\0${s.size}\0${s.mtimeMs}\n`); }
    const fingerprint = stats.digest('hex'), memo = join(root, this.dir, `content${without}.json`);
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
