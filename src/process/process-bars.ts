import { LineIndex, type Module, type Observation, type Operator, type Predicate, ModuleWriter } from 'kyr-lang';
import { ProcessMemo } from './process-memo';
import { ProcessNeeds } from './process-needs';
import type { ProcessBar, ProcessSource } from './process-view';

// An act that tells a fact, and its conditions that name no one of the company, each with whether it must hold.
interface Telling { act: Operator; ground: [boolean, Predicate][] }
// What bars a process from a fact it waits on: the fact is seen only once a thing is so (the reeve's receipt held up
// against the road-grant's seal, the grant read), and every change that would make it so asks what the company has not
// got (reading the grant wants lore: OR-175). Gone in, a warrior with the press-door open had read the steward's
// papers and gone back to the town, and the gold had led back in, again and again.
export class ProcessBars {
  // Each place where a fact it waits on is seen, and nothing that would teach one is open to the company there; never
  // of a fact another would teach it as the world stands (the steward reads the grant aloud: OR-8840).
  static of(at: ProcessSource, facts: readonly string[]): ProcessBar[] {
    const untaught = facts.filter(f => !this.teaching(at, f).length);
    const shown = LineIndex.of(at.module.observations).teaching(untaught).filter(o => o.place);
    return [...new Set(shown.map(o => o.place!))].flatMap(place => {
      const closed = shown.filter(o => o.place === place).map(o => this.closed(at, o));
      const first = closed.every(c => c) ? closed.flatMap(c => c!)[0] : undefined;
      return first ? [{ at: place, ...first }] : [];
    });
  }
  // Who would teach a fact it waits on, where that fact is seen only behind such a bar (a question's speaker).
  static teachers(at: ProcessSource, facts: readonly string[]): string[] {
    return facts.filter(f => {
      const seen = LineIndex.of(at.module.observations).teaching([f]).filter(o => o.place);
      return seen.length > 0 && seen.every(o => this.closed(at, o));
    }).flatMap(f => this.teaching(at, f).flatMap(a => a.speaker ?? []));
  }
  // The acts and questions whose own change is that the fact is known, each condition of theirs on the world that
  // names no one of the company holding now (a question once asked, a press shut, say otherwise).
  private static teaching(at: ProcessSource, fact: string): Operator[] {
    return (this.telling(at.module).get(fact) ?? [])
      .filter(({ ground }) => ground.every(([held, call]) => at.world.test(call) === held)).map(({ act }) => act);
  }
  // Every act by each fact its own change makes known, with those conditions of its: what the module alone says, for
  // as long as it is held (every act of the world had been gone through for each fact, in each world: OR-13451).
  private static telling(module: Module): ReadonlyMap<string, readonly Telling[]> {
    return ProcessMemo.of(module, 'acts by what they tell', () => {
      const by = new Map<string, Telling[]>();
      for (const act of module.actions ?? []) {
        const facts = new Set(act.success.flatMap(c => c.kind === 'assert' && c.call?.name === 'knows'
          && c.call.args[1] !== undefined ? [c.call.args[1]] : []));
        for (const fact of facts) { by.set(fact, [...by.get(fact) ?? [], { act, ground: this.ground(module, act) }]); }
      }
      return by;
    });
  }
  // The states of things an observation waits on, not so, each brought about only by changes that ask what the company
  // has not got. Nothing, where it would see it, or could bring it about.
  private static closed({ world: w, module, playerActor }: ProcessSource, o: Observation): Omit<ProcessBar, 'at'>[] | undefined {
    const wanting = ProcessNeeds.parts(module, o.when).flatMap(l => l.kind === 'call' && l.name === 'state'
      && !w.test(l) ? [l.args as [string, string]] : []);
    if (!wanting.length) { return undefined; }
    const out: Omit<ProcessBar, 'at'>[] = [];
    for (const [thing, state] of wanting) {
      const changes = w.related('changeTo').filter(r => r.args[1] === state && w.test(ModuleWriter.call('changeOf',
        r.args[0]!, thing))).map(r => r.args[0]!);
      if (!changes.length || changes.some(c => w.test(ModuleWriter.call('equippedFor', playerActor ?? 'party', c)))) {
        return undefined;
      }
      out.push({ thing, needs: [...new Set(changes.flatMap(c => w.related('needs').filter(r => r.args[0] === c)
        .map(r => r.args[1]!)))] });
    }
    return out;
  }
  // An act's conditions that name nothing of who does it nor where (no parameter, no unknown), each with whether it
  // must hold: those at the top of its conditions alone, never what lies under an "or".
  private static ground(module: Module, a: Operator): [boolean, Predicate][] {
    const named = new Set([...(a.parameters ?? []).map(p => p.name), 'actor']);
    return ProcessNeeds.parts(module, a.requires).flatMap((l): [boolean, Predicate][] => l.kind === 'call' ? [[true, l]]
      : l.kind === 'not' ? [[false, l.value]] : []).filter(([, p]) => this.free(p, named));
  }
  private static free(p: Predicate, named: Set<string>): boolean {
    return ProcessNeeds.reads(p).every(c => c.args.every(x => !named.has(x) && !x.startsWith('?')));
  }
}
