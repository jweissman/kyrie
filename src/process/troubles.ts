import { EntityIndex, Spatial, type Entity, type Objective } from 'kyr-lang';
import { InstalledBy } from '../installed-by';
import type { ProcessSource, ProcessView } from './process-view';

// The troubles near where the company stands (OR-11113): those somebody has brought up to it unasked
// (data/rules/bonds.kyr), and the small stories open here. The small and near come first, then the far. In one of the
// adventures' own places there are none: what is theirs comes first there.
// here: an open story's own; told: brought up in the town the company is in still; known: brought up elsewhere.
export type TroubleNear = 'here' | 'told' | 'known';
export class Troubles {
  static readonly none = new Troubles(new Set(), new Set(), new Map());
  // Of the stories open here (a Situation about this place, come to and not over), the places each is about, and what
  // installed it; and where the troubles told of are, by whether it is in this town they were.
  private constructor(readonly places: ReadonlySet<string>, private readonly open: ReadonlySet<string>,
    private readonly told: ReadonlyMap<string, 'told' | 'known'>) {}
  static at(campaign: ProcessSource, here: string, situations: readonly ProcessView[]): Troubles {
    const open = situations.filter(s => s.places.includes(here) && !['left', 'done', 'before'].includes(s.phase));
    return new Troubles(new Set(open.flatMap(s => s.places)), new Set(open.flatMap(s => s.installation ?? [])),
      this.broughtUp(campaign, here));
  }
  // Which an aim is of, if any: an open story's own (here), or toward where a trouble brought up is. Somebody has just
  // said what ails them to a company come to their door, or somebody of the town has as it came in: that comes before
  // its own errand, until it goes from the town: with the own errand offered first, led lives had gone by it.
  near(aim: Objective | undefined): TroubleNear | undefined {
    return !aim ? undefined : this.open.has(InstalledBy.of(aim) ?? '') ? 'here'
      : aim.toward?.map(p => this.told.get(p)).find(t => !!t);
  }
  private static broughtUp({ world: w, module }: ProcessSource, here: string): Map<string, 'told' | 'known'> {
    const byId = EntityIndex.of(module.entities).byId, out = new Map<string, 'told' | 'known'>();
    if (!w.relates('bringsUp')) { return out; }
    const known = new Set(w.related('knows', 'party').map(r => r.args[1]!)), at = this.town(byId, here);
    for (const [who, fact] of w.related('bringsUp').map(r => r.args)) {
      const near = known.has(fact!) && !!at && this.town(byId, w.one('at', who!)) === at ? 'told' : 'known';
      for (const r of known.has(fact!) ? w.related('leadsTo', fact!) : []) { out.set(r.args[1]!, near); }
    }
    return out;
  }
  private static town(byId: ReadonlyMap<string, Entity>, place?: string): string | undefined {
    return place && Spatial.ancestry(byId, place).find(e => e.space?.kind === 'settlement')?.id;
  }
}
