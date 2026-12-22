import { type Module, type Objective, type WorldRule, ModuleWriter } from 'kyr-lang';
import { ProcessMemo } from './process-memo';
import type { ProcessSource } from './process-view';

// Where what a process waits on comes true by the company standing somewhere (CL-65: the barrow's crown, held, is
// "brought up" by a rule that wants only the company in daylight with it: Rule _brought when at(party, ?p) and not
// unlit(?p) and not dark() and ownedItem(_heart, ?m)).
export class ProcessStanding {
  // The rules that make so what it reads, and want the company standing somewhere.
  static rules({ module, playerActor }: ProcessSource, of: Objective): readonly WorldRule[] {
    const actor = playerActor ?? 'party';
    return ProcessMemo.of(module, `standing|${of.id}|${actor}`, () => this.read(module, of, actor));
  }
  private static read(module: Module, of: Objective, actor: string): WorldRule[] {
    const reads = new Set<string>();
    ModuleWriter.conditionCalls(of.when, c => { reads.add(c.name); return c; });
    // Only an author's own relation (installed, so named <module>__…): the shared rules' (been, where anyone has
    // stood) are true wherever the company goes, and had led the survey of a hold out of it.
    return (module.rules ?? []).filter(r => r.effects.some(e => e.kind === 'assert' && reads.has(e.call.name)
      && e.call.name.includes('__')) && this.stands(r, actor));
  }
  private static stands(r: WorldRule, actor: string): boolean {
    let placed = false;
    ModuleWriter.conditionCalls(r.when, c => {
      placed ||= c.name === 'at' && [actor, 'party'].includes(c.args[0]!) && c.args[1]!.startsWith('?');
      return c;
    });
    return placed;
  }
  // Whether one of them would hold, the company moved to a place (and, by day, the night lifted).
  static at(from: ProcessSource, of: Objective, place: string, day: boolean): boolean {
    const rules = this.rules(from, of), actor = from.playerActor ?? 'party', here = from.world.one('at', actor);
    if (!rules.length || !here) { return false; }
    const moved = from.world.apply([{ kind: 'retract', call: ModuleWriter.call('at', actor, here) },
      { kind: 'assert', call: ModuleWriter.call('at', actor, place) },
      ...day ? [{ kind: 'retract' as const, call: ModuleWriter.call('dark') }] : []]);
    return rules.some(r => moved.test(r.when));
  }
}
