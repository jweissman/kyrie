// Layer: the generic player (presentation). Knows no setting; reads the world as the company stands in it.
import { type Entity, type World, Discovery, EntityIndex, KyrObservations, ModuleWriter, ObservationText, QueryIndex,
  Spatial } from 'kyr-lang';
import type { CampaignView } from '../campaign-view';
import { Nearby, type There } from '../campaign/nearby';
import { ReadoutReads } from '../campaign/readout-reads';
import { WornSlots } from './worn-slots';

type Observations = ReturnType<typeof KyrObservations.read>;
// Where the company stands, as it perceives it: who it is, the place (none where it is nowhere, or not in a place),
// whether it perceives anything, and whether it is too dark there to see.
// (fallen: and whose light fell with them, in words).
export interface Standing { actor: string; world: World; location?: Entity; perceiving: boolean; dark: boolean;
  fallen?: string }

// Who and what is here, and what is sensed here, as the company perceives it (PlayerView.perceive's), without the rows
// on offer nor the rest of what is perceived: the attention where a leg comes asks only whether a sign perceived is
// new, and whose it is (AttentionReads, OR-5412), and the whole perception had worked out the whole frame to say it.
export class Presence {
  static readonly darkness = { id: 'darkness', text: 'It is pitch dark. Without a light you can see nothing.' };
  static stand(campaign: CampaignView, actor: string): Standing {
    const world = campaign.world, at = world.one('at', actor);
    const place = at === undefined ? undefined : ObservationText.entity(world, at);
    const location = place?.type === 'place' ? place : undefined;
    const dark = !!location && this.benighted(world, actor, location.id), fallen = dark && this.fallen(campaign);
    return { actor, world, ...location ? { location } : {}, perceiving: this.test(world, 'able', actor), dark,
      ...fallen ? { fallen } : {} };
  }
  // A light that fell with whoever bore it, where the company is in the dark for it: the dark says why. A candle with
  // half an hour left had given way to "It is pitch dark" with no word between, its bearer down (OR-13156).
  private static fallen(campaign: CampaignView): string | undefined {
    const ids = campaign.partyIds, party = ReadoutReads.creatures(campaign).filter(c => ids.includes(c.id));
    for (const c of party.filter(m => m.state.hp <= 0)) {
      const flame = Object.keys(WornSlots.flames).find(k => c.state.conditions.some(s => s.id === k));
      if (flame) {
        const own = c.id === ids[0];
        return `${own ? 'You have' : `${c.name} has`} fallen, and ${own ? 'your' : 'the'} ${WornSlots.flames[flame]!} is out.`;
      }
    }
    return undefined;
  }
  // What is sensed where the company is: in an unlit place without a light, what is said here goes unseen; who is
  // here, and what sounds, is heard. Nothing where the company perceives nothing, or is nowhere.
  static sensed({ actor, world, location, perceiving, dark, fallen }: Standing): Observations {
    if (!perceiving || !location) { return []; }
    const darkness = fallen ? { ...this.darkness, text: `${fallen} ${this.darkness.text}` } : this.darkness;
    return [...dark ? [darkness] : [], ...KyrObservations.read(world, actor, dark, Nearby)];
  }
  // Which of these are in view, as the whole perception has it (Knowing.inView): the company, where it is and what
  // that is within, whoever is here, its members and what they carry. Each asked alone, not everyone who could be
  // here worked out.
  static viewed(campaign: CampaignView, ids: readonly string[]): Set<string> {
    const s = this.stand(campaign, campaign.playerActor!), { actor, location } = s, read = campaign.readout;
    const byId = EntityIndex.of(campaign.module.entities).byId;
    // Where it is within, by the module's own entities: what the world presents of each is its words, not its space.
    const ancestry = location?.space ? Spatial.ancestry(byId as Map<string, Entity>, location.id) : [];
    const own = new Set([actor, ...location ? [location.id] : [], ...ancestry.map(e => e.id),
      ...campaign.fighters.map(f => f.id), ...read.creatures.filter(c => read.partyIds.includes(c.id))
        .flatMap(c => (c.state.inventory ?? []).map(i => i.id))]);
    const near = ids.some(id => !own.has(id)) && location && s.perceiving ? this.nearby(s.world, location.id)
      : undefined;
    const there = near ? Nearby.there(s.world, location!.id) : undefined;
    return new Set(ids.filter(id => own.has(id) || (near?.has(id) && byId.has(id)
      && this.at(campaign, byId.get(id)!, { actor, here: location!.id, dark: s.dark, there }))));
  }
  // Whoever and whatever is here to be looked at more closely, in the module's order: not every entity there is.
  static here(campaign: CampaignView, actor: string, here: string, dark: boolean): Entity[] {
    const at = { actor, here, dark, discovery: Discovery.supported(campaign.module),
      there: Nearby.there(campaign.world, here) };
    return EntityIndex.of(campaign.module.entities).ordered(this.nearby(campaign.world, here))
      .filter(e => this.at(campaign, e, at));
  }
  // Whether one of those who could be here is: where it is asked before whether it is noticed, which asks the
  // world's query of each, every door and every thing inside something of the world among them (some 500 a turn).
  // What stands at the place, and what is inside what is open there, read once for all of them (there), not asked of
  // each and of what each is inside (OR-8596: some 940 questions a still turn of the golden walk).
  private static at(campaign: CampaignView, e: Entity, { actor, here, dark, discovery, there }: { actor: string;
    here: string; dark: boolean; discovery?: boolean; there?: There }): boolean {
    const world = campaign.world;
    return e.id !== actor
      && e.type !== 'place' && (!dark || e.type === 'group')
      && ((there ? there.at.has(e.id) : this.test(world, 'at', e.id, here))
        || (world.relates('mounted') && this.test(world, 'mounted', e.id, here))
        || (e.type === 'door' && this.test(world, 'doorHere', e.id, here))
        || (e.type === 'group' && this.guarding(world, e.id, here))
        || (there ? there.opened.has(e.id) : Nearby.within(world, e.id, here)))
      && KyrObservations.noticed(world, e.id, actor)
      && (e.type !== 'source' || !(discovery ?? Discovery.supported(campaign.module))
        || (this.test(world, 'noticeable', e.id) && !this.spoken(world, e.id)));
  }
  // What could be present at a place, to be looked at more closely: whatever is at it or mounted there, any door,
  // anyone guarding a way, and anything inside something.
  private static nearby(world: World, place: string): Set<string> {
    const near = new Set<string>();
    // Mounted only where a module declares it (MT-25: read in every world, where none had, as an undeclared nothing).
    for (const name of ['at', ...world.relates('mounted') ? ['mounted'] : []]) {
      for (const r of world.relatedTo(name, place)) { near.add(r.args[0]!); }
    }
    for (const name of ['guards', 'inside']) { for (const r of world.related(name)) { near.add(r.args[0]!); } }
    for (const e of EntityIndex.of(world.module.entities).typed('door')) { near.add(e.id); }
    return near;
  }
  // Someone who stands across a way out of here, barring it, is met from this side of it, but one who holds it from its
  // other end alone (barsFrom).
  private static guarding(world: World, id: string, here: string): boolean {
    const ways = world.related('guards', id).map(r => r.args[1]);
    return ways.length > 0 && this.test(world, 'able', id)
      && world.related('barsFrom', id).every(r => r.args[1] === here)
      && ways.some(w => world.related('connects', w!).some(r => r.args[1] === here))
      && !!QueryIndex.of(world.module, 'watched')
      && ways.some(w => world.test(ModuleWriter.call('watched', w!)));
  }
  // Whether a place gives no light of its own to see by (CompanyRecall.sight: whom the company has seen by some light).
  static unlit({ world }: CampaignView, place: string): boolean { return this.test(world, 'unlit', place); }
  // Unable to see here: an unlit place without a light, or one where light dies, without sunlight.
  private static benighted(world: World, actor: string, place: string): boolean {
    return QueryIndex.of(world.module, 'benighted') ? world.test(ModuleWriter.call('benighted', actor))
      : this.test(world, 'unlit', place) && !this.test(world, 'capable', actor, 'light');
  }
  // A topic someone can be asked about is spoken, not a thing lying in the room.
  private static spoken(world: World, source: string): boolean {
    return world.relatedTo('testimony', source).length > 0;
  }
  private static test(world: World, name: string, ...args: string[]): boolean {
    return world.relates(name) && world.test(ModuleWriter.call(name, ...args));
  }
}
