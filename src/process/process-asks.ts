import { type Module, type Operator, ModuleWriter } from 'kyr-lang';
import { ProcessEnds } from './process-ends';
import { ProcessMemo } from './process-memo';
import type { ProcessSource } from './process-view';

// What somebody who goes with the company has put to it (a favour: OR-11135): a story whose core is theirs ("what
// {asker} asks; of asker"). Each of its ends is an answer, waited for as the answer to a question just put is.
export class ProcessAsks {
  // Whether an act, as offered, would bring one such story to an end (ProcessEnds).
  static answers(at: ProcessSource, action: Operator): boolean {
    const story = action.identity?.installation;
    return !!story && this.asked(at).has(story) && ProcessEnds.ending(at, action);
  }
  // Where such an answer stands: owed, wanted sooner than the company could rest and rise (favourBy, bonds.kyr's; a rest
  // is six hours), before any step of the aim's; here, where it was asked; else away, to be given when they are looked
  // for, and no row of a page's own. A life led by the page, asked to have a bite cut out within eight hours, was
  // led on for two of them and then to a rest of six, and whoever had asked died of it while the company slept; and
  // its two answers beside every page after were fourteen pages of one thing.
  static stands(at: ProcessSource, action: Operator): 'owed' | 'here' | 'away' | undefined {
    if (!this.answers(at, action)) { return undefined; }
    const { world, playerActor: company } = at, now = world.number(ModuleWriter.call('watch', 'clock'));
    const asks = this.cores(at.module).filter(c => c.story === action.identity!.installation);
    const soon = world.relates('askedFavour') && asks.some(c => c.of.some(who =>
      world.test(ModuleWriter.call('askedFavour', who))
      && world.number(ModuleWriter.call('favourBy', who)) - now <= ProcessAsks.rest));
    return soon ? 'owed' : asks.some(c => c.place && world.one('at', company!) === c.place) ? 'here' : 'away';
  }
  private static readonly rest = 6 * 6;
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
