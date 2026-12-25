import text from '../../data/generation/scenes/features.kyrt' with { type: 'text' };
import tables from '../../data/generation/scenes/pastimes.json';
import { Communities } from './community/community';
import { Draw } from './land/draw';
import { KyrTemplates } from './kyr-template';
import { ReferenceSettlement } from './reference-settlement';
import { RegionGeography } from './region-geography';
import { RegionKey } from './region-key';
import { RegionWaterside } from './region-waterside';
import { RegionWeather } from './region-weather';
import { RegionZones } from './region-zones';
import { SettlementWriter } from './settlement-writer';
import { StrategicAtlas } from './strategic-atlas';
import type { Region, Settlement } from './region-writer';

type Hour = 'day' | 'night';
type Ground = 'taproom' | 'green' | 'shrine' | 'shop' | 'lane' | 'waterside' | 'height' | 'wild' | 'company';
interface Place { at: string; keeper?: string }
export interface Pastime { at: string; brick: string; ground: Ground; hour: Hour; keeper?: string }

// The small pleasures of a country (OR-11379): which situation of the library stands at which of its places, dealt from
// data/generation/scenes/pastimes.json, one by day and one by night to a place and none twice in the country. Each is
// staged when the company comes there at its time (features.kyrt), so that a country pays for none it is not at. Those
// of the wild, and those one who goes with the company begins by day, are staged once, wherever they first can be.
export class RegionPastimes {
  static readonly template = KyrTemplates.parse(text);
  static readonly table = tables as unknown as Record<Ground, Partial<Record<Hour, string[]>>>;
  // The skies nothing out of doors is to be had under.
  static readonly foul = ['rainy', 'stormy', 'snowy', 'foggy', 'ashfall', 'smoky', 'dusty'];
  private static readonly outdoors: ReadonlySet<Ground> = new Set(['green', 'lane', 'waterside', 'height']);
  private static group(group: string, values: Record<string, string>): string[] {
    return KyrTemplates.group(this.template, group, values, 'pastimes');
  }
  // Every pleasure of a country that has a place of its own, and that place.
  static of(region: Region): Pastime[] {
    const key = RegionKey.of(region), by = { day: this.places(region, false), night: this.places(region, true) };
    return (Object.keys(by.day) as Ground[]).flatMap(ground => (['day', 'night'] as const).flatMap(hour => {
      const places = by[hour], held = new Map(places[ground]!.map(p => [p.at, p]));
      // The pleasures choose their places where there are fewer of them, and the places theirs where there are more.
      const pool = this.pool(ground, hour), few = pool.length < held.size;
      const at = [...held.keys()], salt = `${key}:pastimes:${ground}:${hour}`;
      return few ? [...Draw.deal(salt, at, pool)].map(([brick, a]) => ({ ...held.get(a)!, brick, ground, hour }))
        : [...Draw.deal(salt, pool, at)].map(([a, brick]) => ({ ...held.get(a)!, brick, ground, hour }));
    }));
  }
  // A ground's pleasures at an hour: a taproom's by night, those that a companion begins with them.
  private static pool(ground: Ground, hour: Hour): string[] {
    const fellows = ground === 'taproom' && hour === 'night' ? this.table.company.night ?? [] : [];
    return [...this.table[ground][hour] ?? [], ...fellows];
  }
  // The places of each ground: the towns' rooms and greens, the watersides, the lanes, and the heights with a view. The
  // town a kept world begins in, whose first hour is written, keeps its own. So does a reference game's first town by
  // day, whose rows are spoken for: a cat there had taken the captain's sword hand off the four, and a puppet show the
  // way to the barrow (the repetition census); its inn has an evening.
  private static places(region: Region, night: boolean): Partial<Record<Ground, Place[]>> {
    const kept = StrategicAtlas.keepsFirstTown(region.world) && region.settlements.some(s => s.id === 's1');
    const out = region.settlements.filter((s, i) => !(kept && !i) && !ReferenceSettlement.is(region, s));
    const home = ReferenceSettlement.of(region), inns = night && home ? [home, ...out] : out;
    return {
      taproom: inns.filter(s => SettlementWriter.rooms(region, s).taproom).map(s => ({ at: `${s.id}_taproom` })),
      green: out.map(s => ({ at: `${s.id}_green` })),
      shrine: out.filter(s => SettlementWriter.rooms(region, s).shrine).map(s => ({ at: `${s.id}_shrine`, keeper: `${s.id}_priest` })),
      shop: out.filter(s => SettlementWriter.rooms(region, s).shop).map(s => ({ at: `${s.id}_shop`, keeper: `${s.id}_merchant` })),
      waterside: out.filter(s => RegionWaterside.worker(region, s)).map(s => ({ at: `${s.id}_waterside` })),
      lane: this.lanes(region, out),
      height: this.marks(region).filter(l => l.view).map(l => ({ at: l.id })),
    };
  }
  // The home fields and the lanes behind the towns, gone to on foot; and roads, which a journey goes by without
  // stopping, only where there are more of the lane's pleasures than those.
  private static lanes(region: Region, towns: Settlement[]): Place[] {
    const near = towns.flatMap(s => ['fields', 'lanes'].map(k => `${s.id}_${k}`)
      .filter(id => Communities.plan(region, s).workplaces.some(w => w.id === id)));
    const pool = this.table.lane.day?.length ?? 0, roads = RegionGeography.roads(region).map(r => r.way);
    return [...near, ...roads].slice(0, Math.max(near.length, pool)).map(at => ({ at }));
  }
  private static marks(region: Region) {
    return RegionGeography.atlas(region).zones.flatMap(z => RegionZones.landmarks(region, z)).filter(l => l.kind);
  }
  static lines(region: Region): string[] {
    const home = ReferenceSettlement.of(region)?.id, foul = this.weather(region);
    return [...this.of(region).flatMap(p => this.written(p, foul, !!home && p.at.startsWith(`${home}_`))),
      ...this.found(region, foul)];
  }
  // One of them as it is written: foul, the skies it is not to be had under; first, whether in a life's first town.
  static written(p: Pastime, foul = '', first = false): string[] {
    const group = this.table.company.night?.includes(p.brick) ? 'fellownight' : p.at.endsWith('_way') ? 'road'
      : p.keeper ? 'kept' : 'pastime';
    return this.group(group, { id: `${p.at}_ease_${p.hour}`, brick: p.brick, at: p.at, keeper: p.keeper ?? '',
      hour: p.hour === 'day' ? ' and not dark()' : ' and dark()', later: first ? ' and day(clock) >= 2' : '',
      fair: this.outdoors.has(p.ground) ? foul : '' });
  }
  // Those staged wherever they first can be: the wild's, and the ones a companion begins by day.
  private static found(region: Region, foul: string): string[] {
    const { wild, company } = this.table;
    return [...this.group('found', {}),
      ...this.marks(region).filter(l => !l.view).flatMap(l => this.group('wild', { at: l.id })),
      ...[...this.lanes(region, ReferenceSettlement.others(region)).map(l => l.at).filter(at => !at.endsWith('_way')),
        ...RegionGeography.roads(region).map(r => r.way)].flatMap(at => this.group('way', { at })),
      ...this.once('wildday', wild.day, foul), ...this.once('wildnight', wild.night, foul),
      ...this.once('fellowday', company.day, foul)];
  }
  private static once(group: string, bricks: string[] = [], foul: string): string[] {
    return bricks.flatMap((brick, i) => this.group(group, { id: `ease_${group}${i || ''}`, brick, fair: foul }));
  }
  // That none of the country's foul skies is over it: nothing where its sky is never foul, or it keeps no calendar.
  private static weather(region: Region): string {
    if (!region.calendar) { return ''; }
    return RegionWeather.kinds(region, region.calendar).filter(k => this.foul.includes(k))
      .map(k => ` and not state(sky, weather_${k})`).join('');
  }
}
