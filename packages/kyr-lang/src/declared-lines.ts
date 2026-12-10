import type { Declared } from './module-source';

// A declaration handed to the compiler as a value in a module's text: its line, a mark and the value as JSON, written
// by ModuleSource (a generator's, the scene lowering's head: OR-8360), never parsed as Kyr. A text that holds such
// lines is parted where it is read (ModuleParser), each value declared where its line was and the line left empty, so
// that every reader of a lowered script (its loading, its people's names, its composition, the canon's, the lints)
// reads it as the compiler does, and every line keeps its number.
export class DeclaredLines {
  static readonly mark = '\u0000kyr-ir ';
  static line(d: Declared): string { return `${DeclaredLines.mark}${JSON.stringify(d)}`; }
  static is(line: string): boolean { return line.startsWith(DeclaredLines.mark); }
  static read(line: string): Declared { return JSON.parse(line.slice(DeclaredLines.mark.length)) as Declared; }
  // The text parted where it holds values and nothing was declared beside it; else as it is.
  static within(text: string, declared: readonly Declared[]): { text: string; declared: readonly Declared[] } {
    if (declared.length || !text.includes(DeclaredLines.mark)) { return { text, declared }; }
    const lines: string[] = [], made: Declared[] = [];
    let at = 0;
    for (const line of text.split('\n')) {
      if (DeclaredLines.is(line.trimStart())) {
        // Its line kept as wide as its indent, the value where its Kyr would begin (its column, as a parsed line's).
        const indent = line.slice(0, line.length - line.trimStart().length);
        made.push({ ...DeclaredLines.read(line.trimStart()), at: at + indent.length });
        lines.push(indent); at += indent.length + 1; continue;
      }
      lines.push(line); at += line.length + 1;
    }
    return { text: lines.join('\n'), declared: made };
  }
  // A value's line, as long as its Kyr: one that stands for several (a Topic) is followed by as many empty lines as
  // its Kyr has more, so that every line after it keeps its number.
  static padded(line: string, kyr: string): string {
    return DeclaredLines.is(line) ? `${line}${'\n'.repeat(kyr.split('\n').length - 1)}` : line;
  }
  // The text with each value's line its Kyr again (for inspection: what `kyrie scene lower` prints), the empty lines
  // that pad it taken by its Kyr's own.
  static text(text: string): string {
    if (!text.includes(DeclaredLines.mark)) { return text; }
    const lines = text.split('\n'), out: string[] = [];
    for (let i = 0; i < lines.length; i++) {
      const l = lines[i]!;
      if (!DeclaredLines.is(l.trimStart())) { out.push(l); continue; }
      const indent = l.slice(0, l.length - l.trimStart().length), kyr = DeclaredLines.read(l.trimStart()).kyr.split('\n');
      out.push(...kyr.map((k, j) => j ? (k ? `${indent}${k}` : k) : `${indent}${k}`));
      i += kyr.length - 1;
    }
    return out.join('\n');
  }
}
