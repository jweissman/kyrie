import { type Entity, EntityIndex, ObservationText, Spatial } from 'kyr-lang';
import type { CampaignView } from '../campaign-view';
import type { Itinerary } from './itinerary';
import { KnownWays, type Leg, type Tree } from './known-ways';
import { LandModel } from './land-model';
import { Overland } from './overland';
import { Passages } from './passages';

// What a frame needs of the leads it may offer, and no more (Itineraries.framed, OR-11326): one within the hex planned,
// as its row draws it; of one beyond, that it can be come to, as a plan would find, its legs left to the map, which
// draws them (Itineraries.charted). It is told from the one search of the known ways the page has made already
// (Itineraries.reach): the open country is searched for none of it, which was most of what a page of a life with the
// map had cost.
export class FrameLeads {
  private readonly byId: Map<string, Entity>;
  private readonly tree: Tree;
  // The clear ways from here, the quickest first.
  private readonly steps: Leg[];
  // roams, plan: Itineraries' own, of a place (whether a journey to it is laid across the open country; its plan).
  private constructor(private readonly campaign: CampaignView, private readonly at: string,
    private readonly by: { roams: (id: string) => boolean; plan: (id: string) => Itinerary | undefined }) {
    this.byId = EntityIndex.of(campaign.module.entities).byId;
    this.tree = KnownWays.tree(campaign, at);
    this.steps = KnownWays.every(campaign).filter(w => w.from === at && w.status === 'open')
      .map(w => ({ passage: w.passage, way: w.name, from: at, to: w.to, minutes: Overland.minutes(campaign, w) }))
      .sort((a, b) => a.minutes - b.minutes);
  }
  static laying(campaign: CampaignView, at: string, by: { roams: (id: string) => boolean;
    plan: (id: string) => Itinerary | undefined }): { lay: (id: string) => Itinerary | undefined } {
    const leads = new FrameLeads(campaign, at, by);
    return { lay: leads.lay.bind(leads) };
  }
  private lay(id: string): Itinerary | undefined {
    // One a single way off is that step, which is no journey to set out for (see Itineraries.destinations).
    const step = this.steps.find(s => KnownWays.within(this.byId, s.to, id));
    if (step) { return { id, to: step.to, name: this.name(id), legs: [step], minutes: step.minutes }; }
    if (!Passages.leaves(this.campaign.module, this.at, [id])) { return this.by.plan(id); }
    // About as far as it is by the ways known, so that of two the nearer is still said first.
    return this.comes(id) || this.toward(id) ? { id, to: id, name: this.name(id), legs: [], minutes: 0, beyond: true,
      about: this.minutes(id) } : undefined;
  }
  private name(id: string): string { return ObservationText.label(this.campaign.world, id); }
  private minutes(id: string): number {
    const at = KnownWays.firstWithin(this.tree, this.byId, id);
    return at === undefined ? Number.MAX_SAFE_INTEGER : this.tree.best.get(at)!.minutes;
  }
  // Whether a journey comes to it: by the ways known; or, across the open country, where it is a stretch of that, or a
  // way goes into it from one, or from somewhere the known ways come to.
  private comes(id: string): boolean {
    if (KnownWays.firstWithin(this.tree, this.byId, id)) { return true; }
    return this.by.roams(id) && (LandModel.tract.test(id) ? Overland.placed(this.campaign, id) : this.entered(id));
  }
  private entered(id: string): boolean {
    const ways = KnownWays.every(this.campaign).filter(w => w.status !== 'blocked'), into = new Set<string>();
    for (let had = -1; had !== into.size;) {
      had = into.size;
      for (const { from, to } of ways) {
        if (into.has(from) || !this.leads({ into, id }, to)) { continue; }
        if (this.tree.best.has(from) || LandModel.tract.test(from)) { return true; }
        into.add(from);
      }
    }
    return FrameLeads.struck(this.campaign).some(this.leads.bind(this, { into, id }));
  }
  // Whether a place is the one asked for, or in it, or has a way that comes to it (into).
  private leads({ into, id }: { into: ReadonlySet<string>; id: string }, at: string): boolean {
    return into.has(at) || KnownWays.within(this.byId, at, id);
  }
  // The places a stretch of the open country goes into over the land itself, as a journey across it goes (ChartModel).
  private static struck({ world }: CampaignView): string[] {
    return world.related('connects').filter(({ args: [way, from, to] }) => LandModel.tract.test(from!)
      && !LandModel.tract.test(to!) && world.one('passageKind', way!) === 'way_overland').map(c => c.args[2]!);
  }
  // Or toward it, as far as the wild country it is said to lie in (Itineraries.toward).
  private toward(id: string): boolean {
    const wild = Spatial.ancestry(this.byId, id).slice(1).filter(e => e.space?.kind === 'wilderness');
    const here = wild.findIndex(e => KnownWays.within(this.byId, this.at, e.id));
    return (here < 0 ? wild : wild.slice(0, here)).some(e => this.comes(e.id));
  }
}
