import { readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { AssetCatalog } from '../../src/cli/asset-catalog';
import { BundledFiles } from '../../web/bundled-files';

// The page's copy of data/ (web/bundles.generated.json), no older than what it copies. A rebase brings new rules and
// leaves the copy behind, and a spec on the page's engine then fails of what main has right: no life of any origin
// began for a measure the copy had not heard of (1 January). So a spec worker, which reads the copy as it begins, has
// it written again where it is stale, in under a second; where it is not, the asking is some twenty milliseconds.
export class FreshCopy {
  static readonly file = 'web/bundles.generated.json';
  // Whether anything the copy is made of has been written, added or taken away since it was.
  static stale(root: string): boolean {
    const made = statSync(join(root, this.file), { throwIfNoEntry: false })?.mtimeMs ?? 0;
    const newer = (path: string) => statSync(join(root, 'data', path)).mtimeMs > made;
    const within = (dir: string): boolean => readdirSync(join(root, 'data', dir), { withFileTypes: true }).some(e => {
      const path = `${dir}${e.name}`;
      if (e.isDirectory()) { return !AssetCatalog.skipped.test(`${path}/`) && (newer(path) || within(`${path}/`)); }
      return AssetCatalog.read.test(path) && newer(path);
    });
    return within('');
  }
  static write(root: string): void {
    const made = Bun.spawnSync([process.execPath, '--config=/dev/null', '-e',
      "const { AssetCatalog } = await import('./src/cli/asset-catalog'); await AssetCatalog.write(process.cwd());"], { cwd: root });
    if (made.exitCode) { throw new Error(`${this.file} is stale, and was not written again: ${made.stderr.toString()}`); }
  }
}
const root = join(import.meta.dir, '../..'), kept = BundledFiles.bytes.bind(BundledFiles);
BundledFiles.bytes = () => {
  if (FreshCopy.stale(root)) { FreshCopy.write(root); }
  return kept();
};
