import { type Module, type Operator, type Predicate, type Wanted, ModuleWriter } from 'kyr-lang';
import { ContestedOpening } from './contested-opening';
import { ProcessActs } from './process-acts';
import { ProcessMemo } from './process-memo';
import { ProcessNeeds } from './process-needs';
import { ProcessRecords } from './process-records';
import type { ProcessSource } from './process-view';

// A core of a situation that may be resolved one way or another, as its author writes it ("resolved when it is named
// or it is buried"), each of which some act brings about: the record, the core, and the facts that would resolve it.
interface Forked { record: string; core: Predicate; ends: Wanted[] }

// The ends a situation may come to (OR-11112). Which of them it comes to is for the player to say: an act that brings
// one about is an end, and never only the next step of an aim.
export class ProcessEnds {
  // Where the company is and has been, and what it knows, are ways to an end and none themselves.
  private static readonly been: readonly string[] = ['at', 'been', 'knows'];
  // Whether an act, as offered, would bring about one end of a situation the company has come to, that has others.
  static ending(at: ProcessSource, action: Operator): boolean {
    const ends = this.open(at);
    return ends.length > 0 && !action.movement && ProcessActs.advance(at.world, ends, action);
  }
  // None while a contested opening holds, whose own drama leads.
  private static open(at: ProcessSource): readonly Wanted[] {
    return ProcessMemo.once(at, 'ends', () => {
      const forked = this.forked(at.module);
      if (!forked.length || ContestedOpening.holds(at)) { return []; }
      const records = new Map((at.module.semantic ?? []).map(r => [r.id, r]));
      return forked.filter(f => !at.world.test(f.core)
        && ProcessRecords.phase(at, records.get(f.record)!) !== 'before').flatMap(f => f.ends);
    });
  }
  private static forked(module: Module): readonly Forked[] {
    return ProcessMemo.of(module, 'forked', () => (module.semantic ?? []).flatMap(r => r.input.kind !== 'situation' ? []
      : r.input.spec.incidents.flatMap((i, n) => {
        const core = r.requires[n]!, ways = !i.core ? [] : this.ways(module, core)
          .map(w => ProcessNeeds.atoms(w).filter(c => !this.been.includes(c.name)).map(c => ({ ...c, way: 'up' as const })))
          .filter(calls => ProcessActs.schemas(module, calls, false).size > 0);
        return ways.length > 1 ? [{ record: r.id, core, ends: ways.flat() }] : [];
      })));
  }
  // What would each resolve it, a query read as what it says.
  private static ways(module: Module, p: Predicate, asked: readonly string[] = []): Predicate[] {
    if (p.kind === 'or') { return [...this.ways(module, p.left, asked), ...this.ways(module, p.right, asked)]; }
    const query = p.kind === 'call' && !asked.includes(p.name) ? module.queries.find(q => q.name === p.name) : undefined;
    if (p.kind !== 'call' || !query) { return [p]; }
    const names = query.parameters.map(x => x.name), args = p.args;
    const body = ModuleWriter.conditionCalls(query.body, c => ({ ...c,
      args: c.args.map(x => names.includes(x) ? args[names.indexOf(x)] ?? x : x) }));
    return this.ways(module, body, [...asked, p.name]);
  }
}
