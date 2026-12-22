#!/usr/bin/env bun
// The language's contract (OR-10369): what the package's entry (src/index.ts) exports, each by its kind and what of it
// a caller may name (a class's public members, an interface's fields, a type's alternatives as written), kept in
// exports.json at the version that holds it, in three sections: what is the world's (its facts and measures, the
// predicates asked of them, changes, deltas, stamps and slots: nothing in it needs Kyr's syntax or its declarations),
// what is the language's (which may stand on the world), and the few that are both, each with why.
// test/public-exports fails while the two differ, so that a change to the surface is one meant: the version raised, a
// line of CHANGELOG.md saying what changed, and this run with --write, which refuses without them. A field's or a
// signature's type is not kept here: every use of it is typechecked.
//   bun packages/kyr-lang/scripts/public-exports.ts            what differs from the kept contract
//   bun packages/kyr-lang/scripts/public-exports.ts --write    the contract kept, at the version package.json says; a
//     new name is said to be the world's or the language's: --world=Name,Name --language=Name
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import ts from 'typescript';

type Surface = Record<string, string>;
export interface Contract { version: string; world: Surface; language: Surface;
  both: Record<string, { is: string; why: string }> }
type Named = ts.Statement & { name?: ts.Identifier };
export class PublicExports {
  static readonly root = join(import.meta.dir, '..');
  // Each export of the entry, found by its name in the file the entry takes it from.
  static now(root = this.root): Surface {
    const out: [string, string][] = [];
    for (const line of this.source(root, 'index').statements) {
      if (!ts.isExportDeclaration(line) || !line.exportClause || !ts.isNamedExports(line.exportClause)) {
        throw new Error(`the entry names each export: ${line.getText()}`);
      }
      const file = this.source(root, (line.moduleSpecifier as ts.StringLiteral).text);
      for (const { name } of line.exportClause.elements) { out.push([name.text, this.said(file, name.text)]); }
    }
    return Object.fromEntries(out.sort(([a], [b]) => a < b ? -1 : 1));
  }
  private static source(root: string, name: string): ts.SourceFile {
    const file = join(root, 'src', `${name}.ts`);
    return ts.createSourceFile(file, readFileSync(file, 'utf8'), ts.ScriptTarget.Latest, true);
  }
  private static said(file: ts.SourceFile, name: string): string {
    for (const s of file.statements) {
      if (ts.isVariableStatement(s) && s.declarationList.declarations.some(d => d.name.getText() === name)) {
        return 'const';
      }
      if ((s as Named).name?.text !== name) { continue; }
      if (ts.isClassDeclaration(s)) { return `class ${this.members(s.members)}`; }
      if (ts.isInterfaceDeclaration(s)) {
        const base = s.heritageClauses?.map(h => `${this.plain(h)} `).join('') ?? '';
        return `interface ${base}${this.members(s.members)}`;
      }
      if (ts.isTypeAliasDeclaration(s)) { return `type ${this.plain(s.type)}`; }
      return 'function';
    }
    throw new Error(`${name} is exported by the entry and not declared in ${file.fileName}`);
  }
  // A declaration's public members by name, in name order: `static` said, and a field that may be left out by its `?`.
  private static members(of: ts.NodeArray<ts.ClassElement | ts.TypeElement>): string {
    const names = of.filter(m => m.name && !ts.isPrivateIdentifier(m.name)
      && !this.has(m, ts.SyntaxKind.PrivateKeyword)).map(m => `${this.has(m, ts.SyntaxKind.StaticKeyword) ? 'static ' : ''}${m.name!.getText()}${
        'questionToken' in m && m.questionToken ? '?' : ''}`);
    const made = of.find(ts.isConstructorDeclaration);
    const fields = made?.parameters.filter(p => p.modifiers?.length && !this.has(p, ts.SyntaxKind.PrivateKeyword))
      .map(p => p.name.getText()) ?? [];
    return `{ ${[...new Set([...names, ...fields])].sort().join(', ')} }`;
  }
  private static has(node: ts.Node, kind: ts.SyntaxKind): boolean {
    return !!(ts.canHaveModifiers(node) && ts.getModifiers(node)?.some(m => m.kind === kind));
  }
  // As written, without its comments and on one line.
  private static plain(node: ts.Node): string {
    const printer = ts.createPrinter({ removeComments: true });
    return printer.printNode(ts.EmitHint.Unspecified, node, node.getSourceFile()).replace(/\s+/g, ' ');
  }
  static kept(root = this.root): Contract {
    return JSON.parse(readFileSync(join(root, 'exports.json'), 'utf8')) as Contract;
  }
  // The kept exports, whichever section each is in.
  static all(kept: Contract): Surface {
    const both = Object.entries(kept.both).map(([name, { is }]) => [name, is] as const);
    return { ...kept.world, ...kept.language, ...Object.fromEntries(both) };
  }
  // Today's exports in the kept sections, a new name in the one said of it; the names nothing is said of.
  static parted(kept: Contract, now: Surface, said: { world: string[]; language: string[] }):
  { parts: Omit<Contract, 'version'>; unsaid: string[] } {
    const parts: Omit<Contract, 'version'> = { world: {}, language: {}, both: {} }, unsaid: string[] = [];
    for (const [name, is] of Object.entries(now)) {
      if (said.world.includes(name)) { parts.world[name] = is; }
      else if (said.language.includes(name)) { parts.language[name] = is; }
      else if (name in kept.both) { parts.both[name] = { is, why: kept.both[name]!.why }; }
      else if (name in kept.world) { parts.world[name] = is; }
      else if (name in kept.language) { parts.language[name] = is; }
      else { unsaid.push(name); }
    }
    return { parts, unsaid };
  }
  static version(root = this.root): string {
    return (JSON.parse(readFileSync(join(root, 'package.json'), 'utf8')) as { version: string }).version;
  }
  // The changelog's lines, newest first, each by its version (`- 0.2.0: …`).
  static changelog(root = this.root): string[] {
    return [...readFileSync(join(root, 'CHANGELOG.md'), 'utf8').matchAll(/^- (\d+\.\d+\.\d+): \S/gm)].map(m => m[1]!);
  }
  // What was taken away or changed, which may break a caller, and what was only added, which cannot: an export, a
  // class's member, or a field that may be left out.
  static differ(kept: Surface, now: Surface): { broken: string[]; added: string[] } {
    const names = [...new Set([...Object.keys(kept), ...Object.keys(now)])].sort().filter(n => kept[n] !== now[n]);
    const added = names.filter(n => !(n in kept) || (n in now && this.grown(kept[n]!, now[n]!)));
    return { added, broken: names.filter(n => !added.includes(n)) };
  }
  private static grown(was: string, is: string): boolean {
    const [a, b] = [was, is].map(s => /^((?:class|interface) .*?)\{ (.*) \}$/.exec(s));
    if (!a || !b || a[1] !== b[1]) { return false; }
    const [old, now] = [a[2]!, b[2]!].map(s => s.split(', ')) as [string[], string[]];
    return old.every(m => now.includes(m))
      && now.every(m => old.includes(m) || was.startsWith('class') || m.endsWith('?'));
  }
  // Why the contract may not be kept at a version, if it may not: a surface that changed is a new version's, a minor
  // one where something was taken away or changed (0.x: a minor may break), with its line in the changelog.
  static refused(kept: Contract, now: Surface, version: string, changelog: string[]): string | undefined {
    const { broken, added } = this.differ(this.all(kept), now);
    if (!broken.length && !added.length) { return undefined; }
    const [was, is] = [kept.version, version].map(v => v.split('.').map(Number)) as [number[], number[]];
    const minor = is[0]! - was[0]! || is[1]! - was[1]!, raised = minor || is[2]! - was[2]!;
    if (raised <= 0 || (broken.length && minor <= 0)) {
      return `raise the version past ${kept.version} in package.json${
        broken.length ? ' (a minor: something changed)' : ''}`;
    }
    return changelog[0] === version ? undefined : `say what changed in CHANGELOG.md, first, as "- ${version}: …"`;
  }
  static main(args: string[]): number {
    const kept = this.kept(), was = this.all(kept), now = this.now(), { broken, added } = this.differ(was, now);
    for (const [how, names] of [['added', added], ['changed', broken]] as const) {
      for (const n of names) { console.log(`${how} ${n}\n  was ${was[n] ?? 'none'}\n  is ${now[n] ?? 'none'}`); }
    }
    if (!args.includes('--write')) { return broken.length || added.length ? 1 : 0; }
    const [world, language] = ['--world=', '--language='].map(flag =>
      args.filter(a => a.startsWith(flag)).flatMap(a => a.slice(flag.length).split(','))) as [string[], string[]];
    const version = this.version(), { parts, unsaid } = this.parted(kept, now, { world, language });
    const why = this.refused(kept, now, version, this.changelog())
      ?? (unsaid.length ? `say whose each new name is, --world= or --language=: ${unsaid.join(', ')}` : undefined);
    if (why) { console.error(`the contract is not kept: ${why}`); return 1; }
    writeFileSync(join(this.root, 'exports.json'), `${JSON.stringify({ version, ...parts }, null, 1)}\n`);
    const counts = Object.entries(parts).map(([part, names]) => `${part} ${Object.keys(names).length}`);
    console.log(`the contract kept at ${version}: ${counts.join(', ')}`);
    return 0;
  }
}
if (import.meta.main) { process.exitCode = PublicExports.main(process.argv.slice(2)); }
