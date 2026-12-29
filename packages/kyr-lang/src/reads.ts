import type { Change, Predicate, Value, WorldDefinition } from './world-definition';
import { ComputedRelations } from './computed-relations';
import { QueryIndex } from './query-index';
import { Spreading } from './spreading';

type Part = Predicate | Value | Change;

// The relations and measures that predicates, values and changes read or write, through every query they ask: what a
// reading of the world made from them can turn on. Two worlds of one line whose stamps agree on all of these give the
// same reading (see World.version).
export class Reads {
  static names(module: WorldDefinition, parts: readonly (Part | undefined)[]): string[] {
    const names = new Set<string>();
    for (const part of parts) { if (part) { this.visit(part, module, names); } }
    return [...names].sort();
  }
  private static spread(module: WorldDefinition, names: Set<string>) {
    const declared = new Set([...module.relations, ...module.measures, ...module.queries].map(x => x.name));
    for (const name of Spreading.reads) {
      if (declared.has(name)) { this.visit({ kind: 'call', name, args: [] }, module, names); }
    }
  }
  // (What a part reads keyed by the one thing it asks of: KeyedReads.)
  private static visit(part: Part, module: WorldDefinition, names: Set<string>) {
    switch (part.kind) {
      case 'call': {
        if (names.has(part.name)) { return; }
        names.add(part.name);
        // A thing's own die (dice(?room)) is drawn from the watch's die and the watch (see World.die).
        if (part.name === 'dice') { names.add('watch'); }
        // A thing's fortune at a place is drawn from the day's die and the day (see World.fortune).
        if (part.name === 'fortune') { names.add('dayDice'); names.add('day'); }
        // How strong what is let loose is at a place is who gives it off, where, and the ways between (Spreading).
        if (part.name === Spreading.measure) { this.spread(module, names); }
        // Whether something is within an area is where it is (see ComputedRelations): a rule asking it is asked again
        // when the company moves (the Lull's friction F3, LUL-03: never, before).
        if (part.name === 'within') { names.add('at'); }
        // Whether one sees another is what its condition of being seen reads (OR-8041).
        if (part.name === 'sees') { for (const p of ComputedRelations.sights(module)) { this.visit(p, module, names); } }
        const query = QueryIndex.of(module, part.name);
        if (query) { this.visit(query.body, module, names); }
        return;
      }
      case 'not': this.visit(part.value, module, names); return;
      case 'and': case 'or': case 'compare': case 'arith':
        this.visit(part.left, module, names); this.visit(part.right, module, names); return;
      case 'count': this.visit(part.of, module, names); return;
      // A change reads what its guard does (Change.when), as well as writing what it names.
      case 'assert': case 'retract':
        this.visit(part.call, module, names); if (part.when) { this.visit(part.when, module, names); } return;
      case 'set': case 'increase': case 'decrease':
        this.visit(part.call, module, names); this.visit(part.value, module, names);
        if (part.when) { this.visit(part.when, module, names); }
        return;
      default: return;
    }
  }
}
