import type { Declared } from './module-source';
import type { Change } from './module';

// A declaration handed to the compiler as a value in a module's text: its line, a mark and the value as JSON, written
// by ModuleSource (a generator's, the scene lowering's head: OR-8360), never parsed as Kyr. A text that holds such
// lines is parted where it is read (ModuleParser), each value declared where its line was and the line left empty, so
// that every reader of a lowered script (its loading, its people's names, its composition, the canon's, the lints)
// reads it as the compiler does, and every line keeps its number.
// A fact a generator asserts (`Initially Assert <name>(<args>).`, ModuleSource.asserted) is its own line, its value in
// so many words: who wrote it, the relation and its arguments, apart by tabs (fact); never a JSON line, its Kyr written
// only when something asks for it (kyr: a fault, the inspection tool, the text a writer's words are read in), as the
// facts a country begins with are the most of its declarations (OR-8067: 1 683 on s0).
export class DeclaredLines {
  static readonly mark = '\u0000kyr-ir ';
  static readonly fact = '\u0000kyr-fact\t';
  static line(d: Declared): string { return `${DeclaredLines.mark}${JSON.stringify(d)}`; }
  // Several declarations on the lines of one (a template's `Relation a(group). Relation b(group).`), as one line: the
  // first carries the lines' Kyr, each after it is joined to it (on its line, with none of its own), so that a reader
  // of a writer's lines takes them as the one line they were, and every line after keeps its number.
  static several(ds: readonly Declared[]): string {
    return ds.length === 1 ? DeclaredLines.line(ds[0]!) : `${DeclaredLines.mark}${JSON.stringify({ several: ds })}`;
  }
  // Each declaration of a value's line (see several), the first standing for the line.
  static all(line: string): Declared[] {
    if (!line.startsWith(DeclaredLines.mark)) { return [DeclaredLines.read(line)]; }
    const d = JSON.parse(line.slice(DeclaredLines.mark.length)) as Declared | { several: Declared[] };
    return 'several' in d ? d.several : [d];
  }
  static is(line: string): boolean {
    return line.startsWith(DeclaredLines.mark) || line.startsWith(DeclaredLines.fact);
  }
  static read(line: string): Declared {
    if (!line.startsWith(DeclaredLines.fact)) {
      const d = JSON.parse(line.slice(DeclaredLines.mark.length)) as Declared | { several: Declared[] };
      return 'several' in d ? d.several[0]! : d;
    }
    const [generator, name, ...args] = line.slice(DeclaredLines.fact.length).split('\t');
    return { initial: { kind: 'assert', call: { kind: 'call', name: name!, args } },
      provenance: { generator: generator!, construct: 'Initially' } };
  }
  // Whether a text holds a value's line, of either kind.
  static holds(text: string): boolean { return text.includes(DeclaredLines.mark) || text.includes(DeclaredLines.fact); }
  // A fact asserted as its line (see fact).
  static asserted(generator: string, name: string, args: readonly string[]): string {
    return [`${DeclaredLines.fact}${generator}`, name, ...args].join('\t');
  }
  // What a declaration stands for, as Kyr: its own, or a fact's written now (see fact).
  static kyr(d: Declared): string {
    if (d.kyr !== undefined) { return d.kyr; }
    const initial = (d as { initial: Change }).initial, call = initial.call as { name: string; args: string[] };
    // An initial value (ModuleSource.set), or a fact.
    const value = (initial as { value?: { kind: string; value: number } }).value;
    return initial.kind === 'set' && value?.kind === 'number'
      ? `  Initially Set ${call.name}(${call.args.join(', ')}) to ${value.value}.`
      : `  Initially Assert ${call.name}(${call.args.join(', ')}).`;
  }
  // A line's Kyr, and how wide it is, by the line alone: of a value's JSON only its Kyr is read, not the value beside
  // it (a country of eight megabytes of them had been read whole for its Kyr four times as it was written). JSON puts
  // a backslash before a quote in a string, so the key is found nowhere but where it is one.
  static twin(line: string): string {
    return DeclaredLines.said(line)?.kyr ?? DeclaredLines.kyr(DeclaredLines.read(line));
  }
  static wide(line: string): number {
    const said = DeclaredLines.shared(line) ? undefined : DeclaredLines.said(line);
    if (!said) { return DeclaredLines.width(DeclaredLines.read(line)); }
    const pad = line.indexOf('"pad":', said.end);
    return said.kyr.replace(/\n/g, '').length + (pad < 0 ? 0 : parseInt(line.slice(pad + 6), 10));
  }
  private static shared(line: string): boolean { return line.startsWith('{"several":', DeclaredLines.mark.length); }
  private static readonly key = '"kyr":';
  private static readonly string = /"(?:[^"\\]|\\.)*"/y;
  private static said(line: string): { kyr: string; end: number } | undefined {
    const at = line.startsWith(DeclaredLines.mark) ? line.indexOf(DeclaredLines.key) : -1, { string } = DeclaredLines;
    string.lastIndex = at + DeclaredLines.key.length;
    const m = at < 0 ? null : string.exec(line);
    return m ? { kyr: JSON.parse(m[0]) as string, end: string.lastIndex } : undefined;
  }
  // A value's line as the JSON a file keeps of it, at the character its line would have begun at (ModuleSource.filed):
  // the JSON it is, and where it is written after it. One that stands for several is each of them.
  static placed(line: string, at: number): string {
    return line.startsWith(DeclaredLines.mark) && !DeclaredLines.shared(line)
      ? `${line.slice(DeclaredLines.mark.length, -1)},"at":${at}}`
      : DeclaredLines.all(line).map(d => JSON.stringify({ ...d, at })).join(',');
  }
  // How many lines its Kyr takes, and how wide it is on them all, without writing a fact's.
  static lines(d: Declared): number { return d.joined ? 0 : d.kyr === undefined ? 1 : d.kyr.split('\n').length; }
  static width(d: Declared): number {
    if (d.kyr !== undefined) { return d.kyr.replace(/\n/g, '').length + (d.pad ?? 0); }
    if ((d as { initial: Change }).initial.kind === 'set') { return DeclaredLines.kyr(d).length; }
    const { name, args } = (d as { initial: Change }).initial.call as { name: string; args: string[] };
    return '  Initially Assert '.length + name.length + 2 + args.reduce((n, a) => n + a.length, 0)
      + Math.max(0, args.length - 1) * 2 + 1;
  }
  // The text parted where it holds values and nothing was declared beside it; else as it is.
  static within(text: string, declared: readonly Declared[]): { text: string; declared: readonly Declared[] } {
    if (declared.length || !DeclaredLines.holds(text)) { return { text, declared }; }
    const lines: string[] = [], made: Declared[] = [];
    let at = 0;
    for (const line of text.split('\n')) {
      if (DeclaredLines.is(line.trimStart())) {
        // Its line kept as wide as its indent, the value where its Kyr would begin (its column, as a parsed line's).
        const indent = line.slice(0, line.length - line.trimStart().length);
        made.push(...DeclaredLines.all(line.trimStart()).map(d => ({ ...d, at: at + indent.length })));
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
    if (!DeclaredLines.holds(text)) { return text; }
    const lines = text.split('\n'), out: string[] = [];
    for (let i = 0; i < lines.length; i++) {
      const l = lines[i]!;
      if (!DeclaredLines.is(l.trimStart())) { out.push(l); continue; }
      const indent = l.slice(0, l.length - l.trimStart().length);
      const kyr = DeclaredLines.kyr(DeclaredLines.read(l.trimStart())).split('\n');
      out.push(...kyr.map((k, j) => j ? (k ? `${indent}${k}` : k) : `${indent}${k}`));
      i += kyr.length - 1;
    }
    return out.join('\n');
  }
}
