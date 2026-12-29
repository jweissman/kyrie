// What stands behind a sentence of a template (OR-13583): the conditions it is said under and what its own act, rule
// or topic writes, read from the source with no compiler.
//   held    a condition or a write besides asks or changes the world (a relation, a measure, a thing's state);
//   noted   nothing but the Book: a fact the company is taught, which is only words that say the same again;
//   bare    neither: said whenever somebody is there to say it.
// Who is present, awake or willing to talk, the hour, and whether it was said before are no ground: they say when a
// sentence can be heard, and nothing of whether it is so. A floor, therefore: a sentence whose condition is of
// something else altogether is read as held.
import { readFileSync } from 'node:fs';
import { KyrStrings } from './kyr-strings';

export type Ground = 'held' | 'noted' | 'bare';
export interface Stated { own: string; whole: string }
export class ClaimGround {
  // Relations that say when a sentence can be heard, and those by which the Book is written.
  private static readonly hearing = new Set(['able', 'awake', 'hour', 'dark', 'benighted', 'memberOf', 'companion', 'capable',
    'distinct', 'searched', 'addressed', 'expects', 'watch', 'day', 'indoors', 'hostile', 'refusesService', 'hasCalling',
    'hasAncestry', 'dc', 'check', 'clock', 'literate', 'travelsWith', 'joinedAs', 'count', 'min', 'max', 'peaceable',
    'toldBy', 'told', 'mention', 'fact', 'when', 'if', 'and', 'or', 'not', 'party', 'capableOf', 'busy', 'inFight']);
  private static readonly booked = new Set(['knows', 'teaches']);
  private static readonly statement = /^\s{0,3}(?:[A-Z][a-z]+)\s/;
  // The statements of a template, each with its lines from the first.
  static statements(file: string): { from: number; rows: string[] }[] {
    const out: { from: number; rows: string[] }[] = [];
    let depth = 0;
    readFileSync(file, 'utf8').split('\n').forEach((row, i) => {
      if (/^\s*(?:\/\/|#|>>|::)/.test(row) || !row.trim()) { return; }
      if (/^\s*---/.test(row)) { depth = 0; return; }
      if (depth <= 0 && this.statement.test(row)) { out.push({ from: i + 1, rows: [] }); depth = 0; }
      const last = out.at(-1);
      if (last) { while (last.rows.length < i + 1 - last.from) { last.rows.push(''); } last.rows.push(row); }
      const code = KyrStrings.code(row);
      depth += (code.match(/\{/g) ?? []).length - (code.match(/\}/g) ?? []).length;
    });
    return out;
  }
  // A row's code with its strings blanked and its holes kept, so that who is asked of can be told from who speaks.
  static code(row: string): string {
    const blank = row.replace(/"(?:[^"\\]|\\.)*"/g, '""'), cut = blank.search(/\/\/(?!\/)/);
    return cut < 0 ? blank : blank.slice(0, cut);
  }
  // The code a string of a statement is said under: its own row's, and the statement's less its other strings' rows.
  static stated(rows: readonly string[], at: number): Stated {
    const own = this.code(rows[at] ?? '');
    const whole = rows.map((r, i) => i === at ? '' : this.code(r))
      .filter((r, i) => i === 0 || !r.includes('"') || /^\s*(?:Requires|On|Assert|Set|Increase|Decrease|Retract)\b/.test(r));
    return { own, whole: whole.join('\n') };
  }
  // What somebody does as they come, warn or fall is itself; so is a thing's own state, but not who is said to have
  // left it so.
  private static readonly itself = /^\s*(?:Comes|Warns|Resents|Pleads|Left|Carries)\b/;
  private static readonly state = /^\s*(?:State|Change)\b/;
  static of({ own, whole }: Stated, deed = false): Ground {
    if (this.itself.test(own) || !deed && this.state.test(own)) { return 'held'; }
    const calls = [...`${whole}\n${own}`.matchAll(/([\w{}!]+)\(([^()]*)\)/g)]
      .map(m => ({ name: m[1]!.replace(/^(?:\{!?\w+\})?_?/, ''), args: m[2]! }));
    const speaker = /\b(?:with|by|Speaker|near)\s+([\w{}]+)/.exec(`${whole}\n${own}`)?.[1] ?? '';
    if (calls.some(c => this.worldly(c.name, c.args, speaker)) || /\b(?:quantity|state|stage)\b/.test(whole + own)) { return 'held'; }
    return calls.some(c => this.booked.has(c.name)) || /\bteaches\b|^\s*(?:Entity|Discovery|Objective)\b/m.test(`${whole}\n${own}`)
      ? 'noted' : 'bare';
  }
  private static worldly(name: string, args: string, speaker: string): boolean {
    if (this.hearing.has(name) || this.booked.has(name)) { return false; }
    // Where the company is, or whoever speaks: that it can be heard.
    if (name === 'at' || name === 'near') { const who = args.split(',')[0]!.trim();
      return !/^(?:actor|party|\?\w+)$/.test(who) && who !== speaker; }
    // A flag of the telling's own ("told", "said", "asked", "heard").
    return !/(?:^|_)(?:told|said|asked|heard|met|once|open|known)$/.test(name);
  }
}
