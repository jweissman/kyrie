import { type Module, type Objective, type Operator, type Predicate, KyrObjectives } from 'kyr-lang';
import { Bringing } from './bringing';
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
    return [...this.due(at, `openings|${of.id}`, () => this.wants(at.module, of)), ...this.sat(at, of)];
  }
  // And each act that only passes the time, done while all the process stands on is so (OR-10861: beaten and bolted in
  // the pit, "Nothing to do but wait", its one act "Sit in the straw and wait", done while the company is caged and the
  // grate bolted): it changes nothing, and what ends the process comes while it is done. The page had said that nothing
  // there bore on the aim.
  private static sat(at: ProcessSource, of: Objective): ProcessWait[] {
    const party = at.playerActor ?? 'party';
    return ProcessMemo.of(at.module, `sat|${of.id}|${party}`, () => {
      // Only of one that waits on nothing to be brought about (no "not"), and is of more than where the company is.
      const all = ProcessNeeds.parts(at.module, of.when), calls = all.flatMap(p => p.kind === 'call' ? [p] : []);
      const only = calls.length === all.length && calls.some(p => p.name !== 'at');
      const stands = calls.map(p => JSON.stringify(p));
      return !only ? [] : at.module.actions
        .filter(a => !!a.time && !a.success.length && !a.failure.length).flatMap(a => {
          const names = (a.parameters ?? []).map(p => p.name), parts = ProcessNeeds.parts(at.module, a.requires)
            .flatMap(p => p.kind === 'call' ? [{ ...p, args: p.args.map(x => x === names[0] ? party : x) }] : []);
          const place = parts.find(p => p.name === 'at' && p.args[0] === party && !names.includes(p.args[1]!))?.args[1];
          const asks = new Set(parts.map(p => JSON.stringify(p)));
          return place && !place.startsWith('?') && stands.every(s => asks.has(s)) ? [{ act: a.id, at: place }] : [];
        });
    });
  }
  // The same, of what a way that is shut opens by (WayBars.waits).
  static way(at: Pick<ProcessSource, 'module' | 'world'>, passage: string): ProcessWait[] {
    return this.due(at, `openings|way|${passage}`, () => (at.module.rules ?? [])
      .filter(r => r.effects.some(c => c.kind === 'retract' && c.call.name === 'unopened' && c.call.args[0] === passage))
      .flatMap(r => ProcessNeeds.parts(at.module, r.when)));
  }
  private static due(at: Pick<ProcessSource, 'module' | 'world'>, key: string, wants: () => Predicate[]): ProcessWait[] {
    const waits = this.waits(at.module);
    if (!waits.length) { return []; }
    return ProcessMemo.of(at.module, key, () => {
      const wanted = wants();
      return waits.filter(w => wanted.some(p => this.brings(w.until, p)));
    }).filter(w => !at.world.test(w.until)).map(w => ({ act: w.act, at: w.at }))
      .filter((w, n, all) => all.findIndex(x => x.act === w.act && x.at === w.at) === n);
  }
  // Whether one condition come about brings another with it: the same, a part of it, or either arm of what asks for
  // one or the other (the valley is open on its day from six, or on every day once the week has come back to it).
  private static brings(until: Predicate, want: Predicate): boolean {
    if (JSON.stringify(until) === JSON.stringify(want)) { return true; }
    if (want.kind === 'or') { return this.brings(until, want.left) || this.brings(until, want.right); }
    if (want.kind === 'and') { return this.brings(until, want.left) && this.brings(until, want.right); }
    return until.kind === 'and' && (this.brings(until.left, want) || this.brings(until.right, want));
  }
  // The acts that last until the clock comes round to something, each with what is not so while it can be done.
  private static waits(module: Module): (ProcessWait & { until: Predicate })[] {
    return ProcessMemo.of(module, 'openings', () => module.actions.filter(a => this.timed(a)).flatMap(a => {
      const params = (a.parameters ?? []).map(p => p.name), parts = ProcessNeeds.parts(module, a.requires);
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
    const ends = ProcessNeeds.ends(module, KyrObjectives.ending(of));
    const by = [...(module.rules ?? []).map(r => ({ when: r.when, made: r.effects })),
      ...module.actions.map(a => ({ when: a.requires, made: a.success }))];
    return [...ends, ...by.filter(x => x.made.some(c => c.kind === 'assert'
      && ends.some(e => e.kind === 'call' && Bringing.meets(c.call, e))))
      .flatMap(x => ProcessNeeds.parts(module, x.when))];
  }
}
