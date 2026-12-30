import { EntityIndex, ModuleWriter, Spatial, type Entity, type Objective } from 'kyr-lang';
import { InstalledBy } from '../installed-by';
import { ProcessNeeds } from './process-needs';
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
    // Its phase is a look at the world; its places want what it waits on worked out: asked of those open alone.
    const open = situations.filter(s => !['left', 'done', 'before'].includes(s.phase) && s.places.includes(here));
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
  // The facts an aim rests on the company knowing that somebody brought up to it unasked, of somewhere past the streets
  // they were told of in, and that it has not chosen since to go and see about (seeks: DR-541); none, where it has any.
  // One of the town itself is an offer made there: the crypt under the church, and not the mill in the town's wood.
  static unsought({ world: w, module, playerActor = 'party' }: ProcessSource, aim: Objective): string[] {
    if (!w.relates('bringsUp') || !w.relates('seeks')) { return []; }
    const { byId } = EntityIndex.of(module.entities);
    const facts = ProcessNeeds.parts(module, aim.when).flatMap(p => p.kind === 'call' && p.name === 'knows'
      && p.args[0] === 'party' ? [p.args[1]!] : []);
    const brought = facts.filter(f => w.related('bringsUp').some(({ args: [who, fact] }) => fact === f
      && w.related('leadsTo', f).some(r => this.ground(byId, r.args[1]) !== this.ground(byId, w.one('at', who!)))));
    return brought.some(f => w.test(ModuleWriter.call('seeks', playerActor, f))) ? [] : brought;
  }
  // The town a place stands in, or the site or country out of its streets.
  private static ground(byId: ReadonlyMap<string, Entity>, place?: string): string | undefined {
    const grounds = ['settlement', 'site', 'wilderness'];
    return place && Spatial.ancestry(byId, place).find(e => grounds.includes(e.space?.kind ?? ''))?.id;
  }
  private static town(byId: ReadonlyMap<string, Entity>, place?: string): string | undefined {
    return place && Spatial.ancestry(byId, place).find(e => e.space?.kind === 'settlement')?.id;
  }
}
