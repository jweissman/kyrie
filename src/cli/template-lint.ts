import { DeclarationParses } from 'kyr-lang';
import { HoledDeclaration, type Line } from './holed-declaration';
import type { Finding } from './kyr-lint';

// A template's Kyr linted by its file (OR-8707), its holes' types not said: what a hole may stand for is found out. One
// in a string is words, one that is part of a name a name; any other is whichever of the few things a writer puts in
// (a name, a number, a condition, a clause, nothing) the grammar takes there. The search goes by how far the grammar
// reads, so it tries a handful for each hole. Where a line reads with none of them, the line is what is wrong, and it
// is said where it stands. What it does not see is what only a world has: a name nobody declares (`--world <seed>`).
interface Section { name: string; at: number; lines: Line[] }
export class TemplateLint {
  private static readonly alone = /^\s*(?:\{!?[a-z]+\}\s*)+$/;
  // A module written whole is read by what it holds.
  private static readonly module = /^(?:Module .*\{|\})\s*$/;

  static findings(path: string, text: string): Finding[] {
    const found: Finding[] = [], sections = this.sections(text);
    // A string is on one line: one left open would have the rest of its section read as its words.
    const open = sections.flatMap(s => s.lines).filter(l => this.open(l.text));
    if (open.length) { return open.map(l => this.said(path, l.at, 'a string of this line is never closed')); }
    for (let i = 0; i < sections.length; i++) {
      // A declaration begun in one section and ended in a later one (a person, with what some of them say between).
      let s = sections[i]!, to = i, chunks = this.chunks(s);
      while (!chunks && to + 1 < sections.length) {
        const next = sections[++to]!;
        s = { ...s, lines: s.lines.concat(next.lines) };
        chunks = this.chunks(s);
      }
      if (chunks) { i = to; } else {
        found.push(this.said(path, sections[i]!.at, 'a brace or a string of this section is never closed'));
      }
      for (const lines of chunks ?? []) {
        const wrong = new HoledDeclaration(lines).wrong();
        if (wrong) { found.push({ ...this.said(path, wrong.at, wrong.text), ...wrong.unread ? { level: 'warning' } : {} }); }
      }
    }
    return found;
  }
  private static open(line: string): boolean {
    return [...line.matchAll(/\\.|"|\/\/.*$/g)].filter(m => m[0] === '"').length % 2 === 1;
  }
  private static said(path: string, line: number, message: string): Finding {
    return { level: 'error', check: 'template', where: path, message: `${path}:${line}: ${message}` };
  }
  // The sections, each with its lines of Kyr where they stand; those of one group written together as one.
  private static sections(text: string): Section[] {
    const all: Section[] = [], groups = new Map<string, Section>();
    let section: Section | undefined;
    for (const [i, line] of text.split('\n').entries()) {
      const start = /^---\s+(\w+)(?:\s+(?!if\b|unless\b)([A-Za-z_]\w*))?/.exec(line);
      if (start) {
        const [, group, option] = start, one = !option || option === group;
        section = (one ? groups.get(group!) : undefined) ?? { name: line.slice(3).trim(), at: i + 1, lines: [] };
        if (!all.includes(section)) { all.push(section); }
        if (one) { groups.set(group!, section); }
      } else if (section && line.trim() && !line.startsWith('>>') && !line.trim().startsWith('//')) {
        // A line that is a hole alone is whole declarations, or none.
        section.lines.push({ at: i + 1, text: this.alone.test(line) || this.module.test(line) ? '' : line });
      }
    }
    return all;
  }
  // A section's declarations, each its own lines; none where it does not hold them whole.
  private static chunks(s: Section): Line[][] | undefined {
    const text = s.lines.map(l => l.text).join('\n');
    const stood = HoledDeclaration.put(text, HoledDeclaration.holes(text), h => 'z'.repeat(h.to - h.from));
    const split = DeclarationParses.split(`${HoledDeclaration.head}${stood}\n}`, true);
    return split?.chunks.map(c => {
      const from = c.at - HoledDeclaration.head.length, first = text.slice(0, from).split('\n').length - 1;
      return text.slice(from, from + c.text.length).split('\n').map((l, i) => ({ at: s.lines[first + i]!.at, text: l }));
    });
  }
}
