import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { FeatureFiles, type FeatureFile, type Scenario } from './file';

// The map's coverage read from its feature files (doc/architecture/registers.md): for each capability of
// feature-map.json, its file, its met scenarios (and which of them hold as proof), its wanted ones, its failing ones,
// and whether it has a representative, a met scenario whose proof holds. A proof holds statically (its spec exists,
// is in no quarantine, declares its Test as a plain it or test and each of its In as a describe) and was not failing
// on its last recorded run (scripts/features/run.ts). CI's suite runs every spec; the census costs milliseconds.
export interface MapCapability { id: string; title: string; feature: string; aspect: string; aspectName: string;
  section: string }
export interface Covered extends MapCapability {
  file?: string; met: number; wanted: number; failing: { title: string; why: string }[]; represented: boolean;
  bugs: number;
}
export interface AspectCoverage { n: string; name: string; capabilities: number; represented: number; met: number;
  wanted: number; failing: number; files: number; bugs: number }
type Declared = { describes: Set<string>; tests: Map<string, string> };

export class FeatureCoverage {
  static readonly runs = 'node_modules/.cache/kyrie-features/runs.json';
  private static seen = new Map<string, Declared | null>();
  static forget(): void { this.seen.clear(); }
  static map(root: string): MapCapability[] {
    const tree = JSON.parse(readFileSync(join(root, 'doc/architecture/feature-map.json'), 'utf8')) as { aspects:
      { n: string; name: string; sections: { name: string; capabilities: { id: string; title: string;
        feature: string }[] }[] }[] };
    return tree.aspects.flatMap(a => a.sections.flatMap(s => s.capabilities.map(c => ({ id: c.id, title: c.title,
      feature: c.feature, aspect: a.n, aspectName: a.name, section: s.name }))));
  }
  // A spec's describes and its tests by how each is declared (it, it.todo, it.failing, it.skip), read once.
  static declared(root: string, spec: string): Declared | null {
    const path = join(root, spec);
    if (this.seen.has(path)) { return this.seen.get(path)!; }
    if (!existsSync(path)) { this.seen.set(path, null); return null; }
    const out: Declared = { describes: new Set(), tests: new Map() };
    // An adventure's own spec (data/adventures/<id>/specs/*.kyr), each Spec named by its words, as its runner names
    // it (test/adventures.test.ts).
    if (spec.endsWith('.kyr')) {
      for (const m of readFileSync(path, 'utf8').matchAll(/^\s*Spec\s+\w+\s+"((?:\\.|[^"\\])*)"/gm)) { out.tests.set(m[1]!, 'it'); }
      this.seen.set(path, out);
      return out;
    }
    for (const c of this.calls(readFileSync(path, 'utf8'))) {
      if (c.call.startsWith('describe')) { out.describes.add(c.words); continue; }
      out.tests.set(c.words, c.how);
    }
    this.seen.set(path, out);
    return out;
  }
  // A spec's describe, it and test calls, each with how it is declared (it, todo, failing, skip, only, if) and its name
  // as bun names it: a string literal, or literals joined by +.
  static calls(text: string): { call: string; how: string; words: string }[] {
    const out: { call: string; how: string; words: string }[] = [];
    // Bun expands a literal it.each table into one named case a row. Feature files name those concrete cases, so the
    // quasi-static proof checker must see the same names without executing the spec. This intentionally accepts only
    // the small, honest form used by pins: a literal numeric table, `as const`, and a literal printf-style name.
    const each = /it\.each\(\s*(\[\[[\s\S]*?\]\])\s+as const\s*\)\(\s*(['"`])((?:\\.|(?!\2).)*)\2/g;
    for (const m of text.matchAll(each)) {
      try {
        const rows = JSON.parse(m[1]!) as (string | number)[][];
        for (const row of rows) {
          let at = 0;
          const words = m[3]!.replace(/\\(.)/g, '$1').replace(/%[idsf]/g, () => String(row[at++]));
          out.push({ call: 'it', how: 'it', words });
        }
      } catch { /* A dynamic table is not a quasi-static declaration; the ordinary parser leaves it unproved. */ }
    }
    // A table kept in a const above, each row beginning with a literal word, under a name that takes that word alone.
    for (const m of text.matchAll(/it\.each\((\w+)\)\(\s*(['"`])((?:\\.|(?!\2).)*)\2/g)) {
      const table = new RegExp(`const ${m[1]}\\b[^\\n]*= \\[\\n([\\s\\S]*?)\\n\\s*\\];`).exec(text)?.[1];
      if (!table || m[3]!.split(/%[idsfp]/).length !== 2) { continue; }
      for (const row of table.matchAll(/^\s*\[(['"])((?:\\.|(?!\1).)*)\1,/gm)) {
        const words = m[3]!.replace(/\\(.)/g, '$1').replace('%s', () => row[2]!);
        out.push({ call: 'it', how: 'it', words });
      }
    }
    // CI turns on these lanes explicitly (MET is the night's own, over the lives it has just led). Recognize their
    // suite names without treating an arbitrary skipIf condition as a proof or changing a test's own skip status.
    const lane = String.raw`\.skipIf\(\s*!process\.env\.KYRIE_(?:BROWSER|IMAGES|MET)\s*\)`;
    const re = new RegExp('\\b(describe(?:' + lane + '|\\.\\w+)?|it|test)(\\.(?:todo|failing|skip|only|if\\([^)]*\\)))?\\(\\s*'
      + '((?:([\'"`])(?:\\\\.|(?!\\4).)*\\4\\s*\\+?\\s*)+)', 'g');
    for (const m of text.matchAll(re)) {
      const parts = [...m[3]!.matchAll(/(['"`])((?:\\.|(?!\1).)*)\1/g)].map(p => p[2]!.replace(/\\(.)/g, '$1'));
      out.push({ call: m[1]!, how: (m[2] ?? '').replace(/^\./, '').replace(/\(.*$/, '') || 'it', words: parts.join('') });
    }
    return out;
  }
  static quarantined(root: string): Set<string> {
    const path = join(root, 'test/quarantine.json');
    return new Set(existsSync(path) ? Object.keys((JSON.parse(readFileSync(path, 'utf8')) as
      { files: Record<string, unknown> }).files) : []);
  }
  // What each met scenario's spec did on its last recorded run, by spec and full name.
  static recorded(root: string): Map<string, string> {
    const path = join(root, this.runs);
    if (!existsSync(path)) { return new Map(); }
    const kept = JSON.parse(readFileSync(path, 'utf8')) as { results: Record<string, { result: string }> };
    return new Map(Object.entries(kept.results).map(([k, v]) => [k, v.result]));
  }
  static key(s: Scenario): string { return `${s.spec}\u0000${FeatureFiles.named(s)}`; }
  // Why a met scenario's proof does not hold, the first of them that does not, or undefined where each holds.
  static broken(root: string, s: Scenario, ctx: { quarantine: Set<string>; runs: Map<string, string> }):
  string | undefined {
    return FeatureFiles.proofs(s).map(p => this.unproved(root, p, ctx)).find(why => why);
  }
  private static unproved(root: string, s: Scenario, ctx: { quarantine: Set<string>; runs: Map<string, string> }):
  string | undefined {
    if (!s.test) { return `no Test named in ${s.spec}`; }
    const d = this.declared(root, s.spec!);
    if (!d) { return `no spec ${s.spec}`; }
    if (ctx.quarantine.has(s.spec!)) { return `${s.spec} is quarantined`; }
    const how = d.tests.get(s.test!);
    if (!how) { return `no test "${s.test}" in ${s.spec}`; }
    if (how !== 'it' && how !== 'only') { return `"${s.test}" is declared ${how}`; }
    const gone = s.within.find(w => !d.describes.has(w));
    if (gone) { return `no describe "${gone}" in ${s.spec}`; }
    return ctx.runs.get(this.key(s)) === 'fail' ? 'failed on its last run' : undefined;
  }
  static covered(root: string, bugs: Map<string, number> = new Map()): Covered[] {
    const files = new Map(FeatureFiles.all(root).map(f => [f.capability, f]));
    const ctx = { quarantine: this.quarantined(root), runs: this.recorded(root) };
    return this.map(root).map(c => this.one(root, c, files.get(c.id), { ...ctx, bugs: bugs.get(c.id) ?? 0 }));
  }
  private static one(root: string, c: MapCapability, file: FeatureFile | undefined,
    ctx: { quarantine: Set<string>; runs: Map<string, string>; bugs: number }): Covered {
    const scenarios = file?.scenarios ?? [], met = scenarios.filter(s => FeatureFiles.met(s));
    const failing = met.flatMap(s => {
      const why = this.broken(root, s, ctx);
      return why ? [{ title: s.title, why }] : [];
    });
    return { ...c, ...file ? { file: file.path } : {}, met: met.length,
      wanted: scenarios.length - met.length, failing, represented: met.length > failing.length, bugs: ctx.bugs };
  }
  static aspects(covered: Covered[]): AspectCoverage[] {
    const order = [...new Set(covered.map(c => c.aspect))];
    return order.map(n => {
      const of = covered.filter(c => c.aspect === n);
      return { n, name: of[0]!.aspectName, capabilities: of.length, represented: of.filter(c => c.represented).length,
        met: of.reduce((k, c) => k + c.met, 0), wanted: of.reduce((k, c) => k + c.wanted, 0),
        failing: of.reduce((k, c) => k + c.failing.length, 0), files: of.filter(c => c.file).length,
        bugs: of.reduce((k, c) => k + c.bugs, 0) };
    });
  }
  // An aspect's coverage in a line, the same wherever it is said (support health, support stats, the census).
  static said(a: AspectCoverage): string {
    return `${a.represented} of ${a.capabilities} represented · ${a.met} met · ${a.wanted} wanted · `
      + `${a.failing} failing · ${a.bugs} bugs${a.files < a.capabilities ? ` · ${a.capabilities - a.files} with no file` : ''}`;
  }
}
