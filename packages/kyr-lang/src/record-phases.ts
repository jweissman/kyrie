import type { Module, Predicate } from './module';

// A high-level declaration's phase read by name where its lowered facts would otherwise be (OR-4917): an Objective's
// condition may say `rite(put)`, the riddle `rite` at its phase `put` (asked, and not yet answered), and it is lowered
// to that phase's condition as the declaration's record says it (SemanticRecord.phases), so that no author names the
// flags a form keeps for itself. A record's phases are the company's (party), as an objective is. Lowered as a module
// is made, after its declarations; a call that names no record, or no phase of one, is left as written, for the
// checks to find.
export class RecordPhases {
  static lower(module: Module): Module {
    const records = new Map((module.semantic ?? []).map(r => [r.name, r]));
    if (!records.size) { return module; }
    for (const o of module.objectives ?? []) {
      o.when = this.read(o.when, records);
      if (o.until) { o.until = this.read(o.until, records); }
    }
    return module;
  }
  private static read(p: Predicate, records: Map<string, NonNullable<Module['semantic']>[number]>): Predicate {
    switch (p.kind) {
      case 'call': {
        const phase = p.args.length === 1 ? records.get(p.name)?.phases.find(ph => ph.id === p.args[0]) : undefined;
        return phase ? phase.holds : p;
      }
      case 'not': return { ...p, value: this.read(p.value, records) };
      case 'and': case 'or': return { ...p, left: this.read(p.left, records), right: this.read(p.right, records) };
      default: return p;
    }
  }
}
