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
  // Whether one is wanted sooner than the company could rest and rise (favourBy, bonds.kyr's; a rest is six hours): it
  // is owed now, before any step of the aim's. A life led by the page, asked to have a bite cut out within eight hours,
  // was led on for two of them and then to a rest of six, and whoever had asked died of it while the company slept.
  static owed(at: ProcessSource, action: Operator): boolean {
    const { world, playerActor: company } = at, story = action.identity?.installation;
    if (!company || !world.relates('askedFavour') || !this.answers(at, action)) { return false; }
    const now = world.number(ModuleWriter.call('watch', 'clock'));
    return this.cores(at.module).some(c => c.story === story && c.of.some(who =>
      world.test(ModuleWriter.call('askedFavour', who))
      && world.number(ModuleWriter.call('favourBy', who)) - now <= ProcessAsks.rest));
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
  private static cores(module: Module): readonly { story: string; of: readonly string[] }[] {
    return ProcessMemo.of(module, 'cores', () => (module.semantic ?? []).flatMap(r =>
      r.input.kind !== 'situation' || !r.names?.installation ? [] : r.input.spec.incidents.filter(i => i.core)
        .map(i => ({ story: r.names!.installation, of: i.of.map(id => r.names!.entities[id] ?? id) }))));
  }
}
