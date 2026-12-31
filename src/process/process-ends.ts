import type { Call, Module, Operator, Predicate, Wanted } from 'kyr-lang';
import { Bringing } from './bringing';
import { ContestedOpening } from './contested-opening';
import { ProcessActs } from './process-acts';
import { ProcessMemo } from './process-memo';
import { ProcessRecords } from './process-records';
import { type Need, ProcessWays } from './process-ways';
import type { ProcessSource } from './process-view';

// A core of a situation that may be resolved one way or another, as its author writes it ("resolved when it is named
// or it is buried"), each of which some act brings about: the record, the core, and the ways it may be resolved.
interface Forked { record: string; core: Predicate; ways: Need[][] }

// The ends a situation may come to (OR-11112). Which of them it comes to is for the player to say: an act that brings
// one about is an end, and never only the next step of an aim.
export class ProcessEnds {
  // Where the company is and has been, and what it knows, are ways to an end and none themselves.
  private static readonly been: readonly string[] = ['at', 'been', 'knows'];
  // Whether an act, as offered, would bring about one end of a situation the company has come to, that has others: all
  // that one of its ways still wants, and not a part of it, which is a step (OR-11192).
  static ending(at: ProcessSource, action: Operator): boolean {
    return !action.movement && this.open(at).some(wants =>
      wants.every(n => !!n.call && ProcessActs.advance(at, [this.wanted(n)!], action)));
  }
  // Whether what is waited on is one of the ends a situation may come to, whichever it is (OR-13863): something of each
  // way it may still be resolved is among it, and there is more than one.
  static choosing(at: ProcessSource, waits: readonly Call[]): boolean {
    const ways = this.open(at);
    return ways.length > 1
      && ways.every(w => w.some(n => this.done(n) && waits.some(x => Bringing.meets(n.call!, x))));
  }
  // What each way to an end still wants; none while a contested opening holds, whose own drama leads.
  private static open(at: ProcessSource): readonly Need[][] {
    return ProcessMemo.once(at, 'ends', () => {
      const forked = this.forked(at.module);
      if (!forked.length || ContestedOpening.holds(at)) { return []; }
      const records = new Map((at.module.semantic ?? []).map(r => [r.id, r]));
      return forked.filter(f => !at.world.test(f.core)
        && ProcessRecords.phase(at, records.get(f.record)!) !== 'before')
        .flatMap(f => f.ways.map(w => w.filter(n => !at.world.test(n.holds))).filter(w => w.some(n => this.done(n))));
    });
  }
  private static forked(module: Module): readonly Forked[] {
    return ProcessMemo.of(module, 'forked', () => (module.semantic ?? []).flatMap(r => r.input.kind !== 'situation' ? []
      : r.input.spec.incidents.flatMap((i, n) => {
        const core = r.requires[n]!, ways = !i.core ? [] : ProcessWays.of(module, core).filter(w =>
          ProcessActs.schemas(module, w.filter(x => this.done(x)).map(x => this.wanted(x)!), false).size > 0);
        return ways.length > 1 ? [{ record: r.id, core, ways }] : [];
      })));
  }
  // The fact a need turns on, and which way: to be so, or to be so no more (Bearing).
  private static wanted({ call, holds }: Need): Wanted | undefined {
    return call && { ...call, way: holds.kind === 'not' ? 'down' : 'up' };
  }
  // Whether a need is of something done, not of where the company is, has been or what it knows.
  private static done(n: Need): boolean { return !!n.call && !this.been.includes(n.call.name); }
}
