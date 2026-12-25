#!/usr/bin/env bun
// Takes the coordinates out of Kyr (DR-315, OR-9202): `Place hall "the hall" is room within keep at 2, 1.` is
// `Place hall "the hall" is room within keep.`, wherever a Place is written: a module, a script, a template (its
// holes `{x}, {y}` too) and the Kyr a spec or a tool holds in its strings (`${x}, ${y}`). Where a place stands is
// worked out from the ways (src/topology/plan-places.ts); the language refuses a coordinate. Read word by word, since a
// line may hold several. Run again after a rebase, or over an adventure's branch written before.
//   bun scripts/coordinates-out.ts            what would go, by file, and what is left that it cannot read
//   bun scripts/coordinates-out.ts --write    the files written; exit 1 while anything is left
//   … <path> …                                those files and folders alone
import { existsSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { join, relative } from 'node:path';

export class CoordinatesOut {
  static readonly root = join(import.meta.dir, '..');
  static readonly where = ['data', 'test', 'scripts', 'src', 'web', 'packages'];
  private static readonly kinds = /\.(kyr|kyrt|scene|ts|tsx|md)$/;
  // The words of a Place up to where a coordinate may stand, one after another.
  private static readonly space = /\s+/y;
  private static readonly number = /-?\d+/y;
  private static readonly hole = /\{!?\w+\}/y;
  // A text with every coordinate of a Place gone, and how many went.
  static of(text: string): { text: string; gone: number } {
    const out: string[] = [];
    let from = 0, gone = 0;
    for (const { index } of text.matchAll(/\bPlace(?=\s)/g)) {
      const at = index < from ? undefined : this.coordinate(text, index + 'Place'.length);
      if (!at) { continue; }
      out.push(text.slice(from, at[0])); from = at[1]; gone++;
    }
    return { text: out.join('') + text.slice(from), gone };
  }
  // A piece of a Place a spec finds and writes again ('is room at 0, 0 outdoors', 'at 1, 0 indoors').
  private static readonly piece = new RegExp('(\\b(?:region|settlement|site|level|building|room|wilderness)'
    + '(?: within (?:\\w+|\\$\\{[^}]*\\})|\\$\\{\\w+\\})?) at -?\\d+, -?\\d+(?! and )'
    + '|\\bat -?\\d+, -?\\d+ (?=(?:out|in)doors|underground|elsewhere)', 'g');
  static pieces(text: string): { text: string; gone: number } {
    let gone = 0;
    return { text: text.replace(this.piece, (_all, kept: string | undefined) => { gone++; return kept ?? ''; }), gone };
  }
  // Places that still say one, in words this cannot read (pieces of a string joined with a plus).
  static left(text: string): string[] {
    const cell = '(?:-?\\d+|\\{\\w+\\}|\\$\\{[^}]*\\})';
    const said = new RegExp(`\\bPlace\\s+\\S+\\s+["\\\\{$][^\\n]*?\\bis\\s[^\\n.]*?\\bat\\s+${cell}\\s*,\\s*${cell}[^\\n]*`, 'g');
    return [...text.matchAll(said)].map(m => m[0]);
  }
  // From the space before `at` to after its second number, in the Place whose words begin here.
  private static coordinate(text: string, start: number): [number, number] | undefined {
    let at: number | undefined = start;
    for (const word of ['name', 'told', 'is', 'name'] as const) {
      at = at === undefined ? at : this.word(text, this.past(text, at), word);
    }
    if (at === undefined) { return undefined; }
    const within = this.word(text, this.past(text, at), 'within');
    // (What it is within may itself be a value put into the string.)
    at = within === undefined ? this.held(text, this.past(text, at)) ?? at
      : this.word(text, this.past(text, within), 'name') ?? at;
    const said = this.word(text, this.past(text, at), 'at');
    const x = said === undefined ? said : this.word(text, this.past(text, said), 'number');
    const comma = x === undefined ? x : this.word(text, this.past(text, x), ',');
    // (One hole or one value may hold the whole of it: nothing else of a Place is said to be `at` something.)
    if (comma === undefined && x !== undefined && /[{$]/.test(text[this.past(text, said!)]!)) { return [at, x]; }
    const y = comma === undefined ? comma : this.word(text, this.past(text, comma), 'number');
    return y === undefined ? undefined : [at, y];
  }
  private static past(text: string, at: number): number { return this.match(this.space, text, at) ?? at; }
  private static match(what: RegExp, text: string, at: number): number | undefined {
    what.lastIndex = at;
    return what.test(text) ? what.lastIndex : undefined;
  }
  // Where one word ends: a name (letters, placeholders and a string's values run together), a quoted text or a value
  // for one, a number or a value for one, or the word itself.
  private static word(text: string, at: number, what: 'name' | 'told' | 'number' | 'is' | 'within' | 'at' | ','):
    number | undefined {
    if (what === 'told') { return this.quoted(text, at) ?? this.held(text, at); }
    if (what === 'number') { return this.match(this.number, text, at) ?? this.held(text, at); }
    if (what !== 'name') { return text.startsWith(what, at) && !/\w/.test(what === ',' ? '' : text[at + what.length] ?? '')
      ? at + what.length : undefined; }
    let end = at;
    for (let next: number | undefined = at; next !== undefined;) {
      next = this.match(/\w+/y, text, end) ?? this.held(text, end);
      end = next ?? end;
    }
    return end === at ? undefined : end;
  }
  // A quoted text, its quotes escaped where the Kyr is itself in a string.
  private static quoted(text: string, at: number): number | undefined {
    return this.match(/"(?:[^"\\\n]|\\.)*"/y, text, at) ?? this.match(/\\"(?:[^"\\\n]|\\[^"])*\\"/y, text, at);
  }
  // A template's placeholder, or a value put into a string, its own braces balanced.
  private static held(text: string, at: number): number | undefined {
    if (!text.startsWith('${', at)) { return this.match(this.hole, text, at); }
    for (let i = at + 2, deep = 1; i < text.length; i++) {
      if (text[i] === '{') { deep++; }
      if (text[i] === '}' && !--deep) { return i + 1; }
    }
    return undefined;
  }
  static files(paths: readonly string[]): string[] {
    return paths.flatMap(p => {
      const path = p.startsWith('/') ? p : join(this.root, p);
      if (!existsSync(path)) { return []; }
      if (!statSync(path).isDirectory()) { return [path]; }
      return (readdirSync(path, { recursive: true }) as string[]).filter(f => this.kinds.test(f)
        && !/(^|\/)(node_modules|out)\//.test(f)).map(f => join(path, f)).filter(f => f !== import.meta.path);
    });
  }
  private static read(file: string, was: string): { text: string; gone: number } {
    const whole = this.of(was), pieces = /\.tsx?$/.test(file) ? this.pieces(whole.text) : { text: whole.text, gone: 0 };
    return { text: pieces.text, gone: whole.gone + pieces.gone };
  }
  static main(args: readonly string[]): number {
    const write = args.includes('--write'), paths = args.filter(a => !a.startsWith('--'));
    let gone = 0, files = 0, left = 0;
    for (const file of this.files(paths.length ? paths : this.where)) {
      const was = readFileSync(file, 'utf8'), now = this.read(file, was), odd = this.left(now.text), name = relative(this.root, file);
      if (now.gone) {
        gone += now.gone; files++;
        if (write) { writeFileSync(file, now.text); } else { console.log(`${String(now.gone).padStart(5)}  ${name}`); }
      }
      for (const line of odd) { left++; console.log(`left   ${name}: ${line.trim().slice(0, 140)}`); }
    }
    console.log(`${gone} coordinates ${write ? 'taken' : 'to take'} out of ${files} files, ${left} left`);
    return left ? 1 : 0;
  }
}
if (import.meta.main) { process.exitCode = CoordinatesOut.main(process.argv.slice(2)); }
