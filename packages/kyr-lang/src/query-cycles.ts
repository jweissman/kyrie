import { ExpressionWalk } from './expression-walk';
import type { Module } from './module';
import type { Predicate } from './world-definition';

// That no query is defined in terms of itself, by whatever others it reads, in a comparison or a count as anywhere
// (ExpressionWalk). Each query is gone through once for the module, not once more for every query that reads it, and
// each looked up by its name: a story's queries are read among the shared rules' hundreds, each installed module's
// again (OR-7850).
export class QueryCycles {
  private readonly bodies: ReadonlyMap<string, Predicate>;
  private readonly clear = new Set<string>();
  constructor(module: Pick<Module, 'queries'>) { this.bodies = new Map(module.queries.map(q => [q.name, q.body])); }
  refuse(name: string, stack: readonly string[] = []): void {
    if (this.clear.has(name)) { return; }
    if (stack.includes(name)) { throw new Error(`Recursive query ${[...stack, name].join(' -> ')}`); }
    for (const { call, as } of ExpressionWalk.asks(this.bodies.get(name)!)) {
      if (as === 'fact' && this.bodies.has(call.name)) { this.refuse(call.name, [...stack, name]); }
    }
    this.clear.add(name);
  }
}
