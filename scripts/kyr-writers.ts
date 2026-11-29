#!/usr/bin/env bun
// The writers' census (OR-2155; doc/design/direction-2026-11-28-two-kyrs.md: "nothing but an author and the compiler
// reads or writes Kyr text"): the engine's files that write World Kyr as text for the parser to read back (a
// generator's `Relation …`, `Observe … at …`, `  Topic … with …` in a string), by how many declarations each writes,
// and the templates (.kyrt) it fills. A generator should declare its values (ModuleSource), the silver form, not text.
// Held as a ratchet that may only fall (test/small/kyr-writers, test/small/kyr-writers.baseline.json): no new writer,
// no writer writing more. The language's own files (kyr-lang) and the authoring tools that write a module for an
// author to keep (src/cli: kyrie new, the lints' advice) are not the engine's writers. And, beside it, what a new world
// on s0 writes and parses at its start (--start: the parse store set aside, so that every text is read afresh).
//   bun scripts/kyr-writers.ts                the counts, by folder and by the files with most
//   bun scripts/kyr-writers.ts --write        the baseline written again (it may only fall)
//   bun scripts/kyr-writers.ts --lines        and each declaration counted, at its line
//   bun scripts/kyr-writers.ts --start        and the bytes a new world on s0 parses as it begins
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';
import { Glob } from 'bun';
import ts from 'typescript';

