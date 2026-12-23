import type { Module, Objective, Operator, Predicate } from 'kyr-lang';
import { ProcessMemo } from './process-memo';
import { ProcessNeeds } from './process-needs';
import type { ProcessSource, ProcessWait } from './process-view';

// What opens only at its hour, and the act that waits it out (OR-10561). The Lull opens one day in seven, and until
// then the gold had gone from the inn to the stone and back to the inn: what the aim waits on (the company come in) is
// made so by a rule that wants the valley open, and no act was read as bringing that about. One does, by lasting until
// it: "Sit down by the Fold-stone and wait for the Lull" is done only while the valley is folded, and takes as long as
// the clock says is left. Read of what the act requires, never of its words, and only of one done at a place it names:
// the common waits (an hour, first light) are had anywhere, and are no opening's own.
export class ProcessOpenings {
  // Each act that waits out what the process wants and is not so yet, with the place it is done at.
  static of(at: ProcessSource, of: Objective): ProcessWait[] {
    return this.due(at, `openings|${of.id}`, () => this.wants(at.module, of));
  }
  // The same, of what a way that is shut opens by (WayBars.waits).
  static way(at: Pick<ProcessSource, 'module' | 'world'>, passage: string): ProcessWait[] {
    return this.due(at, `openings|way|${passage}`, () => (at.module.rules ?? [])
      .filter(r => r.effects.some(c => c.kind === 'retract' && c.call.name === 'unopened' && c.call.args[0] === passage))
      .flatMap(r => ProcessNeeds.conjuncts(r.when)));
  }
  private static due(at: Pick<ProcessSource, 'module' | 'world'>, key: string, wants: () => Predicate[]): ProcessWait[] {
    const waits = this.waits(at.module);
    if (!waits.length) { return []; }
    return ProcessMemo.of(at.module, key, () => {
      const wanted = new Set(wants().map(p => JSON.stringify(p)));
      return waits.filter(w => ProcessNeeds.conjuncts(w.until).every(p => wanted.has(JSON.stringify(p))));
    }).filter(w => !at.world.test(w.until)).map(w => ({ act: w.act, at: w.at }));
  }
  // The acts that last until the clock comes round to something, each with what is not so while it can be done.
  private static waits(module: Module): (ProcessWait & { until: Predicate })[] {
    return ProcessMemo.of(module, 'openings', () => module.actions.filter(a => this.timed(a)).flatMap(a => {
      const params = (a.parameters ?? []).map(p => p.name), parts = ProcessNeeds.conjuncts(a.requires);
      const place = parts.flatMap(p => p.kind === 'call' && p.name === 'at' && p.args[0] === params[0]
        && !params.includes(p.args[1]!) && !p.args[1]!.startsWith('?') ? [p.args[1]!] : [])[0];
      return place === undefined ? [] : parts.flatMap(p => {
        const until = this.unmet(module, p, new Set(params));
        return until ? [{ act: a.id, at: place, until }] : [];
      });
    }));
  }
  private static timed(a: Operator): boolean {
    return !!a.until || (a.duration?.kind === 'call' && a.duration.args.length === 1 && a.duration.args[0] === 'clock');
  }
  // What a requirement says is not so, where it is of no one who acts: said outright, or by a query that says it.
  private static unmet(module: Module, p: Predicate, params: ReadonlySet<string>): Predicate | undefined {
    const said = p.kind === 'call' && !p.args.length ? module.queries?.find(q => q.name === p.name)?.body ?? p : p;
    if (said.kind !== 'not' || ProcessNeeds.reads(said.value).some(c => c.args.some(x => params.has(x)))) {
      return undefined;
    }
    return said.value;
  }
  // What a process wants to come about: what would end it, and all that a rule or an act making that so asks for.
  private static wants(module: Module, of: Objective): Predicate[] {
    const ends = ProcessNeeds.conjuncts(of.when).flatMap(p => p.kind === 'not' ? [p.value] : []);
    const by = [...(module.rules ?? []).map(r => ({ when: r.when, made: r.effects })),
      ...module.actions.map(a => ({ when: a.requires, made: a.success }))];
    return [...ends, ...by.filter(x => x.made.some(c => c.kind === 'assert'
      && ends.some(e => e.kind === 'call' && ProcessNeeds.meets(c.call, e))))
      .flatMap(x => ProcessNeeds.conjuncts(x.when))];
  }
}
