import { type Change, DeclaredReads, type Operator, ModuleWriter } from 'kyr-lang';
import type { CampaignView } from '../campaign-view';

type From = Pick<CampaignView, 'world' | 'module' | 'playerActor' | 'offered'>;
type Company = Pick<From, 'world' | 'playerActor'>;
// Someone here who does not let the company be, and could be fought (a band holding a road), and an act of the world's
// that would have them let it be: its success asserts that they tolerate whoever does it (a toll paid, the sergeant
// talked round). Known by what the acts do, never by a module's name for them: any keeper whose standing an act
// changes. Whether they stand in the way of an undertaking is the record's to say (Recourses.demand).
export class Demands {
  // Who holds the place the company stands in so.
  static keepers(from: From): string[] {
    return [...new Set(this.threats(from, from.offered()))]
      .filter(g => from.module.actions.some(a => this.lets(a, [g])));
  }
  // The act on offer that would have one of them let the company by: a sure one before one on a check (the toll before
  // the talk).
  static met(from: From, keepers: readonly string[]): string | undefined {
    const meet = from.offered().filter(o => this.lets(o, keepers));
    return (meet.find(o => !o.resolve) ?? meet[0])?.id;
  }
  // Those that acts on offer would fight and that do not let the company be: they hold up a journey and an aim alike.
  // Known by the act and by whom it binds, both of which stand, whatever a choice of the page's is called.
  static threats({ world, playerActor }: Company, acts: readonly Operator[]): string[] {
    return acts.filter(a => a.schema === 'attack').map(a => a.bindings?.opponent ?? '')
      .filter(g => g && !this.tolerated({ world, playerActor }, g));
  }
  // Whether one who could be fought lets the company be, as it shows: no threat to it. Read of the world as it stands.
  static tolerated({ world: w, playerActor: actor = 'party' }: Company, group: string): boolean {
    return w.relates('tolerates') && w.test(ModuleWriter.call('tolerates', group, actor));
  }
  // Whether it would go back to its refuge from what the company brings, as it is come in to (inhabitants.kyr's
  // temper_shies: the king under the mound, from daylight kept in a jar): no fight with it lies on the way in.
  static cows({ world: w, playerActor: actor = 'party' }: Company, group: string): boolean {
    const refuge = DeclaredReads.optional(w, 'refuge', group)[0]?.args[1];
    return !!refuge && w.one('at', group) !== refuge && DeclaredReads.optional(w, 'fears', group)
      .some(f => w.relates('capable') && w.test(ModuleWriter.call('capable', actor, f.args[1]!)));
  }
  private static lets({ success }: { success?: readonly Change[] }, keepers: readonly string[]): boolean {
    return !!success?.some(c => c.kind === 'assert' && c.call.name === 'tolerates'
      && keepers.includes(c.call.args[0] ?? ''));
  }
}
