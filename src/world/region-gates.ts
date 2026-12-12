import type { Region, Settlement } from './region-writer';
import { KyrTemplates } from './kyr-template';
import { TownReturn } from './town-return';
import { Foundings } from './founding';
import { Provinces, type Province } from './provinces';
import { RegionGeography } from './region-geography';
import { RegionRoads } from './region-roads';
import { RegionBorders } from './region-borders';
import { ModuleSource, type Entity } from './kyr-values';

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
  private static gate(region: Region, p: Province): string[] {
    const q = JSON.stringify, id = Provinces.room(p.country), [x, y] = RegionGeography.spot(region, p.gate.cell);
    const from = RegionBorders.from(region, p.gate.seat, p.gate.road), country = Provinces.country(p.country);
    const seen = country.skyline ? ` Ahead, ${country.skyline}.` : '';
    const minutes = Math.max(30, p.gate.road.hours * RegionRoads.minutesPerHour), green = `${from.id}_green`;
    const land = { id: `${id}_land`, name: `the edge of ${p.name}`, type: 'place',
      space: { kind: 'wilderness', parent: 'region', grid: [x, y] } };
    const into = { id, name: `the way into ${p.name}`, type: 'place', space: { kind: 'room', parent: `${id}_land`,
      grid: [0, 0] } };
    // Each the parser's field or element for its line, its line beside it (ModuleSource; OR-8360).
    return [ModuleSource.field({ field: 'place', value: land as Entity },
      `  Place ${land.id} ${q(land.name)} is wilderness within region at ${x}, ${y}.`, this.provenance('Place')),
    ModuleSource.field({ field: 'place', value: into as Entity },
      `  Place ${id} ${q(into.name)} is room within ${land.id} at 0, 0.`, this.provenance('Place')),
    // (A road takes its whole watches: none under ten minutes.)
    ModuleSource.passage({ id: `${id}_road`, name: `the road to ${p.name}`, sides: [green, id], oneWay: false,
      kind: 'road', ticks: Math.max(1, Math.ceil(minutes / 10)) }, `  Passage ${id}_road ${q(`the road to ${p.name}`)}`
      + ` is road between ${green} and ${id} taking ${RegionRoads.time(minutes)}.`, this.provenance('Passage')),
    ModuleSource.observed({ id: `${id}_scene`, place: id, when: { kind: 'boolean', value: true },
      text: `The road goes on into ${p.name}.${seen}` }, this.provenance('Observe'))];
  }
  private static provenance(construct: string) { return { generator: 'region-gates', construct }; }
  // What whoever keeps travellers in each town says of it, asked, as of a country beyond a march (RegionBorders): known
  // from then as heard, with the way in on the map; not passed on once the province is seen through, and told again
  // as old news, the notice taken down, when the company comes back from it.
  private static rumour(region: Region, p: Province): string[] {
    return RegionBorders.rumour({ room: Provinces.room(p.country), way: `the road to ${p.name}`, seat: p.gate.seat },
      Provinces.country(p.country), region);
  }
  // What the reference game's town gives of the provinces once the company is back from the deep (the owner, 1
  // December, loosening RegionBorders.rumour's "hears of nothing out in the country but its old woods" for this town
  // only): one lead for each province that has one (countries.json's lead), seen on its heart and asked of one of the
  // town's three, which tells the province's heard fact and gives the aim of its way in (data/generation/town/
  // notice.kyrt's returnlead). One at a time, the nearest by the road first, each once the way in of the one before has
  // been reached. Set down with the first return (TownReturn), whose meeting it reads.
  static leads(region: Region, s: Settlement): string[] {
    const q = JSON.stringify, t = s.id, heart = Foundings.of(region, region.settlements.indexOf(s)).heart;
    const led = this.led(region, s);
    return led.flatMap((p, i) => {
      const lead = Provinces.country(p.country).lead!, room = Provinces.room(p.country), who = `${t}_${lead.ask}`;
      const prev = led[i - 1], after = prev ? ` and been(party, ${Provinces.room(prev.country)})` : '';
      return KyrTemplates.group(TownReturn.template, 'returnlead', { t, id: `${room}_lead`, room, who, beyond: `${room}_beyond`,
        after, gives: i ? '' : ' Give map to actor.', seen: q(lead.seen.replaceAll('{heart}', heart)), title: q(`Ask {${who}} about ${lead.about}`),
        says: q(lead.says.replaceAll('{who}', `{${who}}`)), aim: q(lead.aim ?? `Take the road to ${p.name}.`) },
      'town leads');
    });
  }
  // The provinces the town leads to, in the order it gives them: the nearest first, those placed after the country
  // filled (countries.json's late) after the rest, so that what a life was first led to stays as it was when they came.
  static led(region: Region, s: Settlement): Province[] {
    const near = this.nearest(region, s).filter(p => Provinces.country(p.country).lead);
    return [...near.filter(p => !this.late(p)), ...near.filter(p => this.late(p))];
  }
  private static late(p: Province): boolean { return !!Provinces.country(p.country).late; }
  // The provinces, the nearest to a town of the country first: by the roads to the town each way in's road leaves
  // from, and that road.
  static nearest(region: Region, s: Settlement): Province[] {
    const atlas = RegionGeography.atlas(region), home = region.settlements.indexOf(s);
    const hours = new Map<number, number>([[home, 0]]), open = [home];
    while (open.length) {
      open.sort((a, b) => hours.get(a)! - hours.get(b)!);
      const at = open.shift()!;
      for (const w of atlas.ways.filter(x => x.start === at || x.end === at)) {
        const to = w.start === at ? w.end : w.start, h = hours.get(at)! + w.hours;
        if (h < (hours.get(to) ?? Infinity)) { hours.set(to, h); open.push(to); }
      }
    }
    return [...region.provinces ?? []].sort((a, b) => this.far(region, hours, a) - this.far(region, hours, b)
      || (a.country < b.country ? -1 : 1));
  }
  // A way in's hours from the town: to the town its road leaves from, and that road.
  private static far(region: Region, hours: Map<number, number>, p: Province): number {
    const from = region.settlements.indexOf(RegionBorders.from(region, p.gate.seat, p.gate.road));
    return (hours.get(from) ?? Infinity) + p.gate.road.hours;
  }
}