export interface Writers { files: Record<string, number>; templates: number }
export class KyrWriters {
  static readonly baseline = 'test/small/kyr-writers.baseline.json';
  static readonly words = ['Relation', 'Measure', 'Rule', 'Topic', 'Place', 'Passage', 'Observe', 'Initially', 'Entity',
    'Person', 'Thing', 'Action', 'Event', 'Discovery', 'Objective', 'Kind', 'Query', 'Exit', 'Item', 'Hazard', 'Promise',
    'Occasion', 'Situation', 'Company', 'Pursuit', 'Route', 'Ending', 'Chapter', 'Milestone', 'During', 'Verb'];
  // A name: words and holes, a hole whatever it holds (`${r.id}`, `${id}_seen`).
  private static readonly name = String.raw`(?:\w|\$\{[^}\x60]*\})+`;
  // A declaration begun in a string: its word, its name, then what follows a name in Kyr: a bracket, a colon or a
  // quote, a hole (its name made in code: `Place ${id} ${q(name)} is room`), or one of the words that follow a name;
  // or a fact a module begins with (`Initially Assert ${z}_across(`, `Initially Set purse(${keeper})`).
  static readonly declaration = new RegExp(String.raw`[\x60'"]\s*(?:(?:${KyrWriters.words.join('|')})\s+`
    + KyrWriters.name
    + String.raw`(?:\s*[(:"\x60]|\s+\$\{|\s+(?:with|at|near|when|is|of|for|between|from|to|beside|within|heard|as)\b)`
    + String.raw`|Initially\s+[A-Z]\w*\s+${KyrWriters.name}\s*\()`, 'g');
  // Not written but said, or looked for: a complaint that names a declaration (`Kind ${spec.id} is like …, which is no
  // kind`), and a text searched for one (`lines.includes(\`Place ${home.id}_u_${r} \`)`, a reader of Kyr text).
  static readonly unwritten = /(?:Error|includes|startsWith|indexOf)\(\s*$/;
  // The Kyr written beside a value for inspection (ModuleSource: a value maker's `kyr`, as its parameter, a const or a
  // property so named), never parsed in play: what the value stands for, not a text the parser reads back.
  static readonly beside = 'kyr';
  // How many declarations a file's text writes as text.
  static found(text: string, file = 'found.ts'): number { return this.counted(text, file).length; }
  // Where each is: those begun in a string literal, read as the TypeScript compiler reads the file (a declaration
  // named in a comment is no writer's), that are not Kyr beside a value.
  static counted(text: string, file = 'found.ts'): number[] {
    const source = ts.createSourceFile(file, text, ts.ScriptTarget.Latest, true);
    const literals = this.literals(source);
    return [...text.matchAll(this.declaration)].map(m => m.index).filter(at => {
      if (this.unwritten.test(text.slice(Math.max(0, at - 40), at))) { return false; }
      const literal = literals.starts.get(at);
      if (literal) { return !this.isBeside(literal); }
      return literals.ranges.some(([from, to]) => at > from && at < to);
    });
  }
  private static literals(source: ts.SourceFile): { starts: Map<number, ts.Node>; ranges: [number, number][] } {
    const found = { starts: new Map<number, ts.Node>(), ranges: [] as [number, number][] };
    this.visit(source, source, found);
    return found;
  }
  private static visit(node: ts.Node, source: ts.SourceFile,
    found: { starts: Map<number, ts.Node>; ranges: [number, number][] }): void {
    if (ts.isStringLiteral(node) || ts.isNoSubstitutionTemplateLiteral(node) || ts.isTemplateExpression(node)) {
      found.starts.set(node.getStart(source), node);
      found.ranges.push([node.getStart(source), node.getEnd()]);
    }
    ts.forEachChild(node, child => { this.visit(child, source, found); });
  }
  // Whether a literal is the Kyr beside a value: what it makes (joined, trimmed, chosen, put in a list or another
  // string) is given as a value maker's kyr, or held in a const or a property of that name.
  private static isBeside(literal: ts.Node): boolean {
    let node = literal;
    for (let parent = node.parent; parent; node = parent, parent = parent.parent) {
      if (ts.isVariableDeclaration(parent) || ts.isPropertyAssignment(parent)) {
        return ts.isIdentifier(parent.name) && parent.name.text === this.beside;
      }
      if (ts.isCallExpression(parent) && parent.expression !== node) {
        return this.parameter(parent, parent.arguments.indexOf(node as ts.Expression)) === this.beside;
      }
      if (!this.composes(parent)) { return false; }
    }
    return false;
  }
  // What a string is carried through on its way to where it is given.
  private static composes(node: ts.Node): boolean {
    return ts.isBinaryExpression(node) || ts.isParenthesizedExpression(node) || ts.isConditionalExpression(node)
      || ts.isArrayLiteralExpression(node) || ts.isSpreadElement(node) || ts.isTemplateSpan(node)
      || ts.isTemplateExpression(node) || ts.isPropertyAccessExpression(node) || ts.isCallExpression(node)
      || ts.isAsExpression(node);
  }
  // The name of a call's parameter at an index: of a method of ModuleSource, or of the class the call is made in.
  private static parameter(call: ts.CallExpression, index: number): string | undefined {
    const callee = call.expression;
    if (!ts.isPropertyAccessExpression(callee) || index < 0) { return undefined; }
    const owner = callee.expression.getText(), within = this.enclosing(call);
    const methods = owner === 'ModuleSource' ? this.moduleSource()
      : owner === 'this' || owner === within?.name?.text ? within : undefined;
    const declared = methods?.members.find(m => ts.isMethodDeclaration(m) && m.name.getText() === callee.name.text);
    const parameter = declared && ts.isMethodDeclaration(declared) ? declared.parameters[index] : undefined;
    return parameter && ts.isIdentifier(parameter.name) ? parameter.name.text : undefined;
  }
  private static enclosing(node: ts.Node): ts.ClassDeclaration | undefined {
    for (let at = node.parent; at; at = at.parent) { if (ts.isClassDeclaration(at)) { return at; } }
    return undefined;
  }
  private static made?: ts.ClassDeclaration;
  private static moduleSource(): ts.ClassDeclaration {
    const file = 'packages/kyr-lang/src/module-source.ts';
    this.made ??= ts.createSourceFile(file, readFileSync(file, 'utf8'), ts.ScriptTarget.Latest, true).statements
      .find((s): s is ts.ClassDeclaration => ts.isClassDeclaration(s) && s.name?.text === 'ModuleSource');
    return this.made!;
  }
  static census(root = '.'): Writers {
    const files: Record<string, number> = {};
    for (const f of [...new Glob('src/**/*.ts').scanSync(root)].sort()) {
      if (f.startsWith('src/cli/')) { continue; }
      const text = readFileSync(`${root}/${f}`, 'utf8');
      const n = text.search(this.declaration) >= 0 ? this.found(text, f) : 0;
      if (n) { files[f] = n; }
    }
    return { files, templates: [...new Glob('data/**/*.kyrt').scanSync(root)].length };
  }
  // Each declaration a file writes as text, at its line.
  static lines(file: string): string[] {
    const text = readFileSync(file, 'utf8');
    return this.counted(text, file).map(at => `${file}:${text.slice(0, at).split('\n').length}: `
      + text.slice(at, at + 100).split('\n')[0]);
  }
  private static async started(): Promise<string> {
    const { ParseCache } = await import('kyr-lang');
    const { Costs } = await import('../src/costs');
    const { PlayTool } = await import('../src/cli/play-tool');
    ParseCache.store = undefined;
    const mark = Costs.mark(), t0 = performance.now();
    await PlayTool.start(PlayTool.parse(['--world', 's0', '--as', 'human/warrior/Wenna']));
    const parse = Costs.since(mark).parse;
    return `a new world on s0: ${parse?.n ?? 0} texts parsed, ${Math.round((parse?.bytes ?? 0) / 1024)} KB, `
      + `${Math.round(parse?.ms ?? 0)} ms, the start ${Math.round(performance.now() - t0)} ms`;
  }
  static async main(args: string[]): Promise<number> {
    const now = this.census();
    if (args.includes('--write')) { writeFileSync(this.baseline, `${JSON.stringify(now, null, 1)}\n`); }
    const by = new Map<string, number>();
    for (const f of Object.keys(now.files)) { by.set(dirname(f), (by.get(dirname(f)) ?? 0) + 1); }
    const all = Object.values(now.files).reduce((a, b) => a + b, 0);
    console.log(`${Object.keys(now.files).length} files write ${all} declarations as text; ${now.templates} templates`);
    for (const [dir, n] of [...by].sort((a, b) => b[1] - a[1])) { console.log(`  ${String(n).padStart(3)} in ${dir}`); }
    for (const [f, n] of Object.entries(now.files).sort((a, b) => b[1] - a[1]).slice(0, 12)) {
      console.log(`  ${String(n).padStart(4)}  ${f}`);
    }
    if (args.includes('--lines')) { for (const f of Object.keys(now.files)) { console.log(this.lines(f).join('\n')); } }
    if (args.includes('--start')) { console.log(await this.started()); }
    return 0;
  }
}
if (import.meta.main) { process.exitCode = await KyrWriters.main(process.argv.slice(2)); }
