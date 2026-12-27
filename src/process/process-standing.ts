import { type Module, type Objective, type WorldRule, KyrObjectives, ModuleWriter } from 'kyr-lang';
import { InstalledBy } from '../installed-by';
import { ProcessMemo } from './process-memo';
import type { ProcessSource } from './process-view';
import { Writers } from './writers';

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
    ModuleWriter.conditionCalls(KyrObjectives.ending(of), c => { reads.add(c.name); return c; });
    // Only an author's own relation (an installation's): the shared rules' (been, where anyone has stood) are true
    // wherever the company goes, and had led the survey of a hold out of it.
    const own = new Set(module.relations.filter(r => reads.has(r.name) && InstalledBy.of(r)).map(r => r.name));
    return Writers.rules(module, own).filter(r => r.effects.some(e => e.kind === 'assert' && own.has(e.call.name))
      && this.stands(r, actor));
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
