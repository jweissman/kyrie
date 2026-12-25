import type { CampaignView } from '../campaign-view';
import { type Entity, Spatial, type World, EntityIndex } from 'kyr-lang';
import { TradeModel, type Counter } from './trade-model';
import type { Screen } from './screen-types';
import type { Names } from './known-names';
import { KeptParts } from './kept-parts';
import type { ItemCatalog } from '../item-catalog';

// Where in the settlement the company is in it can find what it needs (Mission 18, the owner's fifth priority:
// rations, light, rope and a crowbar found from a typical start without searching blindly through many shops): for
// each need, who meets it and where, nearest first. Read from who is where now and what they sell, never from what a
// settlement was meant to have; somewhere shut for the night is not listed until it opens.
export class Services {
  // Each need by what the world says of the thing sold, never by its name (the architecture review's P0): food, the
  // goods sold by the measure; light, what lights or feeds a light; remedies, what is used up in the using; gear,
  // the rest of what the catalog calls gear, tools and equipment.
  static readonly needs = ['Food', 'Light', 'Gear', 'Remedies'] as const;
  // An effect's targets that are foes (kyr-lang's Target).
  static readonly foes: readonly string[] = ['enemy', 'enemies', 'random enemy', 'random enemies'];
  static need(world: World, catalog: ItemCatalog, s: Counter['sells'][number]): (typeof Services.needs)[number] | undefined {
    if (s.good) { return 'Food'; }
    if (this.is(world, 'lightsUp', s.kind) || this.is(world, 'fuel', s.kind)) { return 'Light'; }
    const gear = ['gear', 'tool', 'equipment'].includes(catalog.find(s.kind)?.category ?? '');
    // A tool spent against a foe (a bag of caltrops, a net) is gear, never a remedy to be led to.
    if (gear && catalog.use(s.kind)?.effects.every(e => Services.foes.includes(e.target))) { return 'Gear'; }
    if (this.is(world, 'consumable', s.kind)) { return 'Remedies'; }
    return gear ? 'Gear' : undefined;
  }
  private static is(world: World, relation: string, kind: string): boolean {
    return world.relates(relation) && world.related(relation, kind).length > 0;
  }
  // Kept from one world to the next while nothing it read has been written and every name it words is as it was
  // (see KeptParts): every counter of the town read for every page, a seventh of it (OR-91).
  static of(campaign: CampaignView, names: Names): NonNullable<Screen['services']> {
    const world = campaign.world;
    return KeptParts.named(world, `services:${campaign.playerActor ?? 'party'}`, { from: '', names },
      asked => this.read(campaign, world, asked));
  }
  // The counters where the company stands (the trade view: ScreenViews), kept from one world to the next while
  // nothing they read is written and every name they word is as it was; whole, read afresh (its oracle's).
  static counters(campaign: CampaignView, here: string, names: Names, whole = false): Counter[] {
    const world = campaign.world, read = this.sold.bind(this, world, { here, catalog: campaign.catalog });
    return whole ? read(names)
      : KeptParts.named(world, `trade:${campaign.playerActor ?? 'party'}`, { from: here, names }, read);
  }
  private static sold(world: World, at: { here: string; catalog: ItemCatalog }, names: Names): Counter[] {
    return TradeModel.at(world, at.here, names, at.catalog);
  }
  private static read(campaign: CampaignView, world: World, names: Names): NonNullable<Screen['services']> {
    const here = world.one('at', campaign.playerActor ?? 'party');
    const byId = EntityIndex.of(campaign.module.entities).byId;
    const town = here && Spatial.ancestry(byId, here).find(e => e.space?.kind === 'settlement');
    if (!town) { return []; }
    const rooms = this.rooms(campaign.module.entities, byId, town.id);
    const out: NonNullable<Screen['services']> = [];
    for (const room of rooms) {
      for (const counter of TradeModel.at(world, room.id, names)) {
        for (const need of this.needs) {
          const has = counter.sells.filter(s => s.stock > 0 && this.need(world, campaign.catalog, s) === need)
            .map(s => s.name);
          if (has.length && !out.some(o => o.need === need && o.who === counter.name)) {
            out.push({ need, who: counter.name, place: { id: room.id, name: room.name, kind: room.space!.kind },
              here: room.id === here, has });
          }
        }
      }
    }
    return out;
  }
  // A town's rooms, found once for a module's entities (again where more are installed).
  private static readonly towns = new WeakMap<readonly Entity[], { length: number; rooms: Map<string, Entity[]> }>();
  private static rooms(entities: Entity[], byId: Map<string, Entity>, town: string): Entity[] {
    const had = this.towns.get(entities);
    const kept = had?.length === entities.length ? had.rooms : new Map<string, Entity[]>();
    this.towns.set(entities, { length: entities.length, rooms: kept });
    let rooms = kept.get(town);
    if (!rooms) {
      rooms = entities.filter(e => e.type === 'place' && e.space?.kind === 'room'
        && Spatial.ancestry(byId, e.id).some(a => a.id === town));
      kept.set(town, rooms);
    }
    return rooms;
  }
}
