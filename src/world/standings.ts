import data from '../../data/standing/standings.json';
import { SettlementWriter } from './settlement-writer';
import { Wealth } from './wealth';
import { FirstAims } from './first-aims';
import { RegionUndertown } from './region-undertown';
import type { BundleRequest } from '../campaign/module-bundle';
import type { BundleSource } from '../campaign/bundle-source';
import type { CreatureGenerationContext } from '../content';
import type { Region, Settlement } from './region-writer';

// A standing as its table has it (data/standing/standings.json): its words for creation, the kit it carries in place
// of the calling's (unsaid, the calling's), and the reference's facts of it; and why it is a difficult choice, where
// it is one (the commoner's "low birth": CardDraw). Its coin is the wealth chart's (Wealth).
export interface Standing {
  id: string; name: string; line: string; say: string; kit?: string[];
  calling?: string; facts: string[][]; difficult?: string;
}

// The lot a life begins in (the owner, 29 November, evening;
// doc/design/direction-2026-11-29-standing.md (archived: docs-prune-2026-12-28)), as the
// world is drawn for it: the station a fact of the world (data/rules/station.kyr), and with it the purse, the kit, the
// name the town knows, the work a body can hire on for and the clocks that come due. Each is the author's Kyr, a module
// of its own (data/standing/<id>/), bound to the town the life begins in as a kit is bound to its place: its store, its
// house, its three, and for the prince the workings' second level. Nothing of it is written as text here.
// A life that names no standing, or the hero's, is today's start: nothing is installed for it, nothing changes.
export class Standings {
  static readonly id = 'standing';
  static readonly all = data.standings as Standing[];
  static readonly default = data.default;
  static of(id: string | undefined): Standing {
    return this.all.find(s => s.id === id) ?? this.all.find(s => s.id === this.default)!;
  }
  // The protagonist as their standing outfits them: a commoner carries their own (a dagger and a candle), never the
  // calling's arms and armour; what the origin gives them besides (a letter, a token) is still theirs. Their purse is
  // the wealth chart's alone (started), not their trade's coin besides.
  static kit(member: CreatureGenerationContext): CreatureGenerationContext {
    const kit = this.of(member.standing).kit;
    const charted = this.chosen(member.standing) ? { ...member, charted: true as const } : member;
    return kit ? { ...charted, outfit: 'own', gear: [...kit, ...member.gear ?? []], weapon: kit[0] } : charted;
  }
  // Where the company begins, as the origin told them, and the coin it sets out with: for a standing chosen, the
  // wealth chart's at the life's level (Wealth: OR-7451), whatever the origin, a prince's not counted; for a hero's,
  // today's start, the origin's still, until the hero's own five coin comes with the walks and hires that answer it
  // (OR-7518).
  static started<T>(told: { start: T; coin: number } | undefined, member: CreatureGenerationContext | undefined)
    : { start?: T; coin?: number } {
    if (!told) { return {}; }
    const standing = this.of(member?.standing).id;
    return { start: told.start, coin: this.chosen(standing) ? Wealth.coin(standing, member?.level ?? 0) : told.coin };
  }
  // A standing other than the hero's, today's start.
  static chosen(id: string | undefined): boolean { return this.of(id).id !== this.default; }
  // The day's work of the town (data/standing/labour) and the standing's own module, bound to the town the life
  // begins in. A prince where the town has no deep under it has no deed to do: a hero's start stands in.
  static modules(region: Region, home: Settlement | undefined, at: { base: BundleSource;
    member?: CreatureGenerationContext }): BundleRequest[] {
    // A hero's is today's start: nothing installed, and no station said (a world that says none is a hero's).
    if (!home || this.of(at.member?.standing).id === this.default) { return []; }
    // The deed's place: the workings' second level under the town, else the far side of the deep's first level (the
    // reference game's, down the stair under the fallen stones); and all that lies about it, where a foe put down is
    // the deed as well.
    const room = FirstAims.rooms(region, home).explored[0], far = room ? undefined : RegionUndertown.far(region, home);
    const deep = room ? `${home.id}_u_${room}` : far, under = room ? deep : `${home.id}_ud_site`;
    const asked = this.of(at.member?.standing).id;
    if (asked === 'prince' && !deep) { return []; }
    const t = home.id, own: Record<string, string> = { party: 'region.party', home: `region.${t}`,
      shop: this.where(region, home, 'merchant'), taproom: this.where(region, home, 'innkeeper'),
      storekeeper: `region.${t}_merchant`, housekeeper: `region.${t}_innkeeper`, shrinekeeper: `region.${t}_priest`,
      ...deep ? { deep: `region.${deep}`, under: `region.${under}` } : {} };
    return [{ id: 'labour', bundle: at.base.resolve('data/standing/labour/module.json'),
      imports: this.bound(own, ['party', 'shop', 'taproom', 'storekeeper', 'housekeeper']) },
    { id: this.id, bundle: at.base.resolve(`data/standing/${asked}/module.json`),
      imports: this.bound(own, this.imports[asked]!) }];
  }
  private static bound(own: Record<string, string>, names: string[]): Record<string, string> {
    return Object.fromEntries(names.map(n => [n, own[n]!]));
  }
  // What each standing's module is bound to, as its manifest imports them.
  private static readonly imports: Record<string, string[]> = { commoner: ['party', 'home', 'shop', 'storekeeper'],
    aristocrat: ['party', 'home', 'taproom', 'storekeeper', 'housekeeper', 'shrinekeeper'],
    prince: ['party', 'home', 'under', 'deep', 'storekeeper', 'housekeeper', 'shrinekeeper'] };
  // Where one of the town's three stands, as the region has them: in their own room, or on the heart.
  private static where(region: Region, home: Settlement, role: 'merchant' | 'innkeeper'): string {
    return `region.${SettlementWriter.standing(region, home, role)}`;
  }
}
