import type { Change, Predicate, Query, Value, WorldDefinition } from './world-definition';
import { ComputedRelations } from './computed-relations';

type Part = Predicate | Value | Change;

// The relations and measures that predicates, values and changes read or write, through every query they ask: what a
// reading of the world made from them can turn on. Two worlds of one line whose stamps agree on all of these give the
// same reading (see World.version).
export class Reads {
  // A module's queries by name, made once a module (every rule's reads had made the map again: OR-145).
  private static readonly byName = new WeakMap<WorldDefinition, Map<string, Query>>();
  static names(module: WorldDefinition, parts: readonly (Part | undefined)[]): string[] {
    const queries = this.queries(module), names = new Set<string>();
    for (const part of parts) { if (part) { this.visit(part, { module, queries }, names); } }
    return [...names].sort();
  }
  private static queries(module: WorldDefinition): Map<string, Query> {
    let queries = this.byName.get(module);
    if (!queries) { queries = new Map(module.queries.map(q => [q.name, q])); this.byName.set(module, queries); }
    return queries;
  }
  // (What a part reads keyed by the one thing it asks of: KeyedReads.)
  private static visit(part: Part, at: { module: WorldDefinition; queries: Map<string, Query> }, names: Set<string>) {
    switch (part.kind) {
      case 'call': {
        if (names.has(part.name)) { return; }
        names.add(part.name);
        // A thing's own die (dice(?room)) is drawn from the watch's die and the watch (see World.die).
        if (part.name === 'dice') { names.add('watch'); }
        // A thing's fortune at a place is drawn from the day's die and the day (see World.fortune).
        if (part.name === 'fortune') { names.add('dayDice'); names.add('day'); }
        // Whether something is within an area is where it is (see ComputedRelations): a rule asking it is asked again
        // when the company moves (the Lull's friction F3, LUL-03: never, before).
        if (part.name === 'within') { names.add('at'); }
        // Whether one sees another is what its condition of being seen reads (OR-8041).
        if (part.name === 'sees') { for (const p of ComputedRelations.sights(at.module)) { this.visit(p, at, names); } }
        const query = at.queries.get(part.name);
        if (query) { this.visit(query.body, at, names); }
        return;
      }
      case 'not': this.visit(part.value, at, names); return;
      case 'and': case 'or': case 'compare': case 'arith':
        this.visit(part.left, at, names); this.visit(part.right, at, names); return;
      case 'count': this.visit(part.of, at, names); return;
      // A change reads what its guard does (Change.when), as well as writing what it names.
      case 'assert': case 'retract':
        this.visit(part.call, at, names); if (part.when) { this.visit(part.when, at, names); } return;
      case 'set': case 'increase': case 'decrease':
        this.visit(part.call, at, names); this.visit(part.value, at, names);
        if (part.when) { this.visit(part.when, at, names); }
        return;
      default: return;
    }
  }
}
