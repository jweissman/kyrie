// A read-only census of generated Kyr in the core (OR-8360; the owner, 12 December: "I really meant no generated
// Kyr, not generated Ohm"): every place in the language and the runtime's core that builds Kyr source as text, a
// string or a template that begins as a declaration or a statement does (`Entity ${dc}: difficulty …`, `Rule …`,
// `Assert at(${who}, ${place}).`), for the compiler to read back. Each site at its file and line, with the word it
// begins with; counted by area and by file. Beside them, each line that names a Kyr template (`*.kyrt`, filled as
// text from data/generation), a family of Kyr made as text from data rather than from the code. It changes nothing,
// and reads no comment.
// Read back: the sites less what writes Kyr only to be read by people (ModuleWriter, the printer) and the twins written
// beside a value for inspection (ModuleSource's, SceneValues'): held by a ratchet that only falls (ratchets.json's
// generated-kyr.<area>, test/small/generated-kyr), a fall written back by --write.
//   bun scripts/census/generated-kyr.ts [--list] [--json] [--write]
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative, resolve } from 'node:path';
import { Ratchets } from '../ratchet-ledger';

interface Site { file: string; line: number; word: string; text: string }
export class GeneratedKyr {
  static readonly root = resolve(import.meta.dir, '..', '..');
  // The core, by area: the language, and the runtime's campaign, world and session.
  static readonly areas: Record<string, string> = { 'kyr-lang': 'packages/kyr-lang/src', campaign: 'src/campaign',
    world: 'src/world', session: 'src/session' };
  // The words a declaration of a module begins with, each followed by its name (`Rule noon_hangs when …`).
  static readonly declarations = ['Module', 'Entity', 'Relation', 'Measure', 'Query', 'Rule', 'Action', 'Observe',
    'Topic', 'Event', 'Person', 'Thing', 'Place', 'Passage', 'Company', 'Kind', 'Objective', 'Situation', 'Ending',
    'Chapter', 'Discovery', 'Variant', 'Way', 'Initially'];
  // The words a statement or a part begins with, each followed by a call or a value (`Assert at(${who}, …).`).
  static readonly statements = ['Assert', 'Retract', 'Set', 'Increase', 'Decrease', 'Give', 'Take', 'Slay', 'Teach',
    'Resolve', 'Requires', 'Time', 'Result', 'Says', 'Speaker', 'Description', 'Otherwise', 'On success',
    'On failure', 'On discuss', 'Press', 'Numbers', 'Species', 'Ancestry', 'Calling', 'Level', 'Pronouns',
    'Temperament', 'Lair', 'Carries', 'Role', 'Manner', 'State', 'Core', 'Greets', 'Farewell', 'Warns', 'Comes',
    'Joins', 'Pleads', 'Arrives', 'Leaves'];
  // A literal's opening (a quote or a backtick), then the word, then what makes it Kyr and not prose: a name and the
  // mark after it, an interpolation, a call or a quoted value.
  static readonly opening = String.raw`(?:^|[^\w\\])(['"\x60])\s*`;
  static readonly named = String.raw`\s+(?:\$\{|[a-z_][\w]*(?:\$\{[^}]*\})*\s*(?:[(:"{.]|\\"|\s+(?:is|at|of|to|from|by|when|with|between|within|near|heard|says|teaches|once|"|\$\{)))`;
  static readonly valued = String.raw`\s+(?:\$\{|[a-z_][\w]*\(|\\?"|\d|\{)`;
  static readonly pattern = new RegExp(`${GeneratedKyr.opening}(${GeneratedKyr.declarations.join('|')})`
    + `${GeneratedKyr.named}|${GeneratedKyr.opening}(${GeneratedKyr.statements.join('|')})${GeneratedKyr.valued}`, 'g');
  static walk(dir: string): string[] {
    return readdirSync(dir).flatMap(name => {
      const p = join(dir, name);
      return statSync(p).isDirectory() ? GeneratedKyr.walk(p) : /\.ts$/.test(name) && !/\.d\.ts$/.test(name) ? [p] : [];
    });
  }
  // A line without its comment (a `//` outside a literal: near enough for a census).
  static code(line: string): string {
    const trimmed = line.trimStart();
    if (trimmed.startsWith('//') || trimmed.startsWith('*') || trimmed.startsWith('/*')) { return ''; }
    const at = line.search(/\s\/\/\s/);
    return at < 0 ? line : line.slice(0, at);
  }
  // Not Kyr, though it begins as Kyr does: a diagnostic (an Error's words, `Situation ${r.name} has no Turn`) and a
  // declaration's name as a label for one (`Rule ${r.id}` alone, handed to Guards.read).
  static readonly diagnostic = /\b(?:new Error|throw)\b/;
  static readonly label = /^\s\$\{[^}]*\}\x60/;
  static readonly english = new RegExp(String.raw`^\$\{[^}]*\}(?:'s|\s+(?:has|have|cannot|speaks|needs|must|is over|`
    + String.raw`is put|is toward|is instead|is no))`);
  static sites(file: string): Site[] {
    const out: Site[] = [], lines = readFileSync(file, 'utf8').split('\n');
    for (const [i, raw] of lines.entries()) {
      const code = this.code(raw);
      if (this.diagnostic.test(code)) { continue; }
      for (const m of code.matchAll(this.pattern)) {
        const word = m[2] ?? m[4]!, after = code.slice(code.indexOf(word, m.index) + word.length);
        if (this.label.test(after) || this.english.test(after.trimStart())) { continue; }
        out.push({ file: relative(this.root, file), line: i + 1, word, text: raw.trim().slice(0, 110) });
      }
    }
    return out;
  }
  // Each line of an area's code that names a Kyr template: a template filled as text.
  static templates(dir: string): Site[] {
    return this.walk(join(this.root, dir)).sort().flatMap(f => readFileSync(f, 'utf8').split('\n').flatMap((raw, i) =>
      /\.kyrt\b/.test(this.code(raw)) ? [{ file: relative(this.root, f), line: i + 1, word: 'kyrt', text: raw.trim() }]
        : []));
  }
  static census(): Record<string, Site[]> {
    return Object.fromEntries(Object.entries(this.areas).map(([area, dir]) =>
      [area, this.walk(join(this.root, dir)).sort().flatMap(f => this.sites(f))]));
  }
  // Kyr written to be read by people, never parsed in play: the printer, and the twins beside a value.
  // (A Person's parts, PersonParts, are a value's twin too: ModuleSource.person.)
  static readonly apart = ['packages/kyr-lang/src/module-writer.ts', 'packages/kyr-lang/src/module-source.ts',
    'packages/kyr-lang/src/scene-values.ts', 'packages/kyr-lang/src/person-parts.ts'];
  static readBack(by = this.census()): Record<string, number> {
    return Object.fromEntries(Object.entries(by).map(([area, sites]) =>
      [area, sites.filter(s => !this.apart.includes(s.file)).length]));
  }
  static main(args: string[]): void {
    const by = this.census();
    if (args.includes('--json')) { console.log(JSON.stringify(by, null, 2)); return; }
    let total = 0;
    for (const [area, sites] of Object.entries(by)) {
      total += sites.length;
      const files = new Map<string, number>();
      for (const s of sites) { files.set(s.file, (files.get(s.file) ?? 0) + 1); }
      console.log(`${area}: ${sites.length} sites in ${files.size} files`);
      for (const [f, n] of [...files].sort((a, b) => b[1] - a[1])) { console.log(`  ${String(n).padStart(4)}  ${f}`); }
      if (args.includes('--list')) { for (const s of sites) { console.log(`    ${s.file}:${s.line} ${s.word}: ${s.text}`); } }
    }
    const words = new Map<string, number>();
    for (const s of Object.values(by).flat()) { words.set(s.word, (words.get(s.word) ?? 0) + 1); }
    console.log(`by word: ${[...words].sort((a, b) => b[1] - a[1]).map(([w, n]) => `${w} ${n}`).join(', ')}`);
    const kyrt = Object.entries(this.areas).map(([area, dir]) => [area, this.templates(dir)] as const);
    console.log(`templates filled as text (lines naming a .kyrt): ${kyrt.map(([a, t]) =>
      `${a} ${t.length} in ${new Set(t.map(x => x.file)).size} files`).join(', ')}`);
    const back = this.readBack(by);
    console.log(`generated Kyr in the core: ${total} sites; read back ${Object.values(back).reduce((a, b) => a + b, 0)}`
      + ` (${Object.entries(back).map(([a, n]) => `${a} ${n}`).join(', ')})`);
    if (args.includes('--write')) { Ratchets.update(Ratchets.falling('generated-kyr', back)); }
  }
}
if (import.meta.main) { GeneratedKyr.main(process.argv.slice(2)); }
