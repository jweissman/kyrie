// Where a lowered script's Kyr came from (OR-5635): each module a .scene lowers to is kept with the script's line for
// each of its lines (SceneLowering), so that whatever is said of the Kyr (a parse that fails, a declaration a lint
// finds) is said at the line and column the author wrote, `folk.scene:42:7`, and never at the lowered text's line.
// A fenced line is the script's own, its column the script's less the module's indent; a written one (a choice
// lowered to an Action) is said at its script line, at the column where the words the Kyr stops on are found there.
export interface SceneLine { line: number; fence: boolean }
export interface ScenePlace { file: string; line: number; column: number; text: string }
interface Kept { file: string; map: SceneLine[]; rows: string[]; ids: Set<string> }
export class SceneMap {
  private static readonly kept = new Map<string, Kept>();
  static keep(kyr: string, file: string, map: SceneLine[], script: string): void {
    // A long process lowering many scripts (a spec run) keeps the last few hundred.
    if (this.kept.size > 400) { this.kept.delete(this.kept.keys().next().value!); }
    const ids = new Set([...kyr.matchAll(/^ {2}(?:Action|Topic|Rule|Observe|Ending|Chapter) (\w+)/gm)].map(m => m[1]!));
    this.kept.set(kyr, { file, map, rows: script.split('\n'), ids });
  }
  static of(kyr: string): Kept | undefined { return this.kept.get(kyr); }
  // The script's place of the Kyr's line and column (1-based), where the Kyr is a lowered script.
  static at(kyr: string, line: number, column = 1): ScenePlace | undefined {
    const kept = this.kept.get(kyr), from = kept?.map[line - 1];
    if (!kept || !from?.line) { return kept ? { file: kept.file, line: 1, column: 1, text: kept.rows[0] ?? '' } : undefined; }
    if (from.fence) {
      return { file: kept.file, line: from.line, column: Math.max(1, column - 2), text: kept.rows[from.line - 1] ?? '' };
    }
    const said = kyr.split('\n')[line - 1] ?? '', word = /^[\w'’-]+\(?/.exec(said.slice(column - 1))?.[0];
    // The words the Kyr stops on, on the declaration's own line or the lines of its page after it (an act below).
    for (let at = from.line; word && word.length > 1 && at <= kept.rows.length; at++) {
      const row = kept.rows[at - 1]!, found = row.indexOf(word);
      if (at > from.line && /^---/.test(row)) { break; }
      if (found >= 0) { return { file: kept.file, line: at, column: found + 1, text: row }; }
    }
    const row = kept.rows[from.line - 1] ?? '';
    return { file: kept.file, line: from.line, column: row.search(/\S/) + 1, text: row };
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
  // acts' ids among the module's, by their local names) and wrote it once.
  static placed(message: string, ids: readonly string[]): string {
    if (/^\S+:\d+:\d+: |Line \d+, col \d+/.test(message)) { return message; }
    const fragment = /: (\w+\()/.exec(message)?.[1];
    if (!fragment) { return message; }
    const local = new Set(ids.map(id => id.split('__').at(-1)!));
    const found = [...this.kept].filter(([, k]) => [...k.ids].some(id => local.has(id))).flatMap(([kyr]) =>
      kyr.split('\n').flatMap((row, i) => row.includes(fragment) ? [{ kyr, line: i + 1, column: row.indexOf(fragment) + 1 }] : []));
    const one = found.length === 1 ? found[0]! : undefined, place = one && this.at(one.kyr, one.line, one.column);
    return place ? `${place.file}:${place.line}:${place.column}: ${message}\n  ${place.line} | ${place.text}` : message;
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
