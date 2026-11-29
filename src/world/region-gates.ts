import type { Region } from './region-writer';
import { Provinces, type Province } from './provinces';
import { RegionGeography } from './region-geography';
import { RegionRoads } from './region-roads';
import { RegionBorders } from './region-borders';
import { KyrTemplates } from './kyr-template';

// The ways into a country's provinces (see Provinces), written as a march is (RegionBorders) but inside the country:
// a stretch of its land at the way in, the place the road comes to, the road to it from the nearest town, what is
// seen there, and what the folk of every town say of the province when asked, which puts the way in on the map.
export class RegionGates {
  static lines(region: Region): string[] {
    return (region.provinces ?? []).flatMap(p => [...this.gate(region, p), ...this.rumour(region, p)]);
  }
  static ids(region: Region): string[] {
    return (region.provinces ?? []).flatMap(p => [Provinces.room(p.country), `${Provinces.room(p.country)}_land`,
      ...RegionBorders.words(`${Provinces.room(p.country)}_beyond`, Provinces.country(p.country).after)]);
  }
  // Its edge as a march's is written (borders.kyrt's `edge`): the stretch at the way in, the place, the road to it from
  // the nearest town and what is seen there.
  private static gate(region: Region, p: Province): string[] {
    const q = JSON.stringify, id = Provinces.room(p.country), [x, y] = RegionGeography.spot(region, p.gate.cell);
    const from = RegionBorders.from(region, p.gate.seat, p.gate.road), country = Provinces.country(p.country);
    const seen = country.skyline ? ` Ahead, ${country.skyline}.` : '';
    return KyrTemplates.group(RegionBorders.template, 'edge', { id, x: `${x}`, y: `${y}`, from: from.id,
      country: q(`the edge of ${p.name}`), called: q(`the way into ${p.name}`), road: q(`the road to ${p.name}`),
      time: RegionRoads.time(Math.max(30, p.gate.road.hours * RegionRoads.minutesPerHour)),
      seen: q(`The road goes on into ${p.name}.${seen}`) }, 'gates');
  }
  // What whoever keeps travellers in each town says of it, asked, as of a country beyond a march (RegionBorders): known
  // from then as heard, with the way in on the map; not passed on once the province is seen through, and told again
  // as old news, the notice taken down, when the company comes back from it.
  private static rumour(region: Region, p: Province): string[] {
    return RegionBorders.rumour({ room: Provinces.room(p.country), way: `the road to ${p.name}`, seat: p.gate.seat },
      Provinces.country(p.country), region);
  }
}
