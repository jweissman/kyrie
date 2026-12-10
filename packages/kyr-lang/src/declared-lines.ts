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
        made.push({ ...DeclaredLines.read(line.trimStart()), at });
        lines.push(''); at += 1; continue;
      }
      lines.push(line); at += line.length + 1;
    }
    return { text: lines.join('\n'), declared: made };
  }
  // The text with each value's line its Kyr again (for inspection: what `kyrie scene lower` prints).
  static text(text: string): string {
    return text.includes(DeclaredLines.mark) ? text.split('\n').map(l => DeclaredLines.is(l.trimStart())
      ? `${l.slice(0, l.length - l.trimStart().length)}${DeclaredLines.read(l.trimStart()).kyr}` : l).join('\n') : text;
  }
}
