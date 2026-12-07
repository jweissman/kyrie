import type { Call, Change, Module, Predicate, Value } from 'kyr-lang';
import type { Where } from './idioms';
import { Units, type Unit } from './units';

// Near-duplicate logic across owners (packages/kyr-lang/doc/reviews/2026-12-01-corpus-anatomy.md, cut 4): each unit
// written by hand reduced to its shape (its kind, the relations it reads and writes, how; its parameters and constants
// renamed by their first use, its words dropped), and the shapes written by three owners or more, the candidates for a
// kit. The guard an act's place writes (able, company, at actor) is left out of a shape's size, which counts its own
// clauses.
interface Twin { count: number; owners: Set<string>; size: number; example: string; lines: number }
export class Twins {
  static readonly placed = new Set(['able', 'company']);
  readonly shapes = new Map<string, Twin>();
  take(module: Module, where: Where): void {
    for (const u of Units.of(module).filter(x => !x.lowered && x.kind !== 'observation')) {
      const names = new Map<string, string>(), shape = this.shape(u, names);
      const size = Units.conjuncts(u.guard).filter(p => !this.placed(p, u)).length + u.writes.length;
      if (size < 4) { continue; }
      const t = this.shapes.get(shape) ?? { count: 0, owners: new Set<string>(), size, example: `${where.file}:${u.line}`, lines: 0 };
      t.count++; t.owners.add(where.owner); t.lines += where.lineOf.get(u.line) ?? 1;
      this.shapes.set(shape, t);
    }
  }
  private placed(p: Predicate, u: Unit): boolean {
    if (p.kind !== 'call') { return false; }
    return Twins.placed.has(p.name) || (p.name === 'at' && (p.args[0] === 'actor' || u.params.includes(p.args[0]!)));
  }
  private shape(u: Unit, names: Map<string, string>): string {
    return `${u.kind} when ${this.pred(u.guard, names)} do ${u.writes.map(w => this.change(w, names)).join('; ')}`;
  }
  private name(a: string, names: Map<string, string>): string {
    if (!names.has(a)) { names.set(a, `$${names.size}`); }
    return names.get(a)!;
  }
  private call(c: Call, names: Map<string, string>): string {
    return `${c.name}(${c.args.map(a => ['party', 'gold', 'clock'].includes(a) ? a : this.name(a, names)).join(',')})`;
  }
  private value(v: Value, names: Map<string, string>): string {
    switch (v.kind) {
      case 'number': return 'n';
      case 'deem': return 'deem';
      case 'call': return this.call(v, names);
      case 'count': return `count(${this.pred(v.of, names)})`;
      default: return `(${this.value(v.left, names)} ${v.op} ${this.value(v.right, names)})`;
    }
  }
  private pred(p: Predicate, names: Map<string, string>): string {
    switch (p.kind) {
      case 'call': return this.call(p, names);
      case 'boolean': return String(p.value);
      case 'not': return `not ${this.pred(p.value, names)}`;
      case 'compare': return `${this.value(p.left, names)} ${p.operator} ${this.value(p.right, names)}`;
      default: return `(${this.pred(p.left, names)} ${p.kind} ${this.pred(p.right, names)})`;
    }
  }
  private change(c: Change, names: Map<string, string>): string {
    const v = 'value' in c ? ` ${this.value(c.value, names)}` : '';
    return `${c.when ? `if ${this.pred(c.when, names)} ` : ''}${c.kind} ${this.call(c.call, names)}${v}`;
  }
  report(): Record<string, unknown> {
    const shared = [...this.shapes].filter(([, t]) => t.owners.size >= 3)
      .sort((a, b) => b[1].owners.size * b[1].size - a[1].owners.size * a[1].size);
    return {
      shapes: this.shapes.size, sharedByThreeOrMore: shared.length,
      unitsInShared: shared.reduce((n, [, t]) => n + t.count, 0),
      linesInShared: shared.reduce((n, [, t]) => n + t.lines, 0),
      top: shared.slice(0, 25).map(([shape, t]) => ({ shape: shape.slice(0, 300), count: t.count, owners: t.owners.size,
        size: t.size, example: t.example })),
    };
  }
}
