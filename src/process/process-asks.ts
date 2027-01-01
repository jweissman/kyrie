import { type Module, type Operator, type Value, ModuleWriter } from 'kyr-lang';
import { InstalledBy } from '../installed-by';
import { ProcessEnds } from './process-ends';
import { ProcessMemo } from './process-memo';
import type { ProcessSource } from './process-view';

// by: who has asked it, where the hour is theirs; again: that they have asked it again (insists, bonds.kyr's), and will
// not wait much longer.
export interface Asking { here: boolean; left?: number; by?: string; again?: true }
// A story by its installation, where it is staged, and whom its core is of.
interface Core { story: string; place?: string; of: readonly string[] }

// What somebody who goes with the company has put to it (a favour: OR-11135): a story whose core is theirs ("what
// {asker} asks; of asker"). Each of its ends is an answer, waited for as the answer to a question just put is.
export class ProcessAsks {
  // Whether an act, as offered, would bring one such story to an end (ProcessEnds).
  static answers(at: ProcessSource, action: Operator): boolean {
    const story = action.identity?.installation;
    return !!this.put(at, action) || !!story && this.asked(at).has(story) && ProcessEnds.ending(at, action);
  }
  // Or a question one of them has put with no story of its own (asks, people.kyr's: a share in place of a wage), by
  // any act said to them that reads it: who has put it. On kite one had asked for a share, and none of the four rows
  // of the page was to answer her (OR-13996).
  private static put(at: ProcessSource, { speaker, requires }: Operator): string | undefined {
    const { world, playerActor: company } = at;
    if (!speaker || !company || !world.relates('asks') || !world.relates('travelsWith')) { return undefined; }
    let reads = false;
    ModuleWriter.conditionCalls(requires, c => { reads ||= c.name === 'asks' && c.args[0] === speaker; return c; });
    return reads && ['asks', 'travelsWith'].every(n => world.test(ModuleWriter.call(n, speaker, company)))
      ? speaker : undefined;
  }
  // Where such an answer stands: here, where it was asked, and how many minutes are left to the hour it is wanted by
  // (favourBy, bonds.kyr's; a watch is ten).
  static stands(at: ProcessSource, action: Operator): Asking | undefined {
    if (!this.answers(at, action)) { return undefined; }
    const put = this.put(at, action);
    // Put to the company wherever it goes, and at no hour: it is led to as one asked again is.
    if (put) { return { here: false, by: put, again: true }; }
    const { world, playerActor: company } = at, asks = this.cores(at.module).filter(c =>
      c.story === action.identity!.installation);
    const [by, wanted] = !world.relates('askedFavour') ? [] : asks.flatMap(c => c.of).flatMap(who => {
      const end = world.test(ModuleWriter.call('askedFavour', who)) ? ModuleWriter.call('favourBy', who)
        : this.wanted(at, action.identity!.installation!, who);
      return end ? [[who, world.number(end)] as const] : [];
    })[0] ?? [];
    return { here: asks.some(c => c.place && world.one('at', company!) === c.place), ...by ? { by, left:
      10 * (wanted! - world.number(ModuleWriter.call('watch', 'clock'))) } : {},
    ...by && world.test(ModuleWriter.call('insists', by, company!)) ? { again: true as const } : {} };
  }
  // The hour something only now asked is wanted by, which its story writes at the company's next act: read of what it
  // is to write (`{asker} wants it within 4 hours`, scene.mercy). Asked as the company came in hurt to the shrine, a
  // letter to be read in four hours had no hour on that page, which led to a bed for the night over it, and a carter
  // had read it by the morning.
  private static wanted({ module }: ProcessSource, story: string, who: string): Value | undefined {
    const rule = module.rules?.find(r => InstalledBy.of(r) === story && r.effects.some(e =>
      e.kind === 'assert' && e.call.name === 'askedFavour' && e.call.args[0] === who));
    const set = rule?.effects.find(e => e.kind === 'set' && e.call.name === 'favourBy');
    return set?.kind === 'set' ? set.value : undefined;
  }
  // Who has asked something of the company so far, of those who go with it, answered or not: known from their story as
  // it comes in, on the leg it is asked on, where the rules write that it was asked (askedFavour) only at the next.
  static askers(at: ProcessSource): readonly string[] { return [...this.asked(at).values()]; }
  // Whether a story, by its installation, is what one of them has asked.
  static asking(at: ProcessSource, story: string): boolean { return this.asked(at).has(story); }
  // The story by which somebody still waits on an answer, of those offered, and where they asked it, if the company is
  // there no longer (away): none, once they are answered.
  static unanswered(at: ProcessSource, who: string, offered: readonly Operator[]):
    { story: string; away?: string } | undefined {
    const asked = this.asked(at), { world, module, playerActor: company } = at;
    const core = this.cores(module).find(c => asked.get(c.story) === who
      && offered.some(a => a.identity?.installation === c.story && this.answers(at, a)));
    return core && { story: core.story, ...core.place && core.place !== world.one('at', company!) ? { away: core.place } : {} };
  }
  // Who has asked it again (insists), and will not wait much longer.
  static insisting({ world }: ProcessSource): readonly string[] {
    return world.relates('insists') ? world.related('insists').map(r => r.args[0]!) : [];
  }
  // The stories, each by its installation, whose core is of one who goes with the company, and who that is.
  private static asked(at: ProcessSource): ReadonlyMap<string, string> {
    return ProcessMemo.once(at, 'asks', () => {
      const { world, module, playerActor: company } = at;
      return new Map(!company || !world.relates('travelsWith') ? [] : this.cores(module).flatMap(c => {
        const by = c.of.find(who => world.test(ModuleWriter.call('travelsWith', who, company)));
        return by ? [[c.story, by] as const] : [];
      }));
    });
  }
  private static cores(module: Module): readonly Core[] {
    return ProcessMemo.of(module, 'cores', () => (module.semantic ?? []).flatMap(r => {
      if (r.input.kind !== 'situation' || !r.names?.installation) { return []; }
      const { spec } = r.input, { installation: story, entities } = r.names;
      return spec.incidents.filter(i => i.core).map(i => ({ story, of: i.of.map(id => entities[id] ?? id),
        ...spec.at ? { place: entities[spec.at] ?? spec.at } : {} }));
    }));
  }
}
