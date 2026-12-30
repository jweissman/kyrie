import { Glob } from 'bun';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import type { Authored } from 'kyr-lang';
import { NodeBundleSource } from '../campaign/node-bundle-source';
import { KyrTemplates, type TemplateLines } from '../world/kyr-template';

type Places = readonly (Authored | undefined)[];
// Where each line of a Kyr template (data/**/*.kyrt) is written, kept with what is declared from it while an author's
// tool asks (during): so that a declaration of a drawn country names the line its author edits, which its own file, on
// no disk, does not. A tool's alone: play never loads this, and what it declares then says nothing of it.
export class TemplatePlaces implements TemplateLines {
  private readonly known = new WeakMap<readonly string[], Places>();
  private sections?: Map<string, Places>;
  constructor(private readonly root = NodeBundleSource.root) {}
  // What is drawn while this runs is drawn with its lines kept; what is drawn after it, as in any play.
  static async during<T>(draw: () => Promise<T>, root?: string): Promise<T> {
    KyrTemplates.places = new TemplatePlaces(root);
    try { return await draw(); } finally { delete KyrTemplates.places; }
  }
  at(lines: readonly string[], line: number): Authored | undefined { return this.of(lines)?.[line]; }
  joined(lines: readonly string[], parts: readonly (readonly string[])[]): void {
    this.known.set(lines, parts.flatMap(p => this.of(p) ?? p.map(() => undefined)));
  }
  // A template's section, by its lines, every one: where two are written alike, neither is said.
  private of(lines: readonly string[]): Places | undefined {
    return this.known.get(lines) ?? (this.sections ??= this.read()).get(lines.join('\n'));
  }
  private read(): Map<string, Places> {
    const read = new Map<string, Places>();
    for (const file of [...new Glob('data/**/*.kyrt').scanSync(this.root)].sort()) {
      for (const [section, places] of this.written(file)) {
        read.set(section, read.has(section) ? places.map(() => undefined) : places);
      }
    }
    return read;
  }
  // Every line of a template's sections, in its file: a section holds the file's lines in their order, all but those no
  // section holds (comments, headings, what it says of itself), so each is the next like it.
  private written(file: string): [string, Places][] {
    const text = readFileSync(join(this.root, file), 'utf8'), rows = KyrTemplates.whole(text).split('\n');
    let next = 0;
    return KyrTemplates.parse(text).sections.map(s => [s.lines.join('\n'), s.lines.map(l => {
      next = rows.indexOf(l, next) + 1;
      return { file, line: next };
    })]);
  }
}
