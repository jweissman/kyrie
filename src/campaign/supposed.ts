import { type Operator, KeptReading, ModuleWriter, type World } from 'kyr-lang';
import type { CampaignView } from '../campaign-view';
import type { Changing } from '../record/event-delta';
import type { Campaign } from './campaign';
import { CampaignGrounding } from './campaign-grounding';
import { Membership } from './membership';

// The campaign as it would be read were the company standing at a place a way on, all else as it is: what a page there
// asks of the world is read ahead of it, given to no one, and found done by the step that comes there (OR-13110). It
// changes nothing of the campaign's: its world is another of the same line, never committed, and what is open there is
// worked out on a grounding of its own, by the campaign's operators, so that the campaign's own list is kept. What is
// kept of its readings is kept by what each read of the world (KeptReading), and holds at the step where none of that
// has been written since, as from any world of the line to another. It has been there, as it will have (supposed,
// VisitedPlaces): the country's chart, the ways known and each search of them are kept by where it has been, and were
// all worked out again behind the first step to a place (OR-13486).
export class Supposed implements CampaignView {
  readonly world: World;
  private readonly grounding: CampaignGrounding;
  private open?: readonly Operator[];
  readonly supposed: string;
  constructor(private readonly of: Campaign, place: string) {
    this.supposed = place;
    const actor = of.playerActor, here = actor && of.world.one('at', actor);
    this.world = !here || here === place ? of.world
      : of.world.apply([{ kind: 'retract', call: ModuleWriter.call('at', actor, here) },
        { kind: 'assert', call: ModuleWriter.call('at', actor, place) }]);
    this.grounding = new CampaignGrounding(of);
  }
  get readWorld(): CampaignView['readWorld'] { return KeptReading.memo.bind(KeptReading, this.world); }
  offered(): readonly Operator[] {
    return this.open ??= this.fitted(() => this.grounding.offered(this.world, this.player, this.of.operators)) ?? [];
  }
  // That worked out a few schemas at a time, so that a press is heard between them: a room no one has walked asks some
  // hundred of them anew, 60 ms of the first step into it on CI (OR-13486).
  static readonly piece = 64;
  *opening(): Generator<void> {
    const { schemaList } = this.of;
    for (let i = 0; i < schemaList.length; i += Supposed.piece) {
      void this.offeredOf(new Set(schemaList.slice(i, i + Supposed.piece).map(s => s.id)));
      yield;
    }
  }
  offeredOf(schemas: ReadonlySet<string>): readonly Operator[] | undefined {
    return this.fitted(() => this.grounding.some(this.world, this.player, this.of.operators, schemas));
  }
  private get player() { return this.of.actors.find(a => a.player); }
  private fitted(ask: () => readonly Operator[]): readonly Operator[] | undefined {
    return this.of.running && !this.of.command ? Membership.fitted(this.within(ask), this.of.readout) : undefined;
  }
  within<T>(run: () => T): T { return this.of.within(run); }
  changed(by: Changing) { return this.of.changed(by); }
  operator(id: string) { return this.of.operator(id); }
  fieldSeed(action: Operator) { return this.of.fieldSeed(action); }
  // The rest is the campaign's own, as it stands.
  get module() { return this.of.module; } get catalog() { return this.of.catalog; }
  get installations() { return this.of.installations; } get installed() { return this.of.installed; }
  get actors() { return this.of.actors; } get playerActor() { return this.of.playerActor; }
  get partyIds() { return this.of.partyIds; } get fighters() { return this.of.fighters; }
  get elapsed() { return this.of.elapsed; } get minutes() { return this.of.minutes; }
  get canonless() { return this.of.canonless; }
  get plainFaces() { return this.of.plainFaces; } get persistent() { return this.of.persistent; }
  get running() { return this.of.running; } get readout() { return this.of.readout; }
  get live() { return this.of.live; } get creatureStore() { return this.of.creatureStore; }
  get following() { return this.of.following; } get waits() { return this.of.waits; }
  get setAside() { return this.of.setAside; }
  get history() { return this.of.history; } get fighting() { return this.of.fighting; }
  get schemaList() { return this.of.schemaList; } get operators() { return this.of.operators; }
}
