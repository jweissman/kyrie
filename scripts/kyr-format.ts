#!/usr/bin/env bun
// Kyr's formatter over the whole written corpus (KyrFormat; `bin/kyrie kyr fmt`): every module in data/ formatted,
// formatted again (the same: it is its own format), and read both ways among the canon's kinds and those its folder's
// other modules declare, as the corpus digest reads it (scripts/kyr-corpus-digest.ts), what each makes compared with
// its positions set aside (a text Kyr refuses both ways is the same). It changes no file; it says how many are not yet
// in the layout, and any that would read differently, which fails it.
//   bun scripts/kyr-format.ts
import { readdirSync, readFileSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';
import { Grammars, KyrFormat, ModuleParser, type VocabularyContext } from 'kyr-lang';
import { CanonVocabulary } from '../src/canon/canon-vocabulary';

export class KyrFormatCorpus {
  static readonly root = join(import.meta.dir, '..');
  private static readonly position = new Set(['line', 'column', 'col', 'offset', 'start', 'end', 'from', 'to', 'at']);
  private static files(dir: string): string[] {
    return readdirSync(dir, { withFileTypes: true }).flatMap(d => d.isDirectory() ? this.files(join(dir, d.name))
      : d.name.endsWith('.kyr') ? [join(dir, d.name)] : []).sort();
  }
  private static strip(x: unknown): unknown {
    if (Array.isArray(x)) { return x.map(v => this.strip(v)); }
    if (!x || typeof x !== 'object') { return x; }
    return Object.fromEntries(Object.entries(x as object).filter(([k, v]) => !(this.position.has(k)
      && typeof v === 'number') && !/span|position/i.test(k)).map(([k, v]) => [k, this.strip(v)]));
  }
  private static made(context: VocabularyContext, text: string): string {
    try { return JSON.stringify(this.strip(ModuleParser.parseWithin(context, text))); } catch { return 'refused'; }
  }
  static main(): number {
    const folders = new Map<string, string[]>();
    for (const file of this.files(join(this.root, 'data'))) {
      folders.set(dirname(file), [...folders.get(dirname(file)) ?? [], file]);
    }
    let modules = 0, untidy = 0, unread = 0;
    const wrong: string[] = [];
    for (const files of folders.values()) {
      // Each folder read twice, as a bundle reads it: a kind declared later is known the second time.
      const before = CanonVocabulary.context(), after = CanonVocabulary.context();
      for (const [i, file] of [...files, ...files].entries()) {
        const text = readFileSync(file, 'utf8'), formatted = KyrFormat.text(text);
        const a = this.made(before, text), b = this.made(after, formatted);
        if (i < files.length) { continue; }
        modules++;
        if (formatted === text) { continue; }
        if (!Grammars.quick.match(text).succeeded()) { unread++; continue; }
        untidy++;
        if (KyrFormat.text(formatted) !== formatted) { wrong.push(`not its own format: ${relative(this.root, file)}`); }
        if (a !== b) { wrong.push(`reads differently: ${relative(this.root, file)}`); }
      }
    }
    console.log(`${modules} modules: ${untidy} not yet in Kyr's layout, each the same module formatted; ${unread} `
      + 'that Kyr as written does not read (a generator\'s template, filled before it is read) left as they are');
    for (const w of wrong) { console.log(`  ${w}`); }
    return wrong.length ? 1 : 0;
  }
}
if (import.meta.main) { process.exitCode = KyrFormatCorpus.main(); }
