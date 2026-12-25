import { type Call, type Module, type Operator, type Predicate, ModuleWriter } from 'kyr-lang';
import { ContestedOpening } from './contested-opening';
import { ProcessActs } from './process-acts';
import { ProcessMemo } from './process-memo';
import { ProcessNeeds } from './process-needs';
import { ProcessRecords } from './process-records';
import type { ProcessSource } from './process-view';

// A core of a situation that may be resolved one way or another, as its author writes it ("resolved when it is named
// or it is buried"), each of which some act brings about: the record, the core, and the facts that would resolve it.
// of: whom the core is of (who asks it, of a favour).
interface Forked { record: string; core: Predicate; ends: Call[]; of: readonly string[] }

// The ends a situation may come to (OR-11112). Which of them it comes to is for the player to say: an act that brings
// one about is an end, and never only the next step of an aim.
export class ProcessEnds {
  // Where the company is and has been, and what it knows, are ways to an end and none themselves.
  private static readonly been: readonly string[] = ['at', 'been', 'knows'];
  // Whether an act, as offered, would bring about one end of a situation the company has come to, that has others.
  static ending(at: ProcessSource, action: Operator): boolean { return this.brings(at, this.open(at), action); }
  // Whether that end is an answer: the situation's core is of somebody who goes with the company, who has put it to
  // them (a favour: OR-11135), and it waits on what they say, as a question just put does.
  static asked(at: ProcessSource, action: Operator): boolean {
    const { world, playerActor: company } = at;
    return !!company && world.relates('travelsWith') && this.brings(at, this.open(at).filter(f => f.of.some(who =>
      world.test(ModuleWriter.call('travelsWith', who, company)))), action);
  }
  private static brings(at: ProcessSource, open: readonly Forked[], action: Operator): boolean {
    return open.length > 0 && !action.movement && ProcessActs.advance(at.world, open.flatMap(f => f.ends), action);
  }
  // None while a contested opening holds, whose own drama leads.
  private static open(at: ProcessSource): readonly Forked[] {
    return ProcessMemo.once(at, 'ends', () => {
      const forked = this.forked(at.module);
      if (!forked.length || ContestedOpening.holds(at)) { return []; }
      const records = new Map((at.module.semantic ?? []).map(r => [r.id, r]));
      return forked.filter(f => !at.world.test(f.core)
        && ProcessRecords.phase(at, records.get(f.record)!) !== 'before');
    });
  }
  private static forked(module: Module): readonly Forked[] {
    return ProcessMemo.of(module, 'forked', () => (module.semantic ?? []).flatMap(r => r.input.kind !== 'situation' ? []
      : r.input.spec.incidents.flatMap((i, n) => {
        const core = r.requires[n]!, ways = !i.core ? [] : this.ways(module, core)
          .map(w => ProcessNeeds.atoms(w).filter(c => !this.been.includes(c.name)))
          .filter(calls => ProcessActs.schemas(module, calls, false).size > 0);
        return ways.length > 1 ? [{ record: r.id, core, ends: ways.flat(),
          of: i.of.map(local => r.names?.entities[local] ?? local) }] : [];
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
