import type * as ohm from 'ohm-js';
import type { Module } from './module';
import table from './kyr-coverage.json';
import { ModuleActions } from './module-actions';
import { ModuleGrammar } from './module-grammar';

// Who executes a field of the language's silver
// (packages/kyr-lang/doc/design/ground-up-kyr.md (archived: docs-prune-2026-12-28), §2.5 and Phase 0):
// - reference: the reference interpreter (KyrInterpreter) runs it;
// - lowered: it is made into other declarations as the module is read, which are what anything runs;
// - projection: words or a label a page shows, which nothing need execute;
// - host-only: the production host runs it, the reference does not;
// - tooling: tools alone read it (the writer, the symbol table), never play;
// - unimplemented: it parses and checks and nothing executes it, which only a filed row may excuse.
export type Tier = 'reference' | 'lowered' | 'projection' | 'host-only' | 'tooling' | 'unimplemented';
// by: the files that execute it (each names the field: test/small/kyr-coverage), from the repository's root; row: the
// register's row owning an unimplemented one.
export interface Coverage { tier: Tier; by: string[]; row?: string; note?: string }
// What the reference did not execute of a module, as check and run both say it.
export interface Uncovered { field: string; coverage?: Coverage; times: number }

// The machine-readable statement of what executes each field of each declaration form (kyr-coverage.json), and the walk
// that finds which of them a module sets. A field no entry names is uncovered: the gate (test/small/kyr-coverage, and
// `bin/kyrie lint`'s coverage) fails on it, so that no form can be accepted and silently mean nothing.
export class KyrCoverage {
  static readonly table = table as Record<string, Record<string, Coverage>>;
  static of(field: string): Coverage | undefined {
    const [form, name] = field.split('.');
    return Object.hasOwn(this.table, form!) && Object.hasOwn(this.table[form!]!, name!) ? this.table[form!]![name!]
      : undefined;
  }
  // Each Form.field a module sets (a value that says something: not absent, false, zero, empty), and how many times.
  static used(module: Module): Map<string, number> {
    const used = new Map<string, number>();
    this.note(used, 'Module', [module]);
    this.note(used, 'Change', [...module.initial, ...module.actions.flatMap(a => [...a.success, ...a.failure]),
      ...(module.rules ?? []).flatMap(r => r.effects), ...(module.verbs ?? []).map(v => v.lowering)]);
    const each: [string, readonly (object | undefined)[] | undefined][] = [['Operator', module.actions],
      ['WorldRule', module.rules], ['Entity', module.entities], ['PlaceDefinition', module.entities.map(e => e.space)],
      ['ExitDefinition', module.entities.map(e => e.exit)], ['VerbDeclaration', module.verbs],
      ['Observation', module.observations], ['Objective', module.objectives], ['Person', module.people],
      ['Pursuit', module.pursuits], ['Signature', [...module.relations, ...module.measures]], ['Query', module.queries],
      ['StagingSpec', module.stagings], ['CompanyDeclaration', [module.company]]];
    for (const [form, list] of each) { this.note(used, form, list ?? []); }
    return used;
  }
  private static note(used: Map<string, number>, form: string, os: readonly (object | undefined)[]) {
    for (const [k, v] of os.flatMap(o => Object.entries(o ?? {}))) {
      if (this.said(v)) { used.set(`${form}.${k}`, (used.get(`${form}.${k}`) ?? 0) + 1); }
    }
  }
  // What a module sets that the reference does not execute: the host's alone, unimplemented, or named by no entry.
  static unexecuted(module: Module): Uncovered[] {
    return [...this.used(module)].map(([field, times]) => ({ field, times, coverage: this.of(field) }))
      .filter(u => !u.coverage || u.coverage.tier === 'host-only' || u.coverage.tier === 'unimplemented');
  }
  // The same, said: a line for the host's, one for what nothing executes, one for what no entry names.
  static notes(module: Module): string[] {
    const un = this.unexecuted(module), host = un.filter(u => u.coverage?.tier === 'host-only');
    const none = un.filter(u => u.coverage?.tier === 'unimplemented'), unknown = un.filter(u => !u.coverage);
    return [...host.length ? [`not executed by the reference, the host's: ${host.map(u => u.field).join(', ')}`] : [],
      ...none.length ? [`executed by nothing: ${none.map(u => `${u.field} (${u.coverage!.row ?? 'no row'})`).join(', ')}`]
        : [],
      ...unknown.length ? [`not covered: ${unknown.map(u => u.field).join(', ')}`] : []];
  }
  // Each part of a declaration the parser is handed and lets fall (an action's parameter written `_x`) that is not a
  // keyword or punctuation, nor a choice of keywords (Race or Ancestry): authored words that would mean nothing. As
  // `Rule.Part`, from the grammar the parser reads with.
  static dropped(): string[] {
    const rules = ModuleGrammar.grammar.rules as Record<string, { body: ohm.PExpr } | undefined>;
    return Object.entries(ModuleActions.of(ModuleGrammar) as Record<string, (...a: unknown[]) => unknown>)
      .filter(([name]) => /^[A-Z]/.test(name)).flatMap(([name, action]) => {
        const body = (rules[name] ?? rules[name.split('_')[0]!])?.body;
        const parts = body?.constructor.name === 'Seq' ? (body as unknown as { factors: ohm.PExpr[] }).factors : [body];
        const names = /^[^(]*\(([^)]*)\)/.exec(action.toString())?.[1]?.split(',').map(p => p.trim()) ?? [];
        return names.length !== parts.length ? [] : names.flatMap((p, i) => p.startsWith('_') && !this.words(parts[i]!)
          ? [`${name}.${KyrCoverage.part(parts[i]!)}`] : []);
      });
  }
  // A required word: a terminal, a keyword rule (kwIf), a choice of them, a sequence of them and lookaheads. An
  // optional one is not: written or not, it would change nothing.
  private static words(e: ohm.PExpr): boolean {
    const x = e as unknown as { terms?: ohm.PExpr[]; factors?: ohm.PExpr[]; ruleName?: string };
    switch (e.constructor.name) {
      case 'Terminal': case 'Not': case 'Lookahead': return true;
      case 'Alt': return x.terms!.every(t => this.words(t));
      case 'Seq': return x.factors!.every(t => this.words(t));
      case 'Apply': return x.ruleName!.startsWith('kw');
      default: return false;
    }
  }
  private static part(e: ohm.PExpr): string {
    const inner = (e as unknown as { expr?: ohm.PExpr; ruleName?: string });
    return inner.ruleName ?? (inner.expr ? this.part(inner.expr) : e.constructor.name);
  }
  private static said(v: unknown): boolean {
    return v !== undefined && v !== false && v !== 0 && v !== '' && !(Array.isArray(v) && !v.length)
      && !(typeof v === 'object' && v !== null && !Array.isArray(v) && !Object.keys(v).length);
  }
}
