import { Spatial } from 'kyr-lang';
import type { Itinerary } from './itinerary';
import { KnownWays, type Reached } from './known-ways';
import { LandModel } from './land-model';

// What a frame needs of the leads it may offer, and no more (Itineraries.framed, OR-11326): one within the hex planned,
// as its row draws it; of one beyond, that it can be come to, as a plan would find, its legs left to the map, which
// draws them (Itineraries.charted). It is told from the one search of the known ways the page has made already
// (Itineraries.reach): the open country is searched for none of it, which was most of what a page of a life with the
// map had cost.
export class FrameLeads {
  // by: Itineraries' own, of a place: whether a journey to it is laid across the open country (roams), and its plan.
  private constructor(private readonly by: Reached & { roams: (id: string) => boolean;
    plan: (id: string) => Itinerary | undefined }) {}
  static laying(ways: Reached, by: { roams: (id: string) => boolean; plan: (id: string) => Itinerary | undefined }):
    { lay: (id: string) => Itinerary | undefined } {
    const leads = new FrameLeads({ ...ways, ...by });
    return { lay: leads.lay.bind(leads) };
  }
  private lay(id: string): Itinerary | undefined {
    // One a single way off is that step, which is no journey to set out for (see Itineraries.destinations).
    const { steps, byId } = this.by, step = steps.find(s => KnownWays.within(byId, s.to, id)), name = this.by.name(id);
    if (step) { return { id, to: step.to, name, legs: [step], minutes: step.minutes }; }
    if (!this.by.leaves([id])) { return this.by.plan(id); }
    // About as far as it is by the ways known, so that of two the nearer is still said first.
    return this.comes(id) || this.toward(id) ? { id, to: id, name, legs: [], minutes: 0, beyond: true,
      about: this.minutes(id) } : undefined;
  }
  private minutes(id: string): number {
    const { tree, byId } = this.by, at = KnownWays.firstWithin(tree, byId, id);
    return at === undefined ? Number.MAX_SAFE_INTEGER : tree.best.get(at)!.minutes;
  }
  // Whether a journey comes to it: by the ways known; or, across the open country, where it is a stretch of that, or a
  // way goes into it from one, or from somewhere the known ways come to.
  private comes(id: string): boolean {
    if (KnownWays.firstWithin(this.by.tree, this.by.byId, id)) { return true; }
    return this.by.roams(id) && (LandModel.tract.test(id) ? this.by.placed(id) : this.entered(id));
  }
  private entered(id: string): boolean {
    const ways = this.by.ways.filter(w => w.status !== 'blocked'), into = new Set<string>();
    for (let had = -1; had !== into.size;) {
      had = into.size;
      for (const { from, to } of ways) {
        if (into.has(from) || !this.leads({ into, id }, to)) { continue; }
        if (this.by.tree.best.has(from) || LandModel.tract.test(from)) { return true; }
        into.add(from);
      }
    }
    return this.struck().some(this.leads.bind(this, { into, id }));
  }
  // Whether a place is the one asked for, or in it, or has a way that comes to it (into).
  private leads({ into, id }: { into: ReadonlySet<string>; id: string }, at: string): boolean {
    return into.has(at) || KnownWays.within(this.by.byId, at, id);
  }
  // The places a stretch of the open country goes into over the land itself, as a journey across it goes (ChartModel).
  private struck(): string[] {
    return this.into ??= this.by.overland().filter(w => LandModel.tract.test(w.from) && !LandModel.tract.test(w.to))
      .map(w => w.to);
  }
  private into?: string[];
  // Or toward it, as far as the wild country it is said to lie in (Itineraries.toward).
  private toward(id: string): boolean {
    const { byId, at } = this.by;
    const wild = Spatial.ancestry(byId, id).slice(1).filter(e => e.space?.kind === 'wilderness');
    const here = wild.findIndex(e => KnownWays.within(byId, at, e.id));
    return (here < 0 ? wild : wild.slice(0, here)).some(e => this.comes(e.id));
  }
}
