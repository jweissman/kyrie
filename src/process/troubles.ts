import { EntityIndex, ModuleWriter, Spatial, type Entity, type Objective } from 'kyr-lang';
import { InstalledBy } from '../installed-by';
import { ProcessNeeds } from './process-needs';
import type { ProcessSource, ProcessView } from './process-view';
import { Ways } from './ways';

// The troubles near where the company stands (OR-11113): those somebody has brought up to it unasked
// (data/rules/bonds.kyr), and the small stories open here. The small and near come first, then the far. In one of the
// adventures' own places there are none: what is theirs comes first there.
// here: an open story's own, or one told of here, at its door; told: brought up in the town the company is in still;
// known: brought up elsewhere.
export type TroubleNear = 'here' | 'told' | 'known';
// Each is worked out as it is asked of, and only for whom: a story's places want all it waits on, and that an index of
// every rule and act of the module, fifty of a first frame's milliseconds, made for a company that held no aim to put
// in order (OR-13587).
export class Troubles {
  static readonly none = new Troubles('', []);
  // Where the troubles told of are, by whether it is in this town they were: read as the first aim asks.
  private told?: ReadonlyMap<string, 'told' | 'known'>;
  private constructor(private readonly here: string, private readonly situations: readonly ProcessView[],
    private readonly campaign?: ProcessSource) {}
  static at(campaign: ProcessSource, here: string, situations: readonly ProcessView[]): Troubles {
    return new Troubles(here, situations, campaign);
  }
  // Whether a story is open here: come to and not over, and about this place. Its phase, a look at the world, first.
  // One walked away from is open again at its own place: come back to the mill with the answer, a company had been led
  // to the town's other work (OR-14233).
  private open(story: ProcessView): boolean {
    return !['done', 'before'].includes(story.phase) && story.places.includes(this.here);
  }
  // Whether an aim leads to where the company stands, or to somebody there: the gates, for the mill's story.
  private come(aim: Objective): boolean {
    return !!aim.toward?.some(to => to === this.here || this.campaign?.world.one('at', to) === this.here);
  }
  // The places each story open here is about.
  get places(): ReadonlySet<string> {
    return new Set(this.situations.filter(s => this.open(s)).flatMap(s => s.places));
  }
  // Which an aim is of, if any: an open story's own (here), or toward where a trouble brought up is. Somebody has just
  // said what ails them to a company come to their door, or somebody of the town has as it came in: that comes before
  // its own errand, until it goes from the town: with the own errand offered first, led lives had gone by it.
  near(aim: Objective | undefined): TroubleNear | undefined {
    if (!aim) { return undefined; }
    const by = InstalledBy.of(aim);
    if (this.campaign) { this.told ??= Troubles.broughtUp(this.campaign, this.here); }
    return by && this.situations.some(s => s.installation === by && (this.open(s) || this.come(aim))) ? 'here'
      : aim.toward?.map(p => this.told?.get(p)).find(t => !!t) ?? (this.doored(aim) ? 'here' : undefined);
  }
  // Whether it is of what somebody standing here has told the company, and a way from here goes straight into where it
  // leads. Told at the gates of Undley House of the lights in it, a company had been led in at them to look for a lost
  // sister, or away to the fallen stones, and the lights were nowhere on the page (OR-13855).
  private doored(aim: Objective): boolean {
    const { world: w, module } = this.campaign ?? {};
    if (!w || !module || !aim.toward?.length || !w.relates('toldBy')) { return false; }
    const told = Troubles.known(module, aim).some(f => w.related('toldBy', 'party')
      .some(({ args: [, who, fact] }) => fact === f && w.one('at', who!) === this.here));
    if (!told) { return false; }
    const byId = EntityIndex.of(module.entities).byId;
    return Ways.from({ world: w }, this.here).some(({ to }) =>
      Spatial.ancestry(byId, to).some(e => aim.toward!.includes(e.id)));
  }
  // The facts an aim rests on the company knowing.
  private static known(module: ProcessSource['module'], aim: Objective): string[] {
    return ProcessNeeds.parts(module, aim.when).flatMap(p => p.kind === 'call' && p.name === 'knows'
      && p.args[0] === 'party' ? [p.args[1]!] : []);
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
    const brought = Troubles.known(module, aim).filter(f => w.related('bringsUp').some(({ args: [who, fact] }) => fact === f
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
