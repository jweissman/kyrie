import { ComputedRelations, ExpressionWalk, WorldMade, type AskedOf, type Call, type Change, type Module,
  type WorldRule } from 'kyr-lang';
import type { CompanyAt } from './company-at';
import type { Elsewhere } from './elsewhere';
import { PartNames } from './part-names';
import { Questions } from './questions';
import type { Settled } from './settled';
import { Terms, type Bound, type Naming, type Term, type Told } from './terms';

// A part of a placement: a module as it is compiled for it, what its manifest calls it, and whom each name it imports
// is.
export interface Part { id: string; name: string; module: Module; lent: ReadonlyMap<string, Term>; path: string }
// A placement that may wait: its parts; what its manifest says beforehand; and whether it
// is in before anything it does by the clock (early): one that waits through the first frame alone, or to its day.
export interface Waiting { path: string; parts: readonly Part[]; settles: Settled; early: boolean }
// A fact or a number a placement writes while the company is elsewhere: as it is made, or by a rule of its own.
export interface Write extends Told { kind: Change['kind']; by: string }

// What a placement would have written by now, had it not been held back: what it holds as it is made, and what those
// of its rules write that can run with the company nowhere near. A rule waits for the company where it asks that the
// company be at a place of the placement, or asks a word of the module's own that nothing it writes by itself says.
export class PlacementWrites {
  static readonly made = 'as it is made';
  // What it writes that nothing has said beforehand.
  readonly writes: Write[] = [];
  readonly parts: readonly Part[];
  readonly path: string;
  private readonly by = new Map<string, Write[]>();
  private readonly seen = new Set<string>();
  // More than this many ways for a rule to hold, and whom it writes of is not worked out: anybody.
  private static readonly most = 400;
  constructor(private readonly waiting: Waiting, private readonly at: { elsewhere: Elsewhere; company: CompanyAt }) {
    const { parts, path } = this.waiting;
    this.parts = parts; this.path = path;
    for (const p of parts) { for (const c of p.module.initial) { this.write(p, c, PlacementWrites.made, new Map()); } }
    const rules = parts.flatMap(p => (p.module.rules ?? []).filter(r => r.id.startsWith(`${p.id}__`) && !this.later(r))
      .map(r => [p, r] as const));
    while (rules.filter(([p, r]) => this.run(p, r)).length) { /* until none writes more */ }
  }
  // What a rule of its own does by the clock or by a count, one that is in early has not come to: held through the
  // first frame alone, it is in before an hour is out (PendingPlacements.early); held to its day, before that day.
  private later(r: WorldRule): boolean {
    return this.waiting.early && ExpressionWalk.asks(r.when).some(a => a.as === 'number');
  }
  of(name: string): readonly Write[] { return this.by.get(name) ?? []; }
  private names(p: Part): Naming { return new PartNames(p, this.parts, this.at.elsewhere); }
  // Whether anything new was written by a rule.
  private run(p: Part, r: WorldRule): boolean {
    const before = this.writes.length, names = this.names(p);
    const all = Questions.facts(p.module, r.when).filter(a => a.as === 'fact' && !a.within.length || this.unhurt(p, a));
    const where: Call[] = r.place && !r.heard ? [{ kind: 'call', name: 'at', args: ['party', r.place] }] : [];
    for (const way of ExpressionWalk.ways(all)) {
      if (way.some(a => a.within.length)) { continue; }
      const asked = [...where, ...way.map(a => a.call)], company = this.at.company.who(asked, false);
      for (const bound of this.ways(p, asked.filter(c => !ComputedRelations.has(c.name)), company)) {
        if (this.at.company.there(asked, { company, bound, names })) { continue; }
        for (const c of r.effects) { this.write(p, c, r.id, bound); }
      }
    }
    return this.writes.length > before;
  }
  // That somebody of its own is not able: nobody has hurt them but by its own rules.
  private unhurt(p: Part, { call, within: [not, ...more] }: AskedOf): boolean {
    return not === call && !more.length && call.name === 'able' && this.names(p).term(call.args[0]!).is === 'own'
      && !this.of('able').some(f => f.kind === 'retract');
  }
  // Each way what is asked of the placement's own can hold at once: every fact that names one of its own, or is a word
  // of its own. One that another may say of its own is taken to hold.
  private ways(p: Part, asked: readonly Call[], company: ReadonlySet<string>): Bound[] {
    const names = this.names(p), out: Bound[] = [];
    let ways: { bound: Bound; left: readonly Call[] }[] = [{ bound: new Map(), left: asked }];
    while (ways.length) {
      ways = ways.flatMap(({ bound, left }) => {
        const word = left.find(c => c.name.startsWith(`${p.id}__`));
        const next = word ?? left.find(c => c.args.some(x => Terms.of(x, bound, names).is === 'own'));
        if (!next) { out.push(bound); return []; }
        const another = !word && this.at.elsewhere.says(next.name)
          && !next.args.some(x => company.has(x) || names.term(x).is === 'lent');
        const rest = left.filter(c => c !== next);
        return this.saying(next, bound, { names, another }).map(b => ({ bound: b, left: rest }));
      });
      if (ways.length + out.length > PlacementWrites.most) { return [new Map()]; }
    }
    return out;
  }
  // Each way a fact can be so, of what the placement writes; and, where another than it may have said it, as said of
  // its own: whoever else is named there is another of its own.
  saying(c: Call, bound: Bound, at: { names: Naming; another: boolean }): Bound[] {
    return [...this.of(c.name).filter(f => f.kind !== 'retract')
      .flatMap(f => PlacementWrites.bind(c, f, bound, at.names) ?? []),
      ...at.another ? [new Map([...bound, ...c.args.filter(x => Terms.of(x, bound, at.names).is === 'any')
        .map(x => [x, Terms.own] as const)])] : []];
  }
  // What a call binds, where it is this fact.
  static bind(c: Call, f: Told, bound: Bound, names: Naming): Bound | undefined {
    if (c.args.some((x, i) => !Terms.met(Terms.of(x, bound, names), f.args[i] ?? Terms.any))) { return undefined; }
    const out = new Map(bound);
    for (const [i, x] of c.args.entries()) {
      const met = Terms.met(Terms.of(x, out, names), f.args[i] ?? Terms.any);
      if (!met) { return undefined; }
      out.set(x, met);
    }
    return out;
  }
  private write(p: Part, change: Change, by: string, bound: Bound) {
    const names = this.names(p);
    for (const { kind, call } of WorldMade.written([change])) {
      const args = call.args.map(x => Terms.of(x, bound, names));
      const key = JSON.stringify([kind, call.name, args]);
      if (this.seen.size === this.seen.add(key).size) { continue; }
      const w = { kind, name: call.name, args, by };
      this.by.set(call.name, [...this.of(call.name), w]);
      if (!this.said(p, call, by)) { this.writes.push(w); }
    }
  }
  // Whether it stands in the world before the placement is in: as its manifest settles, or as any world has it.
  private said(p: Part, call: Call, by: string): boolean {
    return by === PlacementWrites.made && (this.waiting.settles.has(p, call)
      || this.at.elsewhere.standing(call.name).some(c => c.args.join() === call.args.join()));
  }
}
