#!/usr/bin/env bun
// An adventure's old specs in test/ read into its own
// (doc/design/direction-2026-12-01-authoring.md (archived: docs-prune-2026-12-28), "Specs that
// belong to their adventure"): each `it` a Spec of the dialect, each life it plays one (split where it plays several),
// its walks into the adventure's specs/walks.json. What the dialect has no words for is said, by test and why: those
// tests stay in test/, and the reasons are the dialect's next statements. A file moves when every test of it does
// (its lint is the runner's own). The tool for a person porting, not a build step: read what it writes, and run it.
//   bun scripts/spec-port.ts <adventure> <test file>... [--prefix <module prefix>] [--seed <its helper's seed>]
//     [--keep <file of test words to keep>] [--write]
import '../src/boot/preload';
import { existsSync, readdirSync, readFileSync, unlinkSync, writeFileSync } from 'node:fs';
import { basename, dirname, join, relative, resolve } from 'node:path';
import { AdventureSpecLint } from '../src/cli/adventure-spec-lint';
import { PortClaims, type Helper } from './spec-port/claims';
import { PortSupport } from './spec-port/support';
import { Unsayable } from './spec-port/unsayable';
import { PortLives, type PortScope } from './spec-port/lives';

interface Ported { words: string; specs: string[]; why?: string; dropped: number }
export class SpecPort {
  static readonly root = resolve(import.meta.dir, '..');
  // A helper of the file's own, an arrow of one expression: const has = (j, r) => City.has(j, r, 'party').
  private static readonly helper = new RegExp('^const (\\w+)\\s*=\\s*(?:async\\s*)?\\(([^)]*)\\)(?:\\s*:\\s*[^=]+)?\\s*=>\\s*\\n?\\s*([^\\n]+?);?$', 'gm');
  readonly ids = new Set<string>();
  // The fixture campaigns the moved specs are played in: each its name in the specs' folder, and its source.
  readonly copies = new Map<string, string>();
  // Whether a support's play walks to go:<room>: its walks' go:<room> are the page's own >prefix__room.
  goes = false;
  readonly words = new Set<string>();
  // Tests kept in test/ by hand: each one's words, a line of the --keep file.
  kept = new Set<string>();
  // The seed a life begun by the adventure's own helper (City.start(), Reach.start()) is on, unless it says one.
  seed: string;
  constructor(readonly adventure: string, readonly prefix: string, readonly walks: Record<string, string[]>) {
    this.seed = adventure;
  }
  // The file's own names: what it imports from its support, and its top-level consts, evaluated as TypeScript.
  async scope(file: string, text: string): Promise<{ values: Record<string, unknown>; helpers: Map<string, Helper> }> {
    const values: Record<string, unknown> = {};
    for (const m of text.matchAll(/^import\s+(?:\{([^}]*)\}|(\w+))\s+from\s+'(\.[^']+)';/gm)) {
      const path = resolve(dirname(file), m[3]!), mod = await import(path.endsWith('.json') ? path : `${path}.ts`) as Record<string, unknown>;
      if (m[2]) { values[m[2]] = mod.default; }
      // A support's other exports too (its campaign, its prefix), as its start's defaults name them.
      if (m[3]!.startsWith('./support/')) { for (const [k, v] of Object.entries(mod)) { if (!(k in values)) { values[k] = v; } } }
      for (const name of (m[1] ?? '').split(',').map(n => n.trim().replace(/^type\s+/, '')).filter(Boolean)) { values[name] = mod[name]; }
    }
    // The top-level consts, and a describe's own (const campaign = '…', const lit = async () => { … }), outside its
    // tests; a name a second describe gives another value is left unread.
    const start = text.search(/^describe\(/m), outside = SpecPort.without(text, SpecPort.tests(text)).slice(start);
    const own = new Map<string, string>(), twice = new Set<string>();
    for (const d of SpecPort.declarations(outside.replace(/^[ \t]*(describe|beforeAll|afterAll|beforeEach)\([^\n]*\{[ \t]*$|^[ \t]*\}\);?[ \t]*$/gm, ''))) {
      const name = /^(?:const|let)\s+(\w+)/.exec(d)?.[1];
      if (!name) { continue; }
      if (own.has(name) && own.get(name) !== d) { twice.add(name); }
      own.set(name, d);
    }
    const prelude = `${text.slice(0, start).replace(/^import[^\n]*\n/gm, '')}\n${
      [...own].filter(([n]) => !twice.has(n)).map(([, d]) => d).join('\n')}`;
    const helpers = new Map<string, Helper>();
    for (const m of prelude.matchAll(SpecPort.helper)) {
      helpers.set(m[1]!, { body: m[3]!, params: SpecPort.params(m[2]!) });
    }
    for (const [name, h] of SpecPort.blocks(prelude)) {
      helpers.set(name, { body: h.body, params: SpecPort.params(h.params), block: true });
    }
    const names = [...prelude.matchAll(/^(?:const|let)\s+(\w+)/gm)].map(m => m[1]!);
    try {
      const js = new Bun.Transpiler({ loader: 'ts' }).transformSync(`${prelude}\nexport const __all = { ${names.join(', ')} };`)
        .replace(/^export const __all = /m, 'return ');
      const keys = Object.keys(values);
      Object.assign(values, new Function(...keys, js)(...keys.map(k => values[k])) as Record<string, unknown>);
    } catch (e) { console.error(`${file}: its consts did not evaluate: ${String(e)}`); }
    return { values, helpers };
  }
  // A helper's parameters: each its name, whether it is the rest, and what it falls back to.
  static params(list: string): Helper['params'] {
    return PortClaims.split(list).map(p => {
      const [, rest, name, fallback] = /^(\.\.\.)?(\w+)\??(?:\s*:\s*[^=]+)?(?:\s*=\s*(.+))?$/.exec(p.trim()) ?? [];
      return { name: name ?? p, rest: !!rest, ...fallback ? { fallback: fallback.trim() } : {} };
    });
  }
  // Each const or let at the text's outer depth, whole (its braces, brackets and strings matched), from its line.
  static declarations(code: string): string[] {
    const out: string[] = [];
    let depth = 0, quote = '', from = -1;
    for (let i = 0; i < code.length; i++) {
      const c = code[i]!;
      if (quote) { if (c === '\\') { i++; } else if (c === quote) { quote = ''; } continue; }
      if (c === '/' && code[i + 1] === '/') { i = code.indexOf('\n', i); if (i < 0) { break; } continue; }
      if (c === '\'' || c === '"' || c === '`') { quote = c; continue; }
      const lineStart = /(^|\n)[ \t]*$/.test(code.slice(Math.max(0, i - 40), i));
      if (depth === 0 && from < 0 && /^(const|let)\s/.test(code.slice(i, i + 6)) && lineStart) { from = i; }
      if ('([{'.includes(c)) { depth++; } else if (')]}'.includes(c)) { depth--; }
      if (depth === 0 && from >= 0 && (c === ';' || c === '\n' && !/[,=([{+]\s*$|=>\s*$/.test(code.slice(from, i)))) {
        out.push(code.slice(from, i).trim().replace(/;$/, '') + ';');
        from = -1;
      }
    }
    return out;
  }
  // A helper of several statements (const begin = async (seed = 'b', ...classes: string[]) => { … }): its parameters
  // and its body, the braces matched.
  static blocks(prelude: string): Map<string, { params: string; body: string }> {
    const out = new Map<string, { params: string; body: string }>();
    // Curried, a seed first (const talked = (seed: string) => async () => { … }), it is called talked('a')().
    const head = /^const (\w+)\s*=\s*(?:async\s*)?\(([^)]*)\)(?:\s*:\s*[^=]+)?\s*=>\s*(?:async\s*\(\)\s*=>\s*)?\{/gm;
    for (const m of prelude.matchAll(head)) {
      let depth = 1, i = m.index + m[0].length;
      for (; i < prelude.length && depth; i++) { depth += prelude[i] === '{' ? 1 : prelude[i] === '}' ? -1 : 0; }
      out.set(m[1]!, { params: m[2]!, body: prelude.slice(m.index + m[0].length, i - 1).trim() });
    }
    return out;
  }
  // The walks a file plays: imported (City.honest is honest, Paths.toRow toRow, a fixture's keys) and its own arrays.
  named(values: Record<string, unknown>, stem: string): Map<string, string> {
    const names = new Map<string, string>();
    const keep = this.keep.bind(this, names, stem);
    for (const [name, value] of Object.entries(values)) {
      keep(name, name, value);
      if (value && typeof value === 'object' && !Array.isArray(value)) {
        for (const [k, v] of Object.entries(value as Record<string, unknown>)) { keep(`${name}.${k}`, k, v); }
      }
      if (typeof value === 'function') {
        for (const k of Object.getOwnPropertyNames(value)) {
          try { keep(`${name}.${k}`, k, (value as unknown as Record<string, unknown>)[k]); } catch { /* not a walk */ }
        }
      }
    }
    return names;
  }
  // Each test of the file: its words and its body.
  private keep(names: Map<string, string>, stem: string, expr: string, ...[name, steps]: [string, unknown]): void {
    if (!Array.isArray(steps) || !steps.length || !steps.every(s => typeof s === 'string')) { return; }
    let id = name.replace(/[^\w]/g, '_');
    if (this.walks[id] && JSON.stringify(this.walks[id]) !== JSON.stringify(steps)) { id = `${stem}_${id}`; }
    this.walks[id] = steps as string[];
    names.set(expr, id);
  }
  // Each test of the file: its words, its body, and where it stands in the text (from the comment lines above it to
  // the end of its line), to be taken out when it has moved.
  static tests(text: string): { words: string; body: string; from: number; to: number }[] {
    const out: { words: string; body: string; from: number; to: number }[] = [];
    for (const m of text.matchAll(/\bit\((['"`])((?:\\.|(?!\1).)*)\1,\s*async\s*\(\)\s*=>\s*\{/g)) {
      let depth = 1, i = m.index + m[0].length;
      for (; i < text.length && depth; i++) { depth += text[i] === '{' ? 1 : text[i] === '}' ? -1 : 0; }
      const end = text.indexOf('\n', i), lineStart = text.lastIndexOf('\n', m.index) + 1;
      let from = lineStart;
      while (from > 0) {
        const prev = text.lastIndexOf('\n', from - 2) + 1;
        if (!/^\s*\/\//.test(text.slice(prev, from))) { break; }
        from = prev;
      }
      out.push({ words: m[2]!.replace(/\\(.)/g, '$1'), body: text.slice(m.index + m[0].length, i - 1), from, to: end + 1 });
    }
    return out;
  }
  // The file without the tests that moved, and any describe left with none.
  static without(text: string, moved: { from: number; to: number }[]): string {
    let out = text;
    for (const m of [...moved].sort((a, b) => b.from - a.from)) {
      out = out.slice(0, m.from) + out.slice(m.to);
    }
    let before = '';
    while (before !== out) {
      before = out;
      out = out.replace(/(^[ \t]*\/\/[^\n]*\n)*^[ \t]*describe\((['"`])(?:\\.|(?!\2).)*\2,\s*\(\)\s*=>\s*\{\s*\}\);\n/m, '');
    }
    return out.replace(/\n{3,}/g, '\n\n');
  }
  async file(file: string): Promise<{ ported: Ported[]; kyr: string; body: string; stem: string; left: string }> {
    const text = readFileSync(file, 'utf8'), stem = basename(file, '.test.ts').replace(new RegExp(`^${this.adventure}-?`), '') || 'city';
    const { values, helpers } = await this.scope(file, text);
    const scope: PortScope = { claims: new PortClaims(helpers, this.prefix), walks: new Map(),
      walkNames: this.named(values, stem), values,
      campaign: AdventureSpecLint.campaignOf(this.adventure).campaign ?? `data/campaigns/${this.adventure}.campaign.json`,
      prefix: this.prefix, adventure: this.adventure,
      walkFile: this.walks, seed: this.seed, openings: new Map(), stem, support: new PortSupport(file, text),
      copies: this.copies };
    this.goes ||= scope.support.goes;
    const tests = SpecPort.tests(text), ported = tests.filter(t => t.words !== 'lints clean').map(t => this.kept.has(t.words)
      ? { words: t.words, specs: [], why: 'kept by hand: its port did not hold (--keep)', dropped: 0 } : this.test(t, scope));
    const moved = tests.filter(t => t.words === 'lints clean' || ported.some(p => p.words === t.words && !p.why));
    const left = moved.length === tests.length ? '' : SpecPort.without(text, moved);
    const title = /describe\((['"`])((?:\\.|(?!\1).)*)\1/.exec(text)?.[2]?.replace(/\\(.)/g, '$1') ?? stem;
    const specs = ported.flatMap(p => p.why ? [] : p.specs);
    // The openings its moved specs begin from, declared first.
    const used = new Set(ported.flatMap(p => p.why ? [] : p.specs.flatMap(x => /\bfrom (\w+) \{/.exec(x)?.[1] ?? [])));
    const openings = [...scope.openings].filter(([id]) => used.has(id)).map(([id, o]) =>
      `  Opening ${id}${o.party ? ` with ${o.party}` : ''} {\n${o.lines.map(x => `    ${x}`).join('\n')}\n  }`);
    const body = [...openings, ...specs].join('\n\n');
    return { ported, stem, left, body,
      kyr: `// Ported from ${file} (scripts/spec-port.ts).\nModule ${this.prefix}_${stem.replace(/-/g, '_')}_specs ${JSON.stringify(title)} {\n${body}\n}\n` };
  }
  private test(t: { words: string; body: string }, scope: PortScope): Ported {
    const lives = new PortLives(scope);
    try {
      for (const s of PortClaims.split(PortClaims.decomment(t.body), ';')) { lives.statement(s); }
    } catch (e) {
      if (e instanceof Unsayable) { return { words: t.words, specs: [], why: e.message, dropped: 0 }; }
      return { words: t.words, specs: [], why: `unread: ${String(e)}`, dropped: 0 };
    }
    const all = [...lives.lives.values()];
    if (all.some(l => !l.lines.some(x => x.startsWith('Expect')))) { return { words: t.words, specs: [], why: 'a life that claims nothing', dropped: 0 }; }
    const specs = all.map((l, i) => {
      const words = this.unique(all.length > 1 ? `${t.words} (${['the first', 'the second', 'the third', 'the fourth'][i] ?? `${i + 1}`} life)` : t.words);
      const head = `Spec ${this.id(words)} ${JSON.stringify(words)} seed ${/^[A-Za-z][\w-]*$/.test(l.seed) ? l.seed : JSON.stringify(l.seed)}`
        + `${l.campaign ? ` in ${JSON.stringify(l.campaign)}` : ''}${l.party ? ` with ${l.party}` : ''}${l.from ? ` from ${l.from}` : ''}`;
      return `  ${head} {\n${l.lines.map(x => `    ${x}`).join('\n')}\n  }`;
    });
    return { words: t.words, specs, dropped: all.reduce((n, l) => n + l.dropped, 0) };
  }
  private unique(words: string): string {
    let w = words.replace(/;/g, ','), n = 2;
    while (this.words.has(w)) { w = `${words} (${n++})`; }
    this.words.add(w);
    return w;
  }
  private id(words: string): string {
    const base = words.toLowerCase().replace(/[^a-z0-9 ]/g, '').split(/\s+/).filter(w => w.length > 2 && !['the', 'and', 'for', 'with'].includes(w))
      .slice(0, 4).join('_') || 'spec';
    let id = /^[a-z]/.test(base) ? base : `s_${base}`, n = 2;
    while (this.ids.has(id)) { id = `${base}_${n++}`; }
    this.ids.add(id);
    return id;
  }
  // A fixture campaign moved into the specs' folder, each path it names made relative to its new place, and whatever
  // else read it from test/fixtures pointed at it.
  static move(from: string, to: string): void {
    if (existsSync(to) || !existsSync(join(this.root, from))) { return; }
    const at = dirname(join(this.root, from));
    writeFileSync(to, readFileSync(join(this.root, from), 'utf8').replace(/"(\.\.?\/[^"]+)"/g, (whole, path: string) => {
      const target = resolve(at, path);
      return existsSync(target) ? JSON.stringify(relative(dirname(to), target)) : whole;
    }));
    unlinkSync(join(this.root, from));
    this.repoint(from, relative(this.root, to));
  }
  // Every file of test/, src/, scripts/ and doc/ that names the old path names the new one.
  private static repoint(from: string, to: string): void {
    for (const f of new Bun.Glob('{test,src,scripts,doc}/**/*.{ts,json,md}').scanSync(this.root)) {
      const text = readFileSync(join(this.root, f), 'utf8');
      if (text.includes(from)) { writeFileSync(join(this.root, f), text.split(from).join(to)); }
    }
  }
  static async main(args: string[]): Promise<number> {
    const [adventure, ...files] = args.filter((a, i) => !a.startsWith('--') && !['--prefix', '--keep', '--seed'].includes(args[i - 1]!));
    const prefix = args[args.indexOf('--prefix') + 1] && args.includes('--prefix') ? args[args.indexOf('--prefix') + 1]! : adventure!;
    const dir = join(this.root, 'data/adventures', adventure!, 'specs'), walksFile = join(dir, 'walks.json');
    const port = new SpecPort(adventure!, prefix, existsSync(walksFile) ? JSON.parse(readFileSync(walksFile, 'utf8')) as Record<string, string[]> : {});
    if (args.includes('--seed')) { port.seed = args[args.indexOf('--seed') + 1]!; }
    if (args.includes('--keep')) {
      port.kept = new Set(readFileSync(args[args.indexOf('--keep') + 1]!, 'utf8').split('\n').filter(Boolean));
    }
    // The specs already in its folder keep their ids and words: a port adds to them, and to a file of the same name.
    for (const f of existsSync(dir) ? readdirSync(dir).filter(x => x.endsWith('.kyr')) : []) {
      const text = readFileSync(join(dir, f), 'utf8');
      for (const m of text.matchAll(/^\s*(?:Spec|Opening) (\w+)(?: ("(?:\\.|[^"])*"))?/gm)) {
        port.ids.add(m[1]!);
        if (m[2]) { port.words.add(JSON.parse(m[2]) as string); }
      }
    }
    for (const file of files) {
      const { ported, kyr, body, stem, left } = await port.file(file), moved = ported.filter(p => !p.why);
      console.log(`${file}: ${moved.length} of ${ported.length} tests said, ${moved.reduce((n, p) => n + p.specs.length, 0)} specs, `
        + `${ported.reduce((n, p) => n + p.dropped, 0)} second checks of the page held out`);
      for (const p of ported.filter(x => x.why)) { console.log(`  unsaid: ${p.words.slice(0, 70)}: ${p.why}`); }
      if (args.includes('--write') && moved.length) {
        const into = join(dir, `${stem}.kyr`), had = existsSync(into) ? readFileSync(into, 'utf8') : '';
        writeFileSync(into, had ? had.replace(/\n\}\s*$/, `\n\n${body}\n}\n`) : kyr);
        if (left) { writeFileSync(file, left); } else { unlinkSync(file); }
      }
    }
    if (args.includes('--write')) {
      const walks = port.goes ? Object.fromEntries(Object.entries(port.walks).map(([k, steps]) =>
        [k, steps.map(s => s.startsWith('go:') ? `>${prefix}__${s.slice(3)}` : s)])) : port.walks;
      writeFileSync(walksFile, `${JSON.stringify(walks, null, 2)}\n`);
      for (const [name, from] of port.copies) { SpecPort.move(from, join(dir, name)); }
    }
    return 0;
  }
}
if (import.meta.main) { process.exit(await SpecPort.main(process.argv.slice(2))); }
