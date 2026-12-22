import type { Change, Module, Operator, Predicate, Value } from './module';
import { SemanticRecords as S } from './semantic-record';
import { ModuleWriter } from './module-writer';
import { WorldMade } from './world-made';
import type { IncidentSpec, SituationSpec } from './situations';

// A fact as a condition reads it or an act writes it: its relation and its arguments.
interface Fact { name: string; args: string[] }
// The order of a situation's incidents (OR-9506; the architecture review of 24 December, item 6): `Incident wenna …
// after means resolved when …` says that one waits on another, where it is declared, never in the acts' own
// conditions. It lowers through what the module already is, no new runtime: the incident's phase is open only once
// each it waits on is resolved (the semantic record's phases, which the current phase, the gold's cores and an aim's
// `mill_held(wenna)` read); and each act of the module found to serve it (one whose success writes a fact its
// resolution reads: the iron bar taken serves the means, Wenna pulled out of the race serves her) waits on what it
// waits on, as if the act had said so, the act named in the phase it serves, for the tools and traces to read.
export class SituationOrder {
  // Each incident's waits as conditions (the resolutions of those it is after), refused where an incident waits on
  // one its situation does not hold, on itself, or round in a ring, so that no order is written that cannot be met.
  static waits(s: SituationSpec): Map<string, Predicate[]> {
    const by = new Map(s.incidents.map(i => [i.id, i]));
    for (const i of s.incidents) {
      for (const w of i.after ?? []) {
        if (w === i.id) { throw new Error(`Situation ${s.id}'s incident ${i.id} waits on itself`); }
        if (!by.has(w)) {
          throw new Error(`Situation ${s.id}'s incident ${i.id} waits on ${w}, which is no incident of it `
            + `(${[...by.keys()].join(', ')})`);
        }
      }
    }
    const ring = this.ring(s.incidents, by);
    if (ring) {
      throw new Error(`Situation ${s.id}'s incidents wait on each other, and none can open: ${ring.join(' after ')}`);
    }
    return new Map(s.incidents.map(i => [i.id, (i.after ?? []).map(w => by.get(w)!.resolved)]));
  }
  // A ring of waits, where there is one: each incident in it after the next, the last after the first.
  private static ring(incidents: readonly IncidentSpec[], by: Map<string, IncidentSpec>): string[] | undefined {
    const done = new Set<string>();
    for (const i of incidents) {
      const found = this.walk(i.id, [], { by, done });
      if (found) { return found; }
    }
    return undefined;
  }
  // From one incident along what it waits on: the ring it comes back round to, if it does.
  private static walk(id: string, path: string[], at: { by: Map<string, IncidentSpec>; done: Set<string> })
    : string[] | undefined {
    if (path.includes(id)) { return [...path.slice(path.indexOf(id)), id]; }
    if (at.done.has(id)) { return undefined; }
    for (const w of at.by.get(id)?.after ?? []) {
      const found = this.walk(w, [...path, id], at);
      if (found) { return found; }
    }
    at.done.add(id);
    return undefined;
  }
  // Each act of the module that serves an incident is named in the phase it serves (what a command served is read off
  // it into the command's lineage, OR-9742); one that serves an incident waiting on another waits on it too. An act
  // that serves the incident waited on as well (Ivor talked off the prop lifts it too) does not wait on what it does
  // itself. Run as the module is made, after its declarations.
  static serve(module: Module): void {
    for (const r of (module.semantic ?? []).filter(x => x.kind === 'situation')) {
      const ids = r.lowered.entities.slice(1).map(e => e.slice(r.name.length + 1));
      const resolved = new Map(ids.map((id, n) => [id, r.requires[n]!]));
      const phases = new Map(r.phases.filter(p => resolved.has(p.id)).map(p => [p.id, p]));
      const read = new Map(ids.map(id => [id, this.reads(resolved.get(id)!, module)]));
      for (const a of module.actions) {
        const written = this.written(a), served = ids.filter(id => read.get(id)!.some(c => written.some(w =>
          this.same(c, w, a))));
        for (const id of served) { const p = phases.get(id)!; p.serves = [...p.serves ?? [], a.id]; }
        const waited = [...new Set(served.flatMap(id => phases.get(id)?.after ?? []))].filter(w => !served.includes(w));
        if (waited.length) { a.requires = S.all(a.requires, ...waited.map(w => this.acted(resolved.get(w)!, a))); }
      }
    }
  }
  // A resolution said of the company (party) said of whoever acts, where the act names them (actor), as its own
  // conditions are.
  private static acted(p: Predicate, a: Operator): Predicate {
    if (!(a.parameters ?? []).some(x => x.name === 'actor')) { return structuredClone(p); }
    return ModuleWriter.conditionCalls(p, c => ({ ...c, args: c.args.map(x => x === 'party' ? 'actor' : x) }));
  }
  // The facts a condition reads, a query's read through it (the drift clear: the badger's facts), its argument the
  // company's.
  private static reads(p: Predicate | Value, module: Module, seen = new Set<string>()): Fact[] {
    switch (p.kind) {
      case 'call': {
        const q = (module.queries ?? []).find(x => x.name === p.name);
        if (!q || seen.has(q.name)) { return [{ name: p.name, args: [...p.args] }]; }
        const names = q.parameters.map(x => x.name);
        return this.reads(q.body, module, new Set([...seen, q.name]))
          .map(c => ({ ...c, args: c.args.map(x => names.includes(x) ? p.args[names.indexOf(x)] ?? x : x) }));
      }
      case 'not': return this.reads(p.value, module, seen);
      case 'count': return this.reads(p.of, module, seen);
      case 'and': case 'or': case 'compare': case 'arith':
        return [...this.reads(p.left, module, seen), ...this.reads(p.right, module, seen)];
      default: return [];
    }
  }
  // What an act's success writes.
  private static written(a: Operator): Fact[] {
    return WorldMade.written(a.success as Change[]).filter(c => ['assert', 'retract', 'set', 'increase', 'decrease'].includes(c.kind))
      .map(c => ({ name: c.call.name, args: [...c.call.args] }));
  }
  // One fact the other: the same relation, each argument the same, a variable, or the act's own parameter (whoever
  // acts is the company; any other, whatever the player picks).
  private static same(read: Fact, wrote: Fact, a: Operator): boolean {
    const own = new Set((a.parameters ?? []).map(p => p.name));
    return read.name === wrote.name && read.args.length === wrote.args.length
      && read.args.every((x, n) => this.one(x, wrote.args[n]!, own));
  }
  private static one(read: string, wrote: string, own: ReadonlySet<string>): boolean {
    return read === wrote || read.startsWith('?') || (wrote === 'actor' ? read === 'party' : own.has(wrote));
  }
}
