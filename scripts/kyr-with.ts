#!/usr/bin/env bun
// The codemod for an act done with someone (OR-6503): an Action at a place whose own Requires begins by writing that
// someone there by hand (`Requires at(tess, yard) and …`) and which is spoken with them (`Speaker tess.`) says so once,
// `Action … at yard with tess`, which the parser lowers to the same presence and the same Speaker (ActPlace.lower).
// Each file converted is proved: what Kyr makes of it after is what it made before, but for where in the text each
// declaration and reference stands (the module's sites) and the place of the act's Speaker among its fields, read
// among the canon's things and its folder's where alone it is refused; a file that would differ otherwise, or is
// refused either way, is left as it was, and said. And the hand-written presences counted, by the census the ratchet
// holds (presences: Requires clauses that write someone but the company at a place). An act of the same shape that
// names no Speaker at all is done before them (OR-8662), `Action … at yard before lamp`: there, and spoken with no
// one, which the parser lowers to the same presence and no Speaker.
//   bun scripts/kyr-with.ts <file.kyr|dir>… [--write]
//   bun scripts/kyr-with.ts --count
import '../src/boot/preload';
import { readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { ModuleParser } from 'kyr-lang';
import { CanonVocabulary } from '../src/canon/canon-vocabulary';

export class KyrWith {
  // An act's head: its id, parameters, label and once; its place, if it has one; its price, if it has one.
  private static readonly action =
    /^( {2}Action \w+(?:\([^)]*\))? "(?:[^"\\]|\\.)*"(?: once)?)(?: at (\w+))?( for \d+ gold)? \{$/;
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
  // Requires (the clause gone where it was all it said), its Speaker line gone. An act at a place wrote them there
  // first (at(tess, yard)); one at none wrote the company's guard where it stands and them there with it
  // (able(actor) and company(actor) and at(actor, site) and at(tess, site)), which the form lowers to.
  static converted(text: string): { text: string; acts: string[] } {
    const lines = text.split('\n'), out: string[] = [], acts: string[] = [];
    for (let i = 0; i < lines.length; i++) {
      const head = this.action.exec(lines[i]!), end = head ? lines.indexOf('  }', i) : -1;
      const made = head && end > i ? this.act(lines.slice(i + 1, end), head[2]) : undefined;
      if (!head || !made) { out.push(lines[i]!); continue; }
      const at = head[2] ? ` at ${head[2]}` : '';
      out.push(`${head[1]}${at} ${made.how} ${made.with}${head[3] ?? ''} {`, ...made.body, '  }');
      acts.push(/Action (\w+)/.exec(head[1]!)![1]!); i = end;
    }
    return { text: out.join('\n'), acts };
  }
  private static act(body: string[], place: string | undefined)
    : { how: 'with' | 'before'; with: string; body: string[] } | undefined {
    const r = body.findIndex(l => l.startsWith('    Requires '));
    const s = body.findIndex(l => /^ {4}Speaker \w+\.(?: |$)/.test(l));
    const guard = place ? `at\\((\\w+), ${place}\\)`
      : 'able\\(actor\\) and company\\(actor\\) and at\\(actor, site\\) and at\\((\\w+), site\\)';
    const m = r >= 0 ? this.written(body, r, guard) : undefined;
    // Its Speaker, and what else its line says after it (`Speaker orme. Time 5 minutes.`), which stays.
    const [, speaker, rest] = s >= 0 ? /^ {4}Speaker (\w+)\.(?: (.*))?$/.exec(body[s]!)! : [];
    // Spoken with them, it is with them; naming no Speaker anywhere in it, it is before them (OR-8662).
    if (!m) { return undefined; }
    const how = speaker === m.who ? 'with' : s < 0 && !body.some(l => /\bSpeaker\b/.test(l)) ? 'before' : undefined;
    if (!how) { return undefined; }
    const out = body.flatMap((l, i) => i === s ? rest ? [`    ${rest}`] : [] : i === r + m.lines - 1
      ? m.rest ? [`    Requires ${m.rest}`] : [] : i >= r && i < r + m.lines ? [] : [l]);
    return { how, with: m.who, body: out };
  }
  // The presence the act's Requires writes first, and what it says after: on the clause's line (`Requires at(tess,
  // yard) and …`), or its line's whole where the next goes on (`Requires at(tess, yard)` then `      and …`).
  private static written(body: string[], r: number, guard: string)
    : { who: string; rest?: string; lines: number } | undefined {
    const whole = new RegExp(`^ {4}Requires ${guard}$`).exec(body[r]!);
    const next = /^ {6,}and (.*)$/.exec(body[r + 1] ?? '');
    // One whose next line asks the company's gold is left: said on the Requires line, the price census (KyrPrice,
    // which reads that line) would count a hand-written price it had not, which the price form is for (OR-8483).
    if (whole && next) { return /quantity\(actor, gold\)/.test(next[1]!) ? undefined : { who: whole[1]!, rest: next[1],
      lines: 2 }; }
    const m = new RegExp(`^ {4}Requires ${guard}(?:\\.$| and (.*)$)`).exec(body[r]!);
    return m ? { who: m[1]!, rest: m[2], lines: 1 } : undefined;
  }
  // Where in the text a part stands (a reference's span, the module's sites), which a text written otherwise moves.
  private static readonly placed = new Set(['span', 'spans', 'sites']);
  // What Kyr makes of a text, but for where its parts stand in it, every field in one order. Read among the canon's
  // kinds and those its siblings declare, where it has them (the texts of its folder, as a bundle and the corpus digest
  // read it: an item of a kind declared beside it).
  static made(text: string, siblings: readonly string[] = []): string {
    try { return this.parsed(text, siblings); } catch (e) { return `refused: ${(e as Error).message}`; }
  }
  private static parsed(text: string, siblings: readonly string[]): string {
    const context = CanonVocabulary.context(), refused: string[] = [];
    for (const s of siblings) { try { ModuleParser.parseWithin(context, s); } catch { refused.push(s); } }
    for (const s of refused) { try { ModuleParser.parseWithin(context, s); } catch { /* refused, as in the digest */ } }
    const module = ModuleParser.parseWithin(context, text) as unknown as Record<string, unknown>;
    return JSON.stringify(this.sorted(module));
  }
  // The canon's things, which every world and campaign has before any adventure names one (data/imbar/things.kyr).
  static readonly things = 'data/imbar/things.kyr';
  // Whether a file's text after makes what it made: read alone, or, where alone it is refused, among the canon's things
  // and its folder's. A text refused either way is not proved.
  static proved(file: string, text: string, after: string): boolean {
    const alone = this.made(text);
    if (!alone.startsWith('refused')) { return alone === this.made(after); }
    const dir = dirname(file), siblings = [this.things, ...readdirSync(dir).sort().filter(f => f.endsWith('.kyr'))
      .map(f => join(dir, f))].filter(f => f !== file).map(f => readFileSync(f, 'utf8'));
    const among = this.made(text, siblings);
    return !among.startsWith('refused') && among === this.made(after, siblings);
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
    const same = KyrWith.proved(file, text, after);
    console.log(`${same ? 'same' : 'DIFFERS'}  ${file}: ${acts.join(', ')}`);
    if (same && args.includes('--write')) { writeFileSync(file, after); }
  }
}
