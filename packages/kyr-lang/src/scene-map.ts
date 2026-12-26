// Where a lowered script's Kyr came from (OR-5635): each module a .scene lowers to is kept with the script's line for
// each of its lines (SceneLowering), so that whatever is said of the Kyr (a parse that fails, a declaration a lint
// finds) is said at the line and column the author wrote, `folk.scene:42:7`, and never at the lowered text's line.
// A fenced line is the script's own, its column the script's less the module's indent; a written one (a choice
// lowered to an Action) is said at its script line, at the column where the words the Kyr stops on are found there.
import type { Module } from './module';
import { DeclaredLines } from './declared-lines';
import type { VocabularyContext } from './vocabulary';
import { SymbolReferences } from './symbol-references';

export interface SceneLine { line: number; fence: boolean }
export interface ScenePlace { file: string; line: number; column: number; text: string }
// twin: the lowering with each value's line its Kyr again (DeclaredLines.text), where it holds values: what a fault is
// placed by, read again with every call's span, as a value has none (OR-8391); placing, that reading.
interface Kept { file: string; map: SceneLine[]; rows: string[]; module?: Module; context?: VocabularyContext;
  twin?: string; placing?: Module }
export class SceneMap {
  private static readonly kept = new Map<string, Kept>();
  static keep(kyr: string, file: string, map: SceneLine[], script: string): void {
    // A long process lowering many scripts (a spec run) keeps the last few hundred.
    if (this.kept.size > 400) { this.kept.delete(this.kept.keys().next().value!); }
    const twin = DeclaredLines.text(kyr);
    const kept: Kept = { file, map, rows: script.split('\n'), ...twin !== kyr ? { twin } : {} };
    this.newest(kyr, kept);
    // And under its twin, whose lines a fault is placed at (see at).
    if (twin !== kyr) { this.newest(twin, kept); }
  }
  // Kept again as the newest, so the next to go is the one longest unkept: a Map set again keeps its first place, and
  // a lowering kept again had been the next evicted, its parted twin left placed by the reader before (OR-8409's spec
  // in a long run: long-arena's acts said written in its absolute name).
  private static newest(key: string, kept: Kept): void { this.kept.delete(key); this.kept.set(key, kept); }
  // The same lowering as the parser reads it, its values parted out (DeclaredLines: each value's line left empty, so
  // every other line where it was): placed as the lowering is (OR-8390).
  // Set again as each is read: lowerings all of whose lines are values part to the same blank lines (a folder's
  // scripts of one length), and the first one's had been what the next was placed by (OR-8407: an act of
  // long-raven-song.scene said written in long-pool.scene). And where the lowering read has been let go, the parted
  // text is no other script's to place it by (OR-11010: its acts kept at the lines of whichever was read last).
  static alias(kyr: string, parted: string): void {
    if (!this.kept.size || kyr === parted) { return; }
    const kept = this.kept.get(kyr);
    if (!kept) { this.kept.delete(parted); } else if (this.kept.get(parted) !== kept) { this.newest(parted, kept); }
  }
  // How a kept Kyr is read again for its records (DeclarationSites: where its names were declared and its calls
  // written, the symbol table's ground) when a fault must be placed: the parser's syntax alone, set by ModuleParser as
  // it loads (it imports this, so is not imported here). Read only on that path, so a start pays nothing for it.
  static reread?: (kyr: string, context?: VocabularyContext) => Module;
  // A kept Kyr's parse as it was made, with its records (ModuleMade): kept to place a fault by, never read again.
  static made(kyr: string, module: Module, context: VocabularyContext): void {
    const kept = this.kept.size ? this.kept.get(kyr) : undefined;
    if (kept) { kept.module = module; kept.context = context; this.last = context; }
  }
  // The vocabulary a kept Kyr was read within (its kinds' catalog), for reading it again.
  // A Kyr the process read some other way (a start's own cache) is read again within the last vocabulary a script
  // was read within.
  static within(kyr: string, context: VocabularyContext): void {
    if (!this.kept.size) { return; }
    const kept = this.kept.get(kyr);
    if (kept) { kept.context = context; this.last = context; }
  }
  private static last?: VocabularyContext;
  static of(kyr: string): Kept | undefined { return this.kept.get(kyr); }
  // The script's place of the Kyr's line and column (1-based), where the Kyr is a lowered script.
  // named: the words to find where the Kyr's line holds none of its own (a value's line: OR-8408), its call first.
  static at(kyr: string, line: number, column = 1, named?: string): ScenePlace | undefined {
    const kept = this.kept.get(kyr), from = kept?.map[line - 1];
    if (!kept || !from?.line) { return kept ? { file: kept.file, line: 1, column: 1, text: kept.rows[0] ?? '' } : undefined; }
    if (from.fence) {
      return { file: kept.file, line: from.line, column: Math.max(1, column - 2), text: kept.rows[from.line - 1] ?? '' };
    }
    const said = kyr.split('\n')[line - 1] ?? '';
    const word = named ? this.called(kept.rows, from.line, named) : /^[\w'’-]+\(?/.exec(said.slice(column - 1))?.[0];
    // The words the Kyr stops on, on the declaration's own line or the lines of its page after it (an act below).
    for (let at = from.line; word && word.length > 1 && at <= kept.rows.length; at++) {
      const row = kept.rows[at - 1]!, found = row.indexOf(word);
      if (at > from.line && /^---/.test(row)) { break; }
      if (found >= 0) { return { file: kept.file, line: at, column: found + 1, text: row }; }
    }
    const row = kept.rows[from.line - 1] ?? '';
    return { file: kept.file, line: from.line, column: row.search(/\S/) + 1, text: row };
  }
  // A name as the script's rows say it from a line on: called (`name(`) where they call it, else bare.
  private static called(rows: readonly string[], from: number, name: string): string {
    return rows.slice(from - 1).some(r => r.includes(`${name}(`)) ? `${name}(` : name;
  }
  // A message of the Kyr's (`Line 3, col 7: …`, an Ohm excerpt after it) said at the script's place instead.
  static said(kyr: string, message: string): string {
    if (!this.kept.has(kyr)) { return message; }
    const m = /Line (\d+), col (\d+):?/.exec(message);
    const place = m ? this.at(kyr, Number(m[1]), Number(m[2])) : undefined;
    if (!m || !place) { return message; }
    // The Kyr's own excerpt (its numbered lines and caret) gives way to the script's line.
    const rest = message.slice(m.index + m[0].length).split('\n').filter(l => !/^\s*>?\s*\d+ \||^\s*\^\s*$/.test(l))
      .join('\n').trim();
    return `${message.slice(0, m.index)}${place.file}:${place.line}:${place.column}: ${rest}\n  ${place.line} | `
      + `${place.text}\n  ${' '.repeat(String(place.line).length)} | ${' '.repeat(place.column - 1)}^`;
  }
  // A fault the compiler finds in a module joined of several files (an unknown name: `knowz(party, ledger)`), which
  // has no line of its own: said at the script line that wrote it, where a script lowered into that module did (its
  // acts and rules declared among the module's, by their local names, as its parse declared them) and called it at one
  // place, as its parse placed that call (OR-700's references, exact spans; no reading of the Kyr's text).
  // Whose lowering a module is, by what it declares: its acts, its rules, and its things (a change's condition is a
  // thing's: OR-8404).
  static owned(module: Module): string[] {
    return [...module.actions.map(a => a.id), ...(module.rules ?? []).map(r => r.id),
      ...module.entities.filter(e => e.type === 'thing').map(e => e.id)];
  }
  // seen: what is seen there, for a name wrong in a guard of a page that declares nothing else.
  static placed(message: string, ids: readonly string[], seen: readonly string[] = []): string {
    if (/^\S+:\d+:\d+: |Line \d+, col \d+/.test(message)) { return message; }
    // A name wrong within a call is sought as an argument of it (OR-11863: `[when at(ann, site)]`).
    const within = /^Invalid argument (\w+) in \w+\(/.exec(message)?.[1];
    const name = within ?? /: (\w+)\(/.exec(message)?.[1];
    if (!name) { return message; }
    const local = new Set([...ids, ...within ? seen : []].map(id => id.split('__').at(-1)!));
    const declares = within ? /^(act|rule|entity|observation)$/ : /^(act|rule|entity)$/;
    const found = new Map<string, { kyr: string; line: number; column: number }>();
    const read = new Set<Kept>();
    for (const [kyr, k] of this.kept) {
      // A lowering kept under its parted text as well (alias) is read once.
      if (read.has(k)) { continue; }
      read.add(k);
      const text = k.twin ?? kyr, module = this.placing(k, kyr), sites = module?.sites;
      if (!sites || !sites.declared.some(d => declares.test(d.namespace) && local.has(d.name))) {
        continue;
      }
      SymbolReferences.of(module!).forEach((r, i) => {
        const at = sites.references?.[i];
        if (r.name === name && (within ? r.argIndex !== undefined : r.sought === 'function') && at?.line) {
          found.set(`${text}\u0000${at.line}:${at.column}`, { kyr: text, line: at.line, column: at.column! });
        }
      });
    }
    const one = found.size === 1 ? [...found.values()][0]! : undefined;
    const place = one && this.at(one.kyr, one.line, one.column);
    return place ? `${place.file}:${place.line}:${place.column}: ${message}\n  ${place.line} | ${place.text}` : message;
  }
  // The lowering's parse to place a fault by: as it was made, or, where it holds values, its twin read again.
  private static placing(k: Kept, kyr: string): Module | undefined {
    if (k.twin) {
      if (!k.placing) {
        try { k.placing = this.reread?.(k.twin, k.context ?? this.last); } catch { /* not this one */ }
      }
      return k.placing;
    }
    if (!k.module) { try { k.module = this.reread?.(kyr, k.context ?? this.last); } catch { /* not this one */ } }
    return k.module;
  }
  // What the lowering says of a script (`folk.scene:12: [when …] is not a Kyr condition`, or its grammar's `Line 4,
  // col 9`) said at its column too, where the words it names are found on that line, with the line beneath.
  static column(message: string, texts: readonly { file: string; text: string }[]): string {
    const m = /^(.+?):(?:(\d+): |\s*not a scene script: Line (\d+), col (\d+):?)/.exec(message);
    const text = m && texts.find(t => t.file === m[1])?.text;
    if (!m || typeof text !== 'string') { return message; }
    const line = Number(m[2] ?? m[3]), row = text.split('\n')[line - 1] ?? '', rest = message.slice(m[0].length).trim();
    const words = [/^\[([^\]]*)\]/, /^-> ([\w.-]+)/, /^(\(\))/, /^with ([\w-]+)/, /^([^:]+):/, /^(\S+)/]
      .map(re => re.exec(rest)?.[1]).find(w => w && row.includes(w));
    // A condition's own fault (`Line 1, col 12` of the condition) is said where in the line it falls.
    const inner = /^\[(?:when )?([^\]]*)\][^\n]*?Line 1, col (\d+)/.exec(rest);
    const column = m[4] ? Number(m[4]) : inner && row.includes(inner[1]!) ? row.indexOf(inner[1]!) + Number(inner[2])
      : words ? row.indexOf(words) + 1 : row.search(/\S/) + 1;
    const said = rest.split('\n').filter(l => !/^\s*>?\s*\d+ \||^\s*\^\s*$/.test(l)).join('\n').trim();
    return `${m[1]}:${line}:${column}: ${said}\n  ${line} | ${row}\n  ${' '.repeat(String(line).length)} | `
      + `${' '.repeat(Math.max(0, column - 1))}^`;
  }
  // What a parse of the Kyr throws, said at the script's place.
  static located<T>(kyr: string, run: () => T): T {
    try { return run(); } catch (error) {
      if (!this.kept.has(kyr) || !(error instanceof Error)) { throw error; }
      throw new Error(this.said(kyr, error.message), { cause: error });
    }
  }
}
