import type { Change, Module, Predicate, Call } from 'kyr-lang';

export interface DeltaStage {
  ms: number;
  allocations: number;
}

export interface DeltaMeasurements {
  facts: number;
  changedTuples: number;
  predicateEvaluations: number;
  candidateBindings: number;
  ruleInstancesChecked: number;
  ruleInstancesFired: number;
  stages: Record<'compile' | 'update' | 'solve', DeltaStage>;
}

export interface RuleInstance { predicate: Predicate; binding: Record<string, string>; id: string }

export class DeltaEvaluator {
  private readonly facts = new Map<string, Set<string>>();
  private readonly tuples = new Map<string, string[]>();
  private readonly measurements: DeltaMeasurements = {
    facts: 0, changedTuples: 0, predicateEvaluations: 0, candidateBindings: 0,
    ruleInstancesChecked: 0, ruleInstancesFired: 0,
    stages: { compile: { ms: 0, allocations: 0 }, update: { ms: 0, allocations: 0 }, solve: { ms: 0, allocations: 0 } },
  };

  constructor(readonly module: Module, initial: readonly Call[] = []) {
    this.compile([initial]);
    for (const call of initial) { this.add(call); }
  }

  static tuple(call: Call): string { return JSON.stringify([call.name, ...call.args]); }

  static bindings(call: Call, binding: Record<string, string>): Record<string, string> {
    const out = { ...binding };
    for (let i = 0; i < call.args.length; i++) {
      const arg = call.args[i]!;
      if (arg.startsWith('?')) { out[arg] = out[arg] ?? arg; }
    }
    return out;
  }

  get stats(): DeltaMeasurements {
    return {
      ...this.measurements,
      facts: [...this.facts.values()].reduce((n, rows) => n + rows.size, 0),
      stages: {
        compile: { ...this.measurements.stages.compile },
        update: { ...this.measurements.stages.update },
        solve: { ...this.measurements.stages.solve },
      },
    };
  }

  private compile(chunks: readonly (readonly Call[])[]): void {
    const began = performance.now();
    let allocations = 0;
    for (const chunk of chunks) {
      for (const call of chunk) {
        allocations++;
        const key = this.tuples.get(call.name) ?? [];
        key.push(DeltaEvaluator.tuple(call));
        this.tuples.set(call.name, [...new Set(key)]);
        allocations++;
      }
    }
    this.measurements.stages.compile = { ms: performance.now() - began, allocations };
  }

  private add(call: Call): void {
    const key = DeltaEvaluator.tuple(call);
    const rows = this.facts.get(call.name) ?? new Set<string>();
    if (!rows.has(key)) { rows.add(key); this.facts.set(call.name, rows); }
  }

  private remove(call: Call): void {
    const key = DeltaEvaluator.tuple(call);
    const rows = this.facts.get(call.name);
    rows?.delete(key);
  }

  apply(changes: readonly Change[]): void {
    const began = performance.now();
    let allocations = 0;
    for (const change of changes) {
      if (change.kind === 'assert') { this.add(change.call); }
      if (change.kind === 'retract') { this.remove(change.call); }
      if (change.kind === 'set' || change.kind === 'increase' || change.kind === 'decrease') {
        allocations++;
        this.add(change.call);
      }
      this.measurements.changedTuples++;
    }
    this.measurements.facts = [...this.facts.values()].reduce((n, rows) => n + rows.size, 0);
    this.measurements.stages.update = { ms: performance.now() - began, allocations };
  }

  private call(call: Call, bindings: Record<string, string>): Record<string, string>[] {
    const rows = this.facts.get(call.name) ?? new Set<string>();
    const out: Record<string, string>[] = [];
    for (const key of rows) {
      const tuple = JSON.parse(key) as string[];
      const next = { ...bindings };
      let matches = true;
      for (let i = 0; i < call.args.length; i++) {
        const arg = call.args[i]!, value = tuple[i + 1]!;
        if (arg.startsWith('?')) { if (next[arg] !== undefined && next[arg] !== value) { matches = false; break; } next[arg] = value; }
        else if (arg !== value) { matches = false; break; }
      }
      this.measurements.candidateBindings++;
      this.measurements.predicateEvaluations++;
      if (matches) { out.push(next); }
    }
    return out;
  }

  solve(predicate: Predicate, bindings: Record<string, string> = {}): Record<string, string>[] {
    const began = performance.now();
    const out = this.solvePredicate(predicate, bindings);
    this.measurements.stages.solve = { ms: performance.now() - began, allocations: out.length };
    return out;
  }

  private solvePredicate(predicate: Predicate, bindings: Record<string, string>): Record<string, string>[] {
    if (predicate.kind === 'boolean') { return predicate.value ? [bindings] : []; }
    if (predicate.kind === 'call') { return this.call(predicate, bindings); }
    if (predicate.kind === 'not') { return this.solvePredicate(predicate.value, bindings).length ? [] : [bindings]; }
    if (predicate.kind === 'and') {
      const left = this.solvePredicate(predicate.left, bindings);
      return left.flatMap(binding => this.solvePredicate(predicate.right, binding));
    }
    if (predicate.kind === 'or') { return [...this.solvePredicate(predicate.left, bindings), ...this.solvePredicate(predicate.right, bindings)]; }
    return [];
  }

  rules(rules: readonly RuleInstance[]): string[] {
    const fired: string[] = [];
    for (const rule of rules) {
      this.measurements.ruleInstancesChecked++;
      if (this.solvePredicate(rule.predicate, rule.binding).length) {
        this.measurements.ruleInstancesFired++;
        fired.push(rule.id);
      }
    }
    return fired;
  }
}
