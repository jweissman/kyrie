import type { Call, Change, Module, Predicate, Value } from 'kyr-lang';

// A module's logic as units the census reads (packages/kyr-lang/doc/reviews/2026-12-01-corpus-anatomy.md): each act,
// topic, rule, observation and objective, with the condition it is read under, the changes it makes, the line it is
// written at and whether the language's lowering made it (a Thing's change, a Person's acts, a once rule's latch)
// rather than its author.
export type UnitKind = 'topic' | 'action' | 'rule' | 'observation' | 'objective';
export interface Unit {
  kind: UnitKind; id: string; line: number; lowered: boolean; guard: Predicate; writes: Change[]; says: number;
  params: string[]; place?: string;
}
// A call read by a condition: negated under a not; compared, with the operator and the other side's number.
export interface Read { call: Call; negated: boolean; compare?: { op: string; against?: number } }
export class Units {
  static of(module: Module): Unit[] {
    const where = this.where(module), units: Unit[] = [];
    const at = this.at.bind(this, where);
    for (const a of module.actions) {
      const told = (a.told ?? []).reduce((n, t) => n + t.text.length, 0);
      units.push({ kind: a.topic ? 'topic' : 'action', id: a.id, ...at('act', a.id), guard: a.requires,
        writes: [...a.success, ...a.failure], says: a.description.length + (a.report?.length ?? 0) + told,
        params: (a.parameters ?? []).map(p => p.name) });
    }
    for (const r of module.rules ?? []) {
      units.push({ kind: 'rule', id: r.id, ...at('rule', r.id), guard: r.when, writes: r.effects,
        says: r.say?.length ?? 0, params: [], ...r.place ? { place: r.place } : {} });
    }
    for (const o of module.observations ?? []) {
      units.push({ kind: 'observation', id: o.id, ...at('observation', o.id), guard: o.when, writes: [],
        says: o.text.length, params: [], place: o.place });
    }
    for (const o of module.objectives ?? []) {
      units.push({ kind: 'objective', id: o.id, ...at('objective', o.id), guard: o.when, writes: [],
        says: o.text.length, params: [] });
    }
    return units;
  }
  private static at(where: Map<string, { line: number; lowered: boolean }>, ns: string, id: string) {
    return where.get(`${ns}:${id}`) ?? { line: 0, lowered: false };
  }
  private static where(module: Module): Map<string, { line: number; lowered: boolean }> {
    const sites = module.sites, out = new Map<string, { line: number; lowered: boolean }>();
    for (const d of sites?.declared ?? []) {
      out.set(`${d.namespace}:${d.name}`, { line: sites!.spans[d.span]?.line ?? 0, lowered: d.lowered });
    }
    return out;
  }
  // Every call a condition reads, with whether it is negated and what it is compared against.
  static reads(p: Predicate | Value | undefined, into: Read[] = [], negated = false): Read[] {
    if (!p) { return into; }
    switch (p.kind) {
      case 'call': into.push({ call: p, negated }); break;
      case 'not': this.reads(p.value, into, !negated); break;
      case 'and': case 'or': this.reads(p.left, into, negated); this.reads(p.right, into, negated); break;
      case 'compare': this.compared(p, into, negated); break;
      case 'arith': this.reads(p.left, into, negated); this.reads(p.right, into, negated); break;
      case 'count': this.reads(p.of, into, negated); break;
      default: break;
    }
    return into;
  }
  private static compared(p: Extract<Predicate, { kind: 'compare' }>, into: Read[], negated: boolean): void {
    for (const [side, other] of [[p.left, p.right], [p.right, p.left]] as const) {
      const against = other.kind === 'number' ? other.value : undefined;
      if (side.kind === 'call') { into.push({ call: side, negated, compare: { op: p.operator, against } }); } else {
        this.reads(side, into, negated);
      }
    }
  }
  // The conjuncts of a condition at its top (a and b and c), as written.
  static conjuncts(p: Predicate): Predicate[] {
    return p.kind === 'and' ? [...this.conjuncts(p.left), ...this.conjuncts(p.right)] : [p];
  }
  // Every call named anywhere in a module, read or written: a walk of the whole tree (any field a form may keep a
  // condition in), a change's call counted as written, its value and guard as read.
  static names(module: Module): { read: Set<string>; written: Set<string> } {
    const read = new Set<string>(), written = new Set<string>();
    this.walk(module, read, written);
    for (const c of module.initial) { written.add(c.call.name); }
    return { read, written };
  }
  private static walk(v: unknown, read: Set<string>, written: Set<string>): void {
    if (Array.isArray(v)) { for (const x of v) { this.walk(x, read, written); } return; }
    if (!v || typeof v !== 'object') { return; }
    const o = v as Record<string, unknown>;
    if (['assert', 'retract', 'set', 'increase', 'decrease'].includes(o.kind as string) && o.call) {
      written.add((o.call as Call).name); this.walk(o.value, read, written); this.walk(o.when, read, written); return;
    }
    if (o.kind === 'call' && typeof o.name === 'string') { read.add(o.name); }
    for (const [k, x] of Object.entries(o)) {
      if (k !== 'sites' && k !== 'semantic' && k !== 'initial') { this.walk(x, read, written); }
    }
  }
}
