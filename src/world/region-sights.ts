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
//
// The top of a castle's keep is such a place too (OR-13889), though it is a room of the castle's own, laid when the
// castle is come to: whoever stands where the castle says that it `lookoutOver` the country has the view. A lookout is
// there, who has the name of each site, and tells of the nearest one where none is in sight.
interface Height { id: string; at: string; view: string; cell: number; kind?: string; besides: string[]; kept?: true }
export class RegionSights {
  // The kind of thing that sees past the edge of sight from a height, in clear weather.
  static readonly glass = 'spyglass';
  // The kinds of site with a lookout on the top of them.
  static readonly kept = ['castle'];
  static readonly haze = ['foggy', 'misty', 'stormy', 'snowy', 'rainy'];
  static readonly template = KyrTemplates.parse(text);
  private static group(group: string, values: Record<string, string>): string[] {
    return KyrTemplates.group(this.template, group, values, 'sights');
  }
  static lines(region: Region): string[] {
    const { land } = RegionGeography.atlas(region), q = JSON.stringify;
    const kinds = region.calendar ? RegionWeather.kinds(region, region.calendar) : [];
    const hazy = kinds.filter(k => this.haze.includes(k));
    const clear = hazy.map(k => ` and not state(sky, weather_${k})`).join('');
    const places = this.places(region);
    // A glass is a kind of thing in this country whether or not anyone here sells one (one bought elsewhere serves).
    // A glass is a kind of thing in every country (declared with its open country: see RegionTracts).
    return this.heights(region).flatMap(h => {
      const sights = this.sighted(land, h, places.filter(p => !h.besides.includes(p.id)));
      return [...sights.flatMap((s, k) => {
        const glass = s.glass ? ` and holding(party, ${this.glass})` : '';
        const seen = `${h.view}${glass}${s.far ? clear : ''}`, o = { id: `${h.id}_saw${k + 1}`, at: h.at, seen };
        return [...this.group('saw', { fact: o.id, to: s.id, at: h.at, seen, told: q(this.told(s)),
          bearing: s.bearing.replace('-', '_'), reach: Vantage.reach(s), place: q(`{${s.id}}`) }),
          ...this.site(region, s, { ...o, ...h.kept && { kept: h.kept } }),
          ...this.beyond(region, s, { ...o, seen: s.far ? seen : `${seen}${clear}` })];
      }), ...h.kept ? this.word(region, h, new Set(sights.map(s => s.id))) : []];
    });
  }
  private static heights(region: Region): Height[] {
    return [...RegionGeography.atlas(region).zones.flatMap(zone => RegionZones.landmarks(region, zone)
      .filter(l => l.view)
      .map(({ id, cell, kind }) => this.own(id, { cell, kind, besides: RegionZones.rooms(region, zone) }))),
    ...region.settlements.filter(t => SettlementWriter.towered(t, region) && SettlementWriter.rooms(region, t).shrine)
      .map(t => this.own(`${t.id}_shrine`, { cell: t.cell!, kind: 'tower', besides: [t.id] })),
    // A founding's own height (a fortress's gate-tower): climbed, it sees as a shrine's tower does. The reference
    // game's settlement is written as itself, never as its founding, so it has no such height (OR-772).
    ...region.settlements.flatMap((t, i) => {
      const founded = ReferenceSettlement.is(region, t) ? undefined : Foundings.of(region, i).place;
      return founded?.view ? [this.own(`${t.id}_${founded.id}`, { cell: t.cell!, kind: 'tower', besides: [t.id] })] : [];
    }),
    ...region.sites.filter(s => s.cell !== undefined && this.kept.includes(s.kind)).map(({ id, cell }): Height => ({ id,
      at: 'near party', view: `at(party, ?top) and lookoutOver(?top, ${id})`, cell: cell!, kind: 'tower', besides: [id],
      kept: true }))];
  }
  private static own(id: string, of: Pick<Height, 'cell' | 'kind' | 'besides'>): Height {
    return { id, at: `at ${id}`, view: `state(${id}_view, above)`, ...of };
  }
  // The nearest site there is, where none can be seen from a height that has a lookout.
  private static word(region: Region, { id, at, view, cell }: Height, seen: ReadonlySet<string>): string[] {
    const { land: { width: W } } = RegionGeography.atlas(region), q = JSON.stringify;
    const others = region.sites.filter(s => s.id !== id && s.cell !== undefined);
    if (others.some(s => seen.has(s.id))) { return []; }
    const far = others.map((s): Sighting => {
      const dx = s.cell! % W - cell % W, dy = Math.floor(s.cell! / W) - Math.floor(cell / W);
      return { id: s.id, cell: s.cell!, bearing: Vantage.bearing(dx, dy), far: false, glass: false,
        distance: Math.hypot(dx, dy) };
    }).sort((a, b) => a.distance - b.distance || (a.id < b.id ? -1 : 1))[0];
    if (!far) { return []; }
    const o = { id: `${id}_word`, at, seen: view };
    return [...this.group('word', { fact: o.id, to: far.id, at, seen: view,
      told: q(`The lookout points to the ${far.bearing}, past anything that you can see: {${far.id}} is there.`) }),
      ...this.site(region, far, { ...o, kept: true })];
  }
  // A site seen from up there is known for what it is by one who knows the old works or the lie of the country: its
  // name, as the folk would tell it. Not far off, the way to it can be seen from up there, as the innkeeper would
  // tell it, landmark by landmark (see RegionSites.way): somewhere to set out for, all the way.
  private static site(region: Region, s: Sighting, o: { id: string; at: string; seen: string; kept?: true }): string[] {
    const seat = RegionGeography.seats(region).find(x => x.site.id === s.id), { id, at } = o, q = JSON.stringify;
    if (!seat) { return []; }
    // A long way off, only the glass shows it well enough (past the edge of sight, it is seen through the glass only).
    const seen = `${o.seen}${s.far && !s.glass ? ` and holding(party, ${this.glass})` : ''}`;
    const known = o.kept ? `The lookout has a name for what lies to the ${s.bearing}: that is ${seat.site.name}.`
      : `You know it by its look: that is ${seat.site.name}.`;
    return this.group('site', { fact: id, at, to: s.id, seen, known: q(known),
      knows: o.kept ? '' : ' and (capable(party, lore) or capable(party, wayfinding))',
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
