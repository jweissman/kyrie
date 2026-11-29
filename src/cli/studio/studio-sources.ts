import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative, resolve, sep } from 'node:path';
import { SourceIndex } from '../../frame/source-index';

// The files Studio reads its words from (OR-3820): the checkout's data/, the Kyr, the templates and the tables (the
// catalogs, the Orsino sources and the paintings' records aside, as the page's bundle leaves them: AssetCatalog), and
// the TypeScript of src/ and web/engine, whose words are read only, to say which writer wrote a line. Read once, as
// Studio begins, and again for a file it saves.
export class StudioSources {
  static readonly skipped = /^data\/(catalog|sources|paintings)\/|\.generated\./;
  static readonly roots = ['data', 'src', 'web/engine'];
  readonly files: Record<string, string> = {};
  private built?: SourceIndex;
  // files: the texts themselves, where they are given (a spec's fragment), in place of the checkout's.
  constructor(readonly root: string, files?: Record<string, string>) {
    if (files) { Object.assign(this.files, files); return; }
    for (const dir of StudioSources.roots) { this.walk(join(root, dir)); }
  }
  get index(): SourceIndex { return this.built ??= SourceIndex.of(this.files); }
  // A file as it now is (saved by Studio into its worktree): its words read again, as the next lookup asks.
  update(file: string, text: string): void { this.files[file] = text; this.built = undefined; }
  // A file's text as the checkout holds it, by its path from the root; none for a path that leaves the root.
  read(file: string): string | undefined { return this.inside(file) ? this.files[file] : undefined; }
  inside(file: string): boolean {
    const at = resolve(this.root, file);
    return at.startsWith(resolve(this.root) + sep) && relative(this.root, at).split(sep).join('/') === file;
  }
  private walk(dir: string): void {
    let names: string[];
    try { names = readdirSync(dir); } catch { return; }
    for (const name of names.sort()) {
      const path = join(dir, name), file = relative(this.root, path).split(sep).join('/');
      if (StudioSources.skipped.test(file)) { continue; }
      if (statSync(path).isDirectory()) { this.walk(path); continue; }
      if (/\.(kyr|kyrt|json|tsx?)$/.test(name)) { this.files[file] = readFileSync(path, 'utf8'); }
    }
  }
}
