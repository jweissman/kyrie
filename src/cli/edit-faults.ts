import { Glob } from 'bun';
import { existsSync, readFileSync } from 'node:fs';
import { isAbsolute, join, relative } from 'node:path';
import { NodeBundleSource } from '../campaign/node-bundle-source';
import { AuthoredRows } from './authored-rows';
import { TemplateLint } from './template-lint';

// What an author's edit broke, said at its place in the file they edited, a script or a template, and never in the Kyr
// of a drawn world, which is on no disk (OR-13784). Only the files changed since the moment was kept are read: by what
// is in them, so that one put back as it was is not among them.
export class EditFaults {
  private static readonly authored = 'data/**/*.{kyr,kyrt,scene}';
  constructor(readonly saved: readonly string[], private readonly root = NodeBundleSource.root) {}
  // Every authored file of a tree, by a hash of its text.
  static files(root = NodeBundleSource.root): Record<string, string> {
    return Object.fromEntries([...new Glob(this.authored).scanSync(root)].sort()
      .map(f => [f, Bun.hash(readFileSync(join(root, f))).toString(36)]));
  }
  static since(kept: Record<string, string>, root = NodeBundleSource.root): EditFaults {
    return new EditFaults(Object.entries(this.files(root)).filter(([f, h]) => kept[f] !== h).map(([f]) => f), root);
  }
  // The files changed, the first few by name.
  get said(): string {
    const more = this.saved.length - 6;
    return [...this.saved.slice(0, 6), ...more > 0 ? [`${more} more`] : []].join(', ');
  }
  // Of the templates saved, what the grammar would refuse, before any world is drawn of them.
  templates(): string[] {
    return this.saved.filter(f => f.endsWith('.kyrt')).flatMap(f => TemplateLint.findings(f, this.text(f))
      .filter(x => x.level === 'error').map(x => {
        const line = Number(/:(\d+): /.exec(x.message)?.[1] ?? 0);
        return line ? `${x.message}\n${this.row(f, line)}` : x.message;
      }));
  }
  // A world's refusal: as it stands where it names an author's file; else at each place in the files saved that writes
  // the call it refuses, or the name; and where none does, so said.
  placed(message: string): string {
    const [, file, rest] = /^(\S+?)(:\d+(?::\d+)?: [\s\S]*)$/.exec(message) ?? [];
    const bare = file && isAbsolute(file) ? relative(this.root, file) : file;
    if (bare && existsSync(join(this.root, bare))) { return `${bare.startsWith('..') ? file : bare}${rest}`; }
    const call = /(\w+\([^()]*\))/.exec(message)?.[1];
    const name = /^(?:Invalid argument|Unknown \w+|Text names unknown entity) (\{\w+\}|\w+)/.exec(message)?.[1];
    const at = this.saved.flatMap(f => AuthoredRows.writing(this.text(f).split('\n'), call ?? name ?? '', name)
      .map(p => ({ ...p, file: f })));
    return at.length ? at.map(p => `${p.file}:${p.line}:${p.column}: ${message}\n${this.row(p.file, p.line, p.column)}`)
      .join('\n') : `${message}\n  (no line of what was changed since writes it: ${this.said || 'nothing was'})`;
  }
  private text(file: string): string { return readFileSync(join(this.root, file), 'utf8'); }
  private row(file: string, line: number, column?: number): string {
    const from = Math.max(0, (column ?? 1) - 60);
    const row = (this.text(file).split('\n')[line - 1] ?? '').slice(from, from + 110);
    const head = `  ${line} | `;
    return `${head}${row}${column ? `\n${' '.repeat(head.length + column - 1 - from)}^` : ''}`;
  }
}
