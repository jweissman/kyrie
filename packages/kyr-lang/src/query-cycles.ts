import type { Module, Predicate } from './module';

// That no query is defined in terms of itself, by whatever others it reads. Each query is gone through once for the
// module, not once more for every query that reads it, and each looked up by its name: a story's queries are read among
// the shared rules' hundreds, each installed module's again (OR-7850).
export class QueryCycles {
  private readonly bodies: ReadonlyMap<string, Predicate>;
  private readonly clear = new Set<string>();
  constructor(module: Pick<Module, 'queries'>) { this.bodies = new Map(module.queries.map(q => [q.name, q.body])); }
  refuse(name: string, stack: readonly string[] = []): void {
    if (this.clear.has(name)) { return; }
    if (stack.includes(name)) { throw new Error(`Recursive query ${[...stack, name].join(' -> ')}`); }
    for (const read of this.reads(this.bodies.get(name)!)) {
      if (this.bodies.has(read)) { this.refuse(read, [...stack, name]); }
    }
    this.clear.add(name);
  }
  private reads(predicate: Predicate): string[] {
    switch (predicate.kind) {
      case 'call': return [predicate.name];
      case 'not': return this.reads(predicate.value);
      case 'and': case 'or': return [...this.reads(predicate.left), ...this.reads(predicate.right)];
      default: return [];
    }
  }
}
