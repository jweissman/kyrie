#!/usr/bin/env bun
// The codemod for an act done with someone (OR-6503): an Action at a place whose own Requires begins by writing that
// someone there by hand (`Requires at(tess, yard) and …`) and which is spoken with them (`Speaker tess.`) says so once,
// `Action … at yard with tess`, which the parser lowers to the same presence and the same Speaker (ActPlace.lower).
// Each file converted is proved: what Kyr makes of it after is what it made before, but for where in the text each
// declaration and reference stands (the module's sites) and the place of the act's Speaker among its fields; a file
// that would differ otherwise is left as it was, and said. And the hand-written presences counted, by the census the
// ratchet holds (presences: Requires clauses that write someone but the company at a place).
//   bun scripts/kyr-with.ts <file.kyr|dir>… [--write]
//   bun scripts/kyr-with.ts --count
import { readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { ModuleParser } from 'kyr-lang';
import { CanonVocabulary } from '../src/canon/canon-vocabulary';

export class KyrWith {
  private static readonly action = /^( {2}Action \w+(?:\([^)]*\))? "(?:[^"\\]|\\.)*"(?: once)? at (\w+)) \{$/;
  // A Requires clause that writes someone's presence by hand: at(<someone>, …) of anyone but the company.
  static readonly presence = /\bat\((?!actor\b|party\b)[a-z_]\w*, /;
  static files(paths: string[]): string[] {
    return paths.flatMap(p => statSync(p).isDirectory()
      ? readdirSync(p).sort().flatMap(f => this.files([join(p, f)])) : p.endsWith('.kyr') ? [p] : []);
  }
  // The hand-written presences of the corpus: each Requires clause that writes one (data/ and its templates).
  static count(root = 'data'): number {
    return this.files([root]).concat(this.templates(root)).reduce((n, f) => n + readFileSync(f, 'utf8').split('\n')
      .filter(l => /^\s*Requires /.test(l) && this.presence.test(l)).length, 0);
  }
  private static templates(root: string): string[] {
    return [...new Bun.Glob('**/*.kyrt').scanSync(root)].map(f => join(root, f)).sort();
  }
  // A text with each act it can say so said so: the act's header given `with <someone>`, the presence taken from its
  // Requires (the clause gone where it was all it said), its Speaker line gone.
  static converted(text: string): { text: string; acts: string[] } {
    const lines = text.split('\n'), out: string[] = [], acts: string[] = [];
    for (let i = 0; i < lines.length; i++) {
      const head = this.action.exec(lines[i]!), end = head ? lines.indexOf('  }', i) : -1;
      const made = head && end > i ? this.act(lines.slice(i + 1, end), head[2]!) : undefined;
      if (!head || !made) { out.push(lines[i]!); continue; }
      out.push(`${head[1]} with ${made.with} {`, ...made.body, '  }');
      acts.push(/Action (\w+)/.exec(head[1]!)![1]!); i = end;
    }
    return { text: out.join('\n'), acts };
  }
  private static act(body: string[], place: string): { with: string; body: string[] } | undefined {
    const r = body.findIndex(l => l.startsWith('    Requires ')), s = body.findIndex(l => /^ {4}Speaker \w+\.$/.test(l));
    const m = r >= 0 ? new RegExp(`^ {4}Requires at\\((\\w+), ${place}\\)( and (.*))?\\.$`).exec(body[r]!) : null;
    const speaker = s >= 0 ? /^ {4}Speaker (\w+)\.$/.exec(body[s]!)![1] : undefined;
    if (!m || speaker !== m[1]) { return undefined; }
    const out = body.flatMap((l, i) => i === s ? [] : i === r ? m[3] ? [`    Requires ${m[3]}.`] : [] : [l]);
    return { with: m[1]!, body: out };
  }
  // Where in the text a part stands (a reference's span, the module's sites), which a text written otherwise moves.
  private static readonly placed = new Set(['span', 'spans', 'sites']);
  // What Kyr makes of a text, but for where its parts stand in it, every field in one order.
  static made(text: string): string {
    const module = ModuleParser.parseWithin(CanonVocabulary.context(), text) as unknown as Record<string, unknown>;
    return JSON.stringify(this.sorted(module));
  }
  private static sorted(v: unknown): unknown {
    if (Array.isArray(v)) { return v.map(x => this.sorted(x)); }
    if (!v || typeof v !== 'object') { return v; }
    return Object.fromEntries(Object.entries(v).filter(([k]) => !KyrWith.placed.has(k))
      .sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0))
      .map(([k, x]) => [k, this.sorted(x)]));
  }
}
if (import.meta.main) {
  const args = process.argv.slice(2);
  if (args.includes('--count')) { console.log(KyrWith.count()); process.exit(0); }
  for (const file of KyrWith.files(args.filter(a => !a.startsWith('--')))) {
    const text = readFileSync(file, 'utf8'), { text: after, acts } = KyrWith.converted(text);
    if (!acts.length) { continue; }
    const same = KyrWith.made(text) === KyrWith.made(after);
    console.log(`${same ? 'same' : 'DIFFERS'}  ${file}: ${acts.join(', ')}`);
    if (same && args.includes('--write')) { writeFileSync(file, after); }
  }
}
