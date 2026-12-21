// The documents taken out of the tree and kept at a tag (the owner, 28 December: "purge, prune and archive the docs
// pretty aggressively, as long as it's definitively outdated and the actual info is captured somewhere"). Each archived
// path is listed in doc/ARCHIVE.md with where its still-true content now lives, and is read at the tag:
// `git show docs-archive-2026-12-28:<path>`. A citation of one is written `<path> (archived: docs-archive-2026-12-28)`,
// and holds when the manifest lists the path, a folder of it, or a file under it. The manifest, not the tag, is what is
// checked: CI's shallow checkouts carry no tags.
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

export class DocArchive {
  static readonly tag = 'docs-archive-2026-12-28';
  static readonly note = `(archived: ${DocArchive.tag})`;
  static readonly manifest = 'doc/ARCHIVE.md';
  private static listed: string[] | undefined;
  // Every path the manifest lists, a file or a folder (ending in "/"), from its lines "- `<path>`: <where>".
  static paths(): string[] {
    if (this.listed) { return this.listed; }
    const file = join(import.meta.dir, '..', this.manifest);
    const text = existsSync(file) ? readFileSync(file, 'utf8') : '';
    return this.listed = [...text.matchAll(/^- `([^`]+)`/gm)].map(m => m[1]!);
  }
  // Whether a path (an anchor and a trailing "/" ignored) is archived: listed, inside a listed folder, or a folder
  // holding something listed.
  static has(path: string): boolean {
    const p = path.replace(/#.*$/, '').replace(/\/$/, '');
    return p.length > 0 && this.paths().some(a => a === p || a === `${p}/`
      || a.endsWith('/') && p.startsWith(a) || a.startsWith(`${p}/`));
  }
  // Whether the text at an offset, just after a path, carries the archive's note.
  static noted(text: string, at: number): boolean {
    return text.startsWith(` ${this.note}`, at);
  }
}
