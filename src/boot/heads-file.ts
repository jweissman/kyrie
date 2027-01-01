import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import type { HeadsBuilt } from '../campaign/head-drafts';
import { TreeContent } from './tree-content';

// The adventures' heads as made for a tree (HeadDrafts), one file beside its other caches, under the content hash of
// the engine and data that made them: made by scripts/heads-build.ts, as the site's and the bundles' builds ask it, or
// by the first world of a tree changed since that every adventure is drawn in. Read by every start of a process with a
// file system; the page's engine is built with them (AssetCatalog.heads).
export class HeadsFile implements HeadsBuilt {
  static readonly dir = 'node_modules/.cache/kyrie-heads';
  // The tree this process runs, by its content as first asked: a start asks for the heads twice, as its world is drawn
  // and as they are installed, and a file changed between the two had left the second with none, and the start refused
  // ("plongman is no head": OR-10932).
  private tree?: string;
  constructor(private readonly root = process.cwd()) {}
  // A country's templates are no part of it: a head is the same in every world (HeadDrafts), however its country is
  // drawn, and is written in none of them. A word changed in one had cost the next start two seconds and a half, all
  // the heads made again (OR-13784).
  private get hash(): string { return this.tree ??= TreeContent.hash(this.root, '.kyrt'); }
  private get path(): string { return join(this.root, HeadsFile.dir, 'heads.json'); }
  read(): string | undefined {
    if (!existsSync(this.path)) { return undefined; }
    const text = readFileSync(this.path, 'utf8'), at = text.indexOf('\n');
    return text.slice(0, at) === this.hash ? text.slice(at + 1) : undefined;
  }
  // Moved into place whole, so that whoever reads meanwhile reads all of one or the other. Only a cache: one that
  // cannot be written is only slower.
  write(text: string): void {
    const part = `${this.path}.${process.pid}`;
    try {
      mkdirSync(join(this.root, HeadsFile.dir), { recursive: true });
      writeFileSync(part, `${this.hash}\n${text}`);
      renameSync(part, this.path);
    } catch { /* made again by the next */ }
  }
}
