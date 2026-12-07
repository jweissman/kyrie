import type { Call, Module } from 'kyr-lang';
import { Idioms, type Where } from './idioms';
import { Units, type Unit } from './units';

// The machines the authors build across units (packages/kyr-lang/doc/reviews/2026-12-01-corpus-anatomy.md, cut 3): a
// thing stepped through named values (a relation whose last argument is a state, read as one value and written as
// another), a ladder of flags (a unit that needs one flag and the absence of the next and asserts it: phases by hand),
// and a meter (a measure raised and lowered by some units and read against a number by others).
export interface Meter { modules: number; owners: Set<string>; writes: number; thresholds: number; example: string }
interface Tally { first: Unit; writes: number; equal: number; threshold: number }
export class Machines {
  static readonly kept = new Set(['hour', 'day', 'quantity']);
  static readonly disguised = /mask|disguis|incognit|recogni|guise|impostor|false_name|alias/i;
  readonly meters = new Map<string, Meter>();
  readonly disguise = new Map<string, Set<string>>();
  constructor(private readonly idioms: Idioms) {}
  take(module: Module, where: Where): void {
    const units = Units.of(module);
    this.states(module, units, where);
    const made = new Set((module.sites?.declared ?? []).filter(d => d.namespace === 'relation' && d.lowered)
      .map(d => d.name));
    this.ladders(units, made, where);
    this.meter(units, where);
    for (const r of module.relations.filter(x => Machines.disguised.test(x.name))) {
      this.disguise.set(r.name, (this.disguise.get(r.name) ?? new Set()).add(where.owner));
    }
  }
  // A relation's subject: its name and every argument but the last, which is its value.
  private static key(c: Call): string { return `${c.name}(${c.args.slice(0, -1).join(',')})`; }
  private static value(values: Map<string, Set<string>>, key: string, v: string): void {
    values.set(key, (values.get(key) ?? new Set()).add(v));
  }
  // Values of a relation's last argument per subject, and the steps between them: a step is a unit that reads the
  // subject at one value and asserts it at another. Three values or two steps make a machine; it is the language's
  // where every step is lowered (a Thing's Change), the author's where any is written by hand.
  private states(module: Module, units: Unit[], where: Where): void {
    const values = new Map<string, Set<string>>(), steps = new Map<string, { unit: Unit; hand: boolean }[]>();
    const writer = new Map<string, { line: number }>();
    module.initial.forEach((c, i) => {
      if (c.kind !== 'assert' || c.call.args.length < 2) { return; }
      Machines.value(values, Machines.key(c.call), c.call.args.at(-1)!);
      const span = module.sites?.spans[module.sites.facts[i] ?? -1];
      if (span?.line && !writer.has(Machines.key(c.call))) { writer.set(Machines.key(c.call), { line: span.line }); }
    });
    for (const u of units) {
      const read = Units.reads(u.guard).filter(r => !r.negated && !r.compare && r.call.args.length >= 2);
      for (const w of u.writes.filter(x => x.kind === 'assert' && x.call.args.length >= 2)) {
        const v = w.call.args.at(-1)!, k = Machines.key(w.call);
        if (!Idioms.constant(v, u) || w.call.name === 'at' || w.call.name === 'knows') { continue; }
        Machines.value(values, k, v);
        if (!writer.has(k)) { writer.set(k, u); }
        if (read.some(r => Machines.key(r.call) === k && r.call.args.at(-1) !== v)) {
          steps.set(k, [...steps.get(k) ?? [], { unit: u, hand: !u.lowered }]);
        }
      }
    }
    for (const [k, vs] of values) {
      const s = steps.get(k) ?? [], name = k.slice(0, k.indexOf('('));
      if (vs.size < 3 && s.length < 2) { continue; }
      const hand = s.some(x => x.hand), how = hand ? 'hand' : s.length ? 'lowered' : 'values-set-without-steps';
      const at = s.find(x => x.hand)?.unit ?? s[0]?.unit ?? writer.get(k) ?? this.declaredAt(module, name);
      this.idioms.note(`state-machine/${name === 'state' ? 'state' : 'own-relation'}/${how}`, where, at, s.length * 2 + 1);
    }
  }
  private declaredAt(module: Module, name: string): { line: number } {
    const d = module.sites?.declared.find(x => x.namespace === 'relation' && x.name === name);
    return { line: d ? module.sites!.spans[d.span]?.line ?? 0 : 0 };
  }
  // Flags stepped in order: a unit needing P, lacking Q and asserting Q is a step P → Q; a path of three flags or
  // more is a ladder of phases kept by hand. P must be a flag the module itself asserts (not a query, not the clock).
  private ladders(units: Unit[], made: Set<string>, where: Where): void {
    const next = new Map<string, Set<string>>(), at = new Map<string, Unit>();
    const flags = new Set(units.flatMap(u => u.writes.filter(w => w.kind === 'assert').map(w => w.call.name)));
    for (const u of units.filter(x => !x.lowered)) {
      const rs = Units.reads(u.guard).filter(r => !r.compare);
      for (const w of u.writes.filter(x => x.kind === 'assert' && x.call.args.length <= 1 && !made.has(x.call.name))) {
        if (!rs.some(r => r.negated && Idioms.same(r.call, w.call))) { continue; }
        const before = rs.filter(r => !r.negated && r.call.args.length <= 1 && r.call.name !== w.call.name
          && flags.has(r.call.name));
        for (const p of before) {
          next.set(p.call.name, (next.get(p.call.name) ?? new Set()).add(w.call.name));
          at.set(w.call.name, u);
        }
      }
    }
    const depth = new Map<string, number>(), targets = new Set([...next.values()].flatMap(s => [...s]));
    for (const root of [...next.keys()].filter(n => !targets.has(n))) {
      const d = this.longest(root, { next, depth, seen: new Set() });
      if (d < 3) { continue; }
      const first = [...next.get(root)!][0]!;
      this.idioms.note(d >= 4 ? 'phase-ladder/4-or-more' : 'phase-ladder/3', where, at.get(first) ?? { line: 0 }, d * 3);
    }
  }
  private longest(n: string, by: Record<'next', Map<string, Set<string>>> & { depth: Map<string, number>; seen: Set<string> }):
    number {
    if (by.depth.has(n)) { return by.depth.get(n)!; }
    if (by.seen.has(n)) { return 0; }
    by.seen.add(n);
    const d = 1 + Math.max(0, ...[...by.next.get(n) ?? []].map(m => this.longest(m, by)));
    by.seen.delete(n); by.depth.set(n, d);
    return d;
  }
  // A measure changed by some units and read against a number by others. A meter where it is mostly read against a
  // threshold (at least, below); a counter of phases where it is mostly read as equal to a number (scene == 2): the
  // steps of an occasion, numbered by hand.
  private meter(units: Unit[], where: Where): void {
    const seen = new Map<string, Tally>();
    for (const u of units) {
      const changed = u.writes.filter(x => x.kind !== 'assert' && x.kind !== 'retract' && !Machines.kept.has(x.call.name));
      for (const w of changed) {
        const m = seen.get(w.call.name) ?? { first: u, writes: 0, equal: 0, threshold: 0 };
        m.writes++;
        seen.set(w.call.name, m);
      }
    }
    for (const u of units) {
      for (const r of Units.reads(u.guard).filter(x => x.compare?.against !== undefined && seen.has(x.call.name))) {
        const m = seen.get(r.call.name)!;
        if (r.compare!.op === '==' || r.compare!.op === '!=') { m.equal++; } else { m.threshold++; }
      }
    }
    for (const [name, m] of seen) {
      if (!m.equal && !m.threshold) { continue; }
      const phases = m.equal > m.threshold;
      this.tallyMeter(phases ? `phases:${name}` : name, where, m);
      const clauses = m.writes + m.equal + m.threshold + 1;
      this.idioms.note(phases ? 'meter/phase-counter' : 'meter/threshold', where, m.first, clauses);
    }
  }
  private tallyMeter(name: string, where: Where, m: Tally): void {
    const t = this.meters.get(name) ?? { modules: 0, owners: new Set<string>(), writes: 0, thresholds: 0, example: '' };
    t.modules++; t.owners.add(where.owner); t.writes += m.writes; t.thresholds += m.equal + m.threshold;
    t.example ||= `${where.file}:${m.first.line}`;
    this.meters.set(name, t);
  }
  report(): Record<string, unknown> {
    const meters = [...this.meters].sort((a, b) => b[1].writes + b[1].thresholds - a[1].writes - a[1].thresholds);
    return { meters: Object.fromEntries(meters.slice(0, 30).map(([k, m]) => [k, { ...m, owners: m.owners.size }])),
      meterNames: this.meters.size,
      disguise: Object.fromEntries([...this.disguise].map(([k, s]) => [k, [...s]])) };
  }
}
