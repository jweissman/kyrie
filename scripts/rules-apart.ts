#!/usr/bin/env bun
// The d20 rules apart from the game, and how far the runtime leans on them (the owner, 30 December: "each package
// should be an independently useful piece of software on its own"; DR-636, OR-13891, OR-13893). The rules are src/rules
// and all it reaches by its imports, types included, however far. Beside its own folder that is a set of files kept by
// name in ratchets.json (rules-apart): a new one is refused, so nothing of the campaign or the world can come in by any
// way round, and one no longer reached leaves the list. The runtime's side is a count: the files of src/campaign that
// name anything of that set, and those of them that use it, by more than a type (rules-named). Both only fall.
//   bun scripts/rules-apart.ts [--list]      --list: each file of the campaign, with what it uses
import { existsSync, readFileSync } from 'node:fs';
import { dirname, join, normalize, relative } from 'node:path';
import { Layers } from './layers';

export interface Import { to: string; type: boolean }
export class RulesApart {
  static readonly home = 'src/rules/';
  static readonly runtime = 'src/campaign/';
  // Plain helpers the rules use too, the runtime's own: draws by key, expressions, the cost tally, the configuration,
  // the installation. The runtime names them with no rule named.
  static readonly helpers: ReadonlySet<string> = new Set(['costs', 'equality', 'frozen', 'ports/config', 'ports/installed',
    'rules/expressions', 'rules/random-streams'].map(f => `src/${f}`));
  private static readonly named =
    /(?:^|[;\n}])\s*(?:import|export)\s+(type\s)?((?:[^'";]|\/\/[^\n]*\n)*?)from\s*'(\.[^']+)'/g;
  // What a file's text imports: a type where the whole import is one, or each name in it, or it is import('…').Name.
  static imports(file: string, text: string): Import[] {
    const said = [...text.matchAll(this.named)]
      .map(m => ({ to: this.at(file, m[3]!), type: !!m[1] || this.types(m[2]!) }));
    const named = new Set(said.map(i => i.to));
    const inline = new Set([...text.matchAll(/import\('(\.[^']+)'\)\.[A-Z]/g)].map(m => this.at(file, m[1]!)));
    return [...said, ...Layers.imports(text).map(spec => this.at(file, spec)).filter(to => !named.has(to))
      .map(to => ({ to, type: inline.has(to) }))];
  }
  private static at(file: string, spec: string): string {
    return normalize(join(dirname(file), spec)).replace(/\.tsx?$/, '');
  }
  private static types(names: string): boolean {
    const each = /^\s*\{([\s\S]*)\}\s*$/.exec(names)?.[1]!.split(',').map(n => n.trim()).filter(Boolean);
    return !!each?.length && each.every(n => n.startsWith('type '));
  }
  private static read(file: string): string { return readFileSync(join(Layers.root, file), 'utf8'); }
  private static files(folder: string): string[] {
    return Layers.files(join(Layers.root, folder)).map(f => relative(Layers.root, f)).sort();
  }
  private static found(module: string): string | undefined {
    return [`${module}.ts`, `${module}.tsx`, `${module}/index.ts`].find(f => existsSync(join(Layers.root, f)));
  }
  // The rules, their own folder first, with all they reach.
  static set(): Set<string> {
    const set = new Set(this.files(this.home));
    for (const file of set) {
      for (const { to } of this.imports(file, this.read(file))) {
        const found = to.startsWith('src/') ? this.found(to) : undefined;
        if (found) { set.add(found); }
      }
    }
    return set;
  }
  static beside(set = this.set()): string[] { return [...set].filter(f => !f.startsWith(this.home)).sort(); }
  // The campaign's files that name the rules, each with what it uses of them by more than a type.
  static census(set = this.set()): Record<string, string[]> {
    const modules = new Set([...set].map(f => f.replace(/(\/index)?\.tsx?$/, '')).filter(m => !this.helpers.has(m)));
    return Object.fromEntries(this.files(this.runtime).flatMap(file => {
      const of = this.imports(file, this.read(file)).filter(i => modules.has(i.to.replace(/\/index$/, '')));
      return of.length ? [[file, [...new Set(of.filter(i => !i.type).map(i => i.to))].sort()] as const] : [];
    }));
  }
  static count(census = this.census()): Record<string, number> {
    return { named: Object.keys(census).length, used: Object.values(census).filter(to => to.length).length };
  }
  static main(argv: string[]): void {
    const set = this.set(), census = this.census(set), { named, used } = this.count(census);
    if (argv.includes('--list')) { for (const [f, to] of Object.entries(census)) { console.log(`${f}\t${to.join(' ')}`); } }
    console.log(`the rules: ${set.size} files, ${this.beside(set).length} of them beside ${this.home}`);
    console.log(`the campaign: ${named} of ${this.files(this.runtime).length} files name them, ${used} by more than a type`);
  }
}

if (import.meta.main) { RulesApart.main(process.argv.slice(2)); }
