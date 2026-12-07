import type { Call, Module } from 'kyr-lang';
import { Units, type Read, type Unit } from './units';

// Idioms by structure, not keyword (packages/kyr-lang/doc/reviews/2026-12-01-corpus-anatomy.md, cut 3): shapes the
// authors build by hand out of the language's small parts, each found in a unit's condition and changes as the parser
// made them. Each is counted with the adventures and kits that use it, a first example, the lines of the declarations
// it is written in and the clauses it costs there (a clause: one conjunct read, one change written, one declaration of
// its own).
export interface Found { count: number; owners: Set<string>; examples: string[]; lines: number; clauses: number }
export interface Where { file: string; owner: string; lineOf: Map<number, number> }
export class Idioms {
  static readonly clock = new Set(['hour', 'day']);
  readonly found = new Map<string, Found>();
  note(idiom: string, where: Where, unit: { line: number }, clauses: number): void {
    const f = this.found.get(idiom) ?? { count: 0, owners: new Set<string>(), examples: [], lines: 0, clauses: 0 };
    f.count++; f.owners.add(where.owner); f.clauses += clauses; f.lines += where.lineOf.get(unit.line) ?? 1;
    if (f.examples.length < 3 && !f.examples.some(e => e.startsWith(where.file))) { f.examples.push(`${where.file}:${unit.line}`); }
    this.found.set(idiom, f);
  }
  static same(a: Call, b: Call): boolean {
    return a.name === b.name && a.args.length === b.args.length && a.args.every((x, i) => x === b.args[i]);
  }
  static constant(arg: string, unit: Unit): boolean { return !arg.startsWith('?') && !unit.params.includes(arg); }
  take(module: Module, where: Where): void {
    const units = Units.of(module), reads = new Map(units.map(u => [u, Units.reads(u.guard)]));
    const readers = new Map<string, number>();
    for (const rs of reads.values()) {
      for (const n of new Set(rs.map(r => r.call.name))) { readers.set(n, (readers.get(n) ?? 0) + 1); }
    }
    const timed = this.timeQueries(module, where);
    const people = new Set((module.people ?? []).map(p => p.id));
    const writers = new Map<string, number>();
    for (const u of units) {
      for (const n of new Set(u.writes.filter(w => w.kind === 'assert').map(w => w.call.name))) {
        writers.set(n, (writers.get(n) ?? 0) + 1);
      }
    }
    const made = new Set((module.sites?.declared ?? []).filter(d => d.namespace === 'relation' && d.lowered).map(d => d.name));
    for (const u of units.filter(x => !x.lowered)) {
      const rs = reads.get(u)!;
      this.latch(u, rs, { readers, made, writers }, where);
      this.schedule(u, rs, { timed, people }, where);
      this.trade(u, rs, where);
      this.presence(u, rs, people, where);
      this.knowledge(u, rs, where);
    }
  }
  // A flag asserted by the unit its absence lets fire: once, by hand. Pure where nothing else reads the flag (the
  // `once` a Rule and a Topic already have would say it), a fact where something does; said, where it latches words.
  // Its own memory: a flag only this unit asserts and others read (that it happened, by name).
  // Where it is and what state it is in are not latches (a routine, a machine: counted as such).
  private latch(u: Unit, rs: Read[], by: Record<'readers' | 'writers', Map<string, number>> & { made: Set<string> },
    where: Where): void {
    const { readers, made } = by;
    for (const r of rs.filter(x => x.negated && !x.compare && x.call.name !== 'at' && x.call.name !== 'state')) {
      if (made.has(r.call.name)) { this.note(`once-latch/${u.kind}/language-once`, where, u, 0); continue; }
      if (!u.writes.some(w => w.kind === 'assert' && Idioms.same(w.call, r.call))) { continue; }
      if (r.call.name === 'knows') { this.note(`once-latch/${u.kind}/until-known`, where, u, 2); continue; }
      const pure = (readers.get(r.call.name) ?? 0) <= 1;
      this.note(`once-latch/${u.kind}/${pure ? 'pure' : 'read-elsewhere'}`, where, u, 2);
      if (!pure && by.writers.get(r.call.name) === 1) { this.note('once-latch/its-own-memory', where, u, 3); }
      if (u.says > 0 && /told|said|spread|heard|seen|shown|noted|mention|news/i.test(r.call.name)) {
        this.note('once-latch/told-words', where, u, 2);
      }
    }
  }
  // The names a module's clock reads through: hour and day, and every query whose meaning reads one (to a fixpoint).
  // A query that reads nothing but the clock is a window, named by hand.
  private timeQueries(module: Module, where: Where): Set<string> {
    const timed = new Set(Idioms.clock);
    for (let grew = true; grew;) {
      grew = false;
      for (const q of module.queries) {
        if (timed.has(q.name) || !Units.reads(q.body).some(r => timed.has(r.call.name))) { continue; }
        timed.add(q.name); grew = true;
      }
    }
    const line = new Map((module.sites?.declared ?? []).filter(d => d.namespace === 'query')
      .map(d => [d.name, module.sites!.spans[d.span]?.line ?? 0]));
    for (const q of module.queries.filter(x => timed.has(x.name))) {
      const rs = Units.reads(q.body), pure = rs.every(r => Idioms.clock.has(r.call.name));
      this.note(pure ? 'schedule/window-query' : 'schedule/clock-and-state-query', where, { line: line.get(q.name) ?? 0 },
        rs.length);
    }
    return timed;
  }
  private schedule(u: Unit, rs: Read[], by: { timed: Set<string>; people: Set<string> }, where: Where): void {
    const clock = rs.filter(r => by.timed.has(r.call.name));
    if (!clock.length) { return; }
    if (u.writes.some(w => w.kind === 'assert' && w.call.name === 'at' && by.people.has(w.call.args[0]!))) {
      this.note('schedule/person-moved-by-the-clock', where, u, clock.length + 1);
    }
    const direct = clock.filter(r => Idioms.clock.has(r.call.name)).length;
    this.note(`schedule/gated-${u.kind}`, where, u, clock.length);
    if (direct >= 2) { this.note('schedule/inline-window', where, u, direct); }
  }
  // A price paid by hand: quantity(actor, gold) at least N read, and decreased; gold handed from one purse to another
  // (decreased in one, increased in the other: the gold's continuity, by hand); a thing used up: a holding read and
  // its quantity decreased or its holding retracted.
  private trade(u: Unit, rs: Read[], where: Where): void {
    for (const w of u.writes) {
      if (w.kind === 'decrease' && w.call.name === 'quantity') {
        const gold = w.call.args[1] === 'gold';
        const guarded = rs.some(r => r.call.name === 'quantity' && r.compare && r.call.args[1] === w.call.args[1]);
        if (gold && u.writes.some(x => x.kind === 'increase' && x.call.name === 'quantity' && x.call.args[1] === 'gold'
          && x.call.args[0] !== w.call.args[0])) { this.note('price/gold-from-one-purse-to-another', where, u, 2); }
        if (gold) { this.note(guarded ? 'price/guarded-gold' : 'price/unguarded-gold', where, u, guarded ? 2 : 1); } else {
          this.note(guarded ? 'consume/guarded-quantity' : 'consume/unguarded-quantity', where, u, guarded ? 2 : 1);
        }
      }
      if (w.kind === 'retract' && w.call.name === 'holding' && rs.some(r => !r.negated && Idioms.same(r.call, w.call))) {
        this.note('consume/holding-retracted', where, u, 2);
      }
    }
  }
  // A rule written for a place in its condition (at(party, the place)) rather than its own `at`, and a unit read only
  // while a person of the module is somewhere: who is present, by hand.
  private presence(u: Unit, rs: Read[], people: Set<string>, where: Where): void {
    const at = rs.filter(r => r.call.name === 'at' && !r.negated && r.call.args.length === 2);
    if (u.kind === 'rule' && !u.place && at.some(r => ['party', 'actor'].includes(r.call.args[0]!)
      && Idioms.constant(r.call.args[1]!, u))) { this.note('presence/rule-place-in-condition', where, u, 1); }
    // A topic's `with` writes its speaker's presence itself (the lowering's), so a topic is not counted.
    const present = u.kind === 'topic' ? [] : at.filter(r => people.has(r.call.args[0]!));
    if (present.length) { this.note(`presence/person-here-${u.kind}`, where, u, present.length); }
  }
  // A unit gated on something known, and a unit that teaches by hand (an Assert knows), not by `teaches`.
  private knowledge(u: Unit, rs: Read[], where: Where): void {
    const known = rs.filter(r => r.call.name === 'knows' && !r.negated).length;
    const unknown = rs.filter(r => r.call.name === 'knows' && r.negated).length;
    if (known) { this.note(`knowledge/gated-${u.kind}`, where, u, known); }
    if (unknown) { this.note(`knowledge/not-yet-known-${u.kind}`, where, u, unknown); }
    const taught = u.writes.filter(w => w.kind === 'assert' && w.call.name === 'knows').length;
    if (taught) { this.note(`knowledge/taught-by-assert-${u.kind}`, where, u, taught); }
  }
  report(): Record<string, unknown> {
    return Object.fromEntries([...this.found].sort((a, b) => a[0].localeCompare(b[0])).map(([k, f]) =>
      [k, { count: f.count, owners: f.owners.size, lines: f.lines, clauses: f.clauses, examples: f.examples }]));
  }
}
