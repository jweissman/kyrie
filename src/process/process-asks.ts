import { type Module, type Operator, ModuleWriter } from 'kyr-lang';
import { ProcessEnds } from './process-ends';
import { ProcessMemo } from './process-memo';
import type { ProcessSource } from './process-view';

// by: who has asked it, where the hour is theirs.
export interface Asking { here: boolean; left?: number; by?: string }

// What somebody who goes with the company has put to it (a favour: OR-11135): a story whose core is theirs ("what
// {asker} asks; of asker"). Each of its ends is an answer, waited for as the answer to a question just put is.
export class ProcessAsks {
  // Whether an act, as offered, would bring one such story to an end (ProcessEnds).
  static answers(at: ProcessSource, action: Operator): boolean {
    const story = action.identity?.installation;
    return !!story && this.asked(at).has(story) && ProcessEnds.ending(at, action);
  }
  // Where such an answer stands: here, where it was asked, and how many minutes are left to the hour it is wanted by
  // (favourBy, bonds.kyr's; a watch is ten).
  static stands(at: ProcessSource, action: Operator): Asking | undefined {
    if (!this.answers(at, action)) { return undefined; }
    const { world, playerActor: company } = at, asks = this.cores(at.module).filter(c =>
      c.story === action.identity!.installation);
    const by = !world.relates('askedFavour') ? undefined : asks.flatMap(c => c.of).find(who =>
      world.test(ModuleWriter.call('askedFavour', who)));
    return { here: asks.some(c => c.place && world.one('at', company!) === c.place), ...by ? { by, left:
      10 * (world.number(ModuleWriter.call('favourBy', by)) - world.number(ModuleWriter.call('watch', 'clock'))) } : {} };
  }
  // The stories, each by its installation, whose core is of one who goes with the company.
  private static asked(at: ProcessSource): ReadonlySet<string> {
    return ProcessMemo.once(at, 'asks', () => {
      const { world, playerActor: company } = at;
      return new Set(!company || !world.relates('travelsWith') ? [] : this.cores(at.module).filter(c => c.of.some(who =>
        world.test(ModuleWriter.call('travelsWith', who, company)))).map(c => c.story));
    });
  }
  private static cores(module: Module): readonly { story: string; place?: string; of: readonly string[] }[] {
    return ProcessMemo.of(module, 'cores', () => (module.semantic ?? []).flatMap(r => {
      if (r.input.kind !== 'situation' || !r.names?.installation) { return []; }
      const { spec } = r.input, { installation: story, entities } = r.names;
      return spec.incidents.filter(i => i.core).map(i => ({ story, of: i.of.map(id => entities[id] ?? id),
        ...spec.at ? { place: entities[spec.at] ?? spec.at } : {} }));
    }));
  }
}
