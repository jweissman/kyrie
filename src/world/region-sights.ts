import { RegionGeography } from './region-geography';
import { RegionZones } from './region-zones';
import { RegionBorders } from './region-borders';
import { Provinces } from './provinces';
import { RegionWeather } from './region-weather';
import { Vantage, type Sighting } from './vantage';
import type { Region } from './region-writer';
import type { Land } from './land/terrain';
import { SettlementWriter } from './settlement-writer';
import { RegionSites } from './region-sites';
import { Foundings } from './founding';
import { ReferenceSettlement } from './reference-settlement';
import { KyrTemplates } from './kyr-template';
import text from '../../data/generation/scenes/sights.kyrt' with { type: 'text' };

// What can be seen from each high place of wild country once it is climbed (the crag, the cairn, the oak, the
// willow): the settlements, the sites, the marches and the landmarks of other wild country in sight of it (see
// Vantage), each told by where it lies and how far off, as the company knows it then; the far ones only when the sky
// is clear of haze. Each is known from then on, and somewhere to set out toward (leadsTo): Mission 17's vantage
// points, built on the climbs that told the lie of the land below. A site not far off is seen with the way to it.
// Through a spyglass, on a clear day, what lies past the edge of sight is seen too, and what is a long way off is
// seen well enough to be known for what it is, and the way to it. Over a march, on a clear day, something of the
// authored country beyond is seen (its skyline): a mountain hanging in the sky over the Corrow.
export class RegionSights {
  // The kind of thing that sees past the edge of sight from a height, in clear weather.
  static readonly glass = 'spyglass';
  static readonly haze = ['foggy', 'misty', 'stormy', 'snowy', 'rainy'];
  static readonly template = KyrTemplates.parse(text);
  private static group(group: string, values: Record<string, string>): string[] {
    return KyrTemplates.group(this.template, group, values, 'sights');
  }
  static lines(region: Region): string[] {
    const atlas = RegionGeography.atlas(region), land = atlas.land, q = JSON.stringify;
    const kinds = region.calendar ? RegionWeather.kinds(region, region.calendar) : [];
    const hazy = kinds.filter(k => this.haze.includes(k));
    const clear = hazy.map(k => ` and not state(sky, weather_${k})`).join('');
    const highs = [...atlas.zones.flatMap(zone => RegionZones.landmarks(region, zone).filter(l => l.view).map(l => ({
      at: l.id, cell: l.cell, kind: l.kind, besides: RegionZones.rooms(region, zone) }))),
    ...region.settlements.filter(t => SettlementWriter.towered(t, region) && SettlementWriter.rooms(region, t).shrine)
      .map(t => ({ at: `${t.id}_shrine`, cell: t.cell!, kind: 'tower', besides: [t.id] })),
    // A founding's own height (a fortress's gate-tower): climbed, it sees as a shrine's tower does. The reference
    // game's settlement is written as itself, never as its founding, so it has no such height (OR-772).
    ...region.settlements.flatMap((t, i) => {
      const own = ReferenceSettlement.is(region, t) ? undefined : Foundings.of(region, i).place;
      return own?.view ? [{ at: `${t.id}_${own.id}`, cell: t.cell!, kind: 'tower', besides: [t.id] }] : [];
    })];
    const places = this.places(region);
    const lines = highs.flatMap(h => this.sighted(land, h, places.filter(p => !h.besides.includes(p.id)))
      .flatMap((s, k) => {
      const glass = s.glass ? ` and holding(party, ${this.glass})` : '';
      const fact = `${h.at}_saw${k + 1}`, text = this.told(s), seen = `state(${h.at}_view, above)${glass}${s.far ? clear : ''}`;
      return [...this.group('saw', { fact, to: s.id, at: h.at, seen, told: q(text), bearing: s.bearing.replace('-', '_'),
        reach: Vantage.reach(s), place: q(`{${s.id}}`) }),
        ...this.site(region, s, { id: fact, at: h.at, seen }),
        ...this.beyond(region, s, { id: fact, at: h.at, seen: s.far ? seen : `${seen}${clear}` })];
    }));
    // A glass is a kind of thing in this country whether or not anyone here sells one (one bought elsewhere serves).
    // A glass is a kind of thing in every country (declared with its open country: see RegionTracts).
    return lines;
  }
  // A site seen from up there is known for what it is by one who knows the old works or the lie of the country: its
  // name, as the folk would tell it. Not far off, the way to it can be seen from up there, as the innkeeper would
  // tell it, landmark by landmark (see RegionSites.way): somewhere to set out for, all the way.
  private static site(region: Region, s: Sighting, o: { id: string; at: string; seen: string }): string[] {
    const seat = RegionGeography.seats(region).find(x => x.site.id === s.id), { id, at } = o, q = JSON.stringify;
    if (!seat) { return []; }
    // A long way off, only the glass shows it well enough (past the edge of sight, it is seen through the glass only).
    const seen = `${o.seen}${s.far && !s.glass ? ` and holding(party, ${this.glass})` : ''}`;
    return this.group('site', { fact: id, at, to: s.id, seen, known: q(`You know it by its look: that is ${seat.site.name}.`),
      name: q(seat.site.name), way: q(RegionSites.way(seat, region)), route: q(RegionSites.route(seat, region)) });
  }
  // Over a march-stone seen from up there, something of the country beyond it, when its authors give it a skyline;
  // and over the way into a province of the country (Gate B), something of the province.
  private static beyond(region: Region, s: Sighting, o: { id: string; at: string; seen: string }): string[] {
    const side = RegionGeography.atlas(region).borders.find(b => RegionBorders.room(b) === s.id)?.side;
    const province = (region.provinces ?? []).find(p => Provinces.room(p.country) === s.id);
    const skyline = side ? region.beyond?.[side]?.skyline : province && Provinces.country(province.country).skyline;
    const where = side ? 'Beyond it, over the march' : `Beyond it, in ${province?.name ?? ''}`;
    return skyline ? this.group(side ? 'beyond' : 'within', { fact: o.id, at: o.at, seen: o.seen,
      skyline: JSON.stringify(`${where}: ${skyline}.`), sky: JSON.stringify(skyline) }) : [];
  }
  // What is seen from a high place: by eye, and past the edge of sight through the glass, a few.
  private static sighted(land: Land, h: { cell: number; kind?: string }, places: { id: string; cell: number }[]) {
    return [...Vantage.seen(land, h.cell, places, { kind: h.kind }),
      ...Vantage.seen(land, h.cell, places, { kind: h.kind, glass: true, most: 3 })];
  }
  // "To the north-east, a long way off: {w2}." The place by the name the company knows it by when it is told.
  private static told(s: Sighting): string {
    return `To the ${s.bearing}, ${Vantage.said(s)}: {${s.id}}.`;
  }
  // The places of the region on the land: its settlements, its sites, the ends of its roads at its marches, and the
  // landmarks of its wild country.
  private static places(region: Region): { id: string; cell: number }[] {
    const atlas = RegionGeography.atlas(region);
    return [...region.settlements.map(s => ({ id: s.id, cell: s.cell! })),
      ...region.sites.filter(w => w.cell !== undefined).map(w => ({ id: w.id, cell: w.cell! })),
      ...atlas.borders.map(b => ({ id: RegionBorders.room(b), cell: b.cell })),
      ...atlas.zones.flatMap(z => RegionZones.landmarks(region, z).map(l => ({ id: l.id, cell: l.cell })))];
  }
}
