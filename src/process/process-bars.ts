import { type Call, type Observation, type Operator, type Predicate, ModuleWriter } from 'kyr-lang';
import type { ProcessBar, ProcessSource } from './process-view';

// What bars a process from a fact it waits on: the fact is seen only once a thing is so (the reeve's receipt held up
// against the road-grant's seal, the grant read), and every change that would make it so asks what the company has not
// got (reading the grant wants lore: OR-175). Gone in, a warrior with the press-door open had read the steward's
// papers and gone back to the town, and the gold had led back in, again and again.
export class ProcessBars {
  // Each place where a fact it waits on is seen, and nothing that would teach one is open to the company there; never
  // of a fact another would teach it as the world stands (the steward reads the grant aloud: OR-8840).
  static of(at: ProcessSource, facts: readonly string[]): ProcessBar[] {
    const untaught = facts.filter(f => !this.teaching(at, f).length);
    const shown = (at.module.observations ?? []).filter(o => o.place && o.teaches && untaught.includes(o.teaches));
    return [...new Set(shown.map(o => o.place!))].flatMap(place => {
      const closed = shown.filter(o => o.place === place).map(o => this.closed(at, o));
      const first = closed.every(c => c) ? closed.flatMap(c => c!)[0] : undefined;
      return first ? [{ at: place, ...first }] : [];
    });
  }
  // Who would teach a fact it waits on, where that fact is seen only behind such a bar (a question's speaker).
  static teachers(at: ProcessSource, facts: readonly string[]): string[] {
    return facts.filter(f => {
      const seen = (at.module.observations ?? []).filter(o => o.teaches === f && o.place);
      return seen.length > 0 && seen.every(o => this.closed(at, o));
    }).flatMap(f => this.teaching(at, f).flatMap(a => a.speaker ?? []));
  }
  // The acts and questions whose own change is that the fact is known, each condition of theirs on the world that
  // names no one of the company holding now (a question once asked, a press shut, say otherwise).
  private static teaching(at: ProcessSource, fact: string): Operator[] {
    return (at.module.actions ?? []).filter(a => a.success.some(c => c.kind === 'assert'
      && c.call?.name === 'knows' && c.call.args[1] === fact)
      && this.ground(a).every(([held, call]) => at.world.test(call) === held));
  }
  // The states of things an observation waits on, not so, each brought about only by changes that ask what the company
  // has not got. Nothing, where it would see it, or could bring it about.
  private static closed({ world: w, playerActor }: ProcessSource, o: Observation): Omit<ProcessBar, 'at'>[] | undefined {
    const wanting = this.leaves(o.when).flatMap(l => l.kind === 'call' && l.name === 'state'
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
  private static ground(a: Operator): [boolean, Call][] {
    const named = new Set([...(a.parameters ?? []).map(p => p.name), 'actor']);
    return this.leaves(a.requires).flatMap((l): [boolean, Call][] => l.kind === 'call'
      ? this.free(l, named) ? [[true, l]] : []
      : l.kind === 'not' && l.value.kind === 'call' && this.free(l.value, named) ? [[false, l.value]] : []);
  }
  private static free(c: Call, named: Set<string>): boolean {
    return c.args.every(x => !named.has(x) && !x.startsWith('?'));
  }
  private static leaves(p: Predicate | undefined): Predicate[] {
    if (!p) { return []; }
    return p.kind === 'and' ? [...this.leaves(p.left), ...this.leaves(p.right)] : [p];
  }
}
