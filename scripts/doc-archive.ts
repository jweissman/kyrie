// The documents taken out of the tree and kept at a tag (the owner, 28 December: "purge, prune and archive the docs
// pretty aggressively, as long as it's definitively outdated and the actual info is captured somewhere"; and again the
// same day: "even more aggressively retiring older docs"; and again: "I still feel 1m sloc markdown is excessive").
// Each archived path is listed in doc/ARCHIVE.md, under the heading of the tag that holds it, with where its still-true
// content now lives, and is read at that tag: `git show <tag>:<path>`. A citation of one is written `<path> (archived:
// <tag>)`, and holds when the manifest lists the path under that tag, a folder of it, or a file under it. The manifest,
// not the tag, is what is checked: CI's shallow checkouts carry no tags.
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

export class DocArchive {
  // The tags, oldest first: the history (docs-archive), the second prune of the same day (docs-prune), the decisions
  // register's (docs-decisions: the ledger of directions and the asks before 21 December, distilled into DECISIONS.md)
  // and the compaction (docs-compact: the register's closed history, the adventures' notes, the cold rounds' prose,
  // beta's leftover folders and data's working notes).
  static readonly tags = ['docs-archive-2026-12-28', 'docs-prune-2026-12-28', 'docs-decisions-2026-12-28',
    'docs-compact-2026-12-28'] as const;
  static readonly tag = DocArchive.tags.at(-1)!;
  static readonly manifest = 'doc/ARCHIVE.md';
  private static listed: Map<string, string[]> | undefined;
  static note(tag: string = this.tag): string { return `(archived: ${tag})`; }
  // Every path the manifest lists under each tag, a file or a folder (ending in "/"): from its lines "- `<path>`…",
  // each under a heading "## … `<tag>`", a path's groups "{a,b}" expanded as a shell expands them.
  static byTag(): Map<string, string[]> {
    if (this.listed) { return this.listed; }
    const file = join(import.meta.dir, '..', this.manifest);
    const text = existsSync(file) ? readFileSync(file, 'utf8') : '';
    const out = new Map<string, string[]>(this.tags.map(t => [t, []]));
    let tag: string | undefined;
    for (const line of text.split('\n')) {
      const heading = /^## .*`(docs-[\w-]+)`/.exec(line);
      if (heading) { tag = heading[1]; continue; }
      const one = /^- `([^`]+)`/.exec(line);
      if (tag && out.has(tag) && one) { out.get(tag)!.push(...this.expand(one[1]!)); }
    }
    return this.listed = out;
  }
  static expand(path: string): string[] {
    const group = /\{([^{}]*)\}/.exec(path);
    if (!group) { return [path]; }
    return group[1]!.split(',').flatMap(part =>
      this.expand(path.slice(0, group.index) + part + path.slice(group.index + group[0].length)));
  }
  static paths(): string[] { return [...this.byTag().values()].flat(); }
  // Whether a path (an anchor and a trailing "/" ignored) is archived, at the given tag or at any: listed, inside a
  // listed folder, or a folder holding something listed.
  static has(path: string, tag?: string): boolean {
    const p = path.replace(/#.*$/, '').replace(/\/$/, '');
    const listed = tag ? this.byTag().get(tag) ?? [] : this.paths();
    return p.length > 0 && listed.some(a => a === p || a === `${p}/`
      || a.endsWith('/') && p.startsWith(a) || a.startsWith(`${p}/`));
  }
  // The tag whose note the text carries at an offset, just after a path, if any.
  static noted(text: string, at: number): string | undefined {
    return this.tags.find(t => text.startsWith(` ${this.note(t)}`, at));
  }
}
