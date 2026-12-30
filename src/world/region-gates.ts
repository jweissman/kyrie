import type { Region, Settlement } from './region-writer';
import { KyrTemplates } from './kyr-template';
import { TownReturn } from './town-return';
import { Foundings } from './founding';
import { Provinces, type Province } from './provinces';
import type { Country } from './countries';
import { ReferenceSettlement } from './reference-settlement';
import { RegionGeography } from './region-geography';
import { RegionRoads } from './region-roads';
import { RegionBorders } from './region-borders';
import { SettlementWriter } from './settlement-writer';
import { ModuleSource, type Entity } from './kyr-values';

// The first adventure a town leads to: its lead's id, its way in, and the track there as it is told (as Kyr).
export interface FirstLead { id: string; way: string; track: string }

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
    const q = JSON.stringify, id = Provinces.room(p.country);
    const from = RegionBorders.from(region, p.gate.seat, p.gate.road), country = Provinces.country(p.country);
    const seen = country.skyline ? ` Ahead, ${country.skyline}.` : '';
    const minutes = Math.max(30, p.gate.road.hours * RegionRoads.minutesPerHour);
    const gate = ReferenceSettlement.gate(region, from);
    const land = { id: `${id}_land`, name: `the edge of ${p.name}`, type: 'place',
      space: { kind: 'wilderness', parent: 'region' } };
    const into = { id, name: `the way into ${p.name}`, type: 'place', space: { kind: 'room', parent: `${id}_land` } };
    // Each the parser's field or element for its line, its line beside it (ModuleSource; OR-8360).
    return [ModuleSource.field({ field: 'place', value: land as Entity },
      `  Place ${land.id} ${q(land.name)} is wilderness within region.`, this.provenance('Place')),
    ModuleSource.field({ field: 'place', value: into as Entity },
      `  Place ${id} ${q(into.name)} is room within ${land.id}.`, this.provenance('Place')),
    // (A road takes its whole watches: none under ten minutes.)
    ModuleSource.passage({ id: `${id}_road`, name: `the road to ${p.name}`, sides: [gate, id], oneWay: false,
      kind: 'road', ticks: Math.max(1, Math.ceil(minutes / 10)) }, `  Passage ${id}_road ${q(`the road to ${p.name}`)}`
      + ` is road between ${gate} and ${id} taking ${RegionRoads.time(minutes)}.`, this.provenance('Passage')),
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
  // notice.kyrt's returnlead). One at a time, the nearest by the road first, each once a way in of the one before has
  // been reached. Set down with the first return (TownReturn), and seen from the first homecoming. Seen, it is an aim:
  // to ask, where the one who knows of it is found (a company home from the deep may have met none of the three).
  // Its way in is in the town's own hex (OR-8125; compactification, the owner, 14 December: "all adventures now create
  // POIs in the single starting hex, organized topologically"): a track off one of the town's wild's open places (see
  // host), placed as the world is made and hidden until the lead tells of it; its gate out on the country's land is
  // the map's, and either is the province's way in (Frontier.province). It gives no map: the first had given a map of
  // the district for the gate across the country, which earned the world map unsaid once the way in was in the hex, and
  // every journey beyond the hex was led after it (the owner's playtest of 24 December, OR-9746).
  static leads(region: Region, s: Settlement): string[] {
    const q = JSON.stringify, t = s.id, heart = Foundings.of(region, region.settlements.indexOf(s)).heart;
    const { house } = Foundings.house(region, s);
    const led = this.led(region, s);
    return led.flatMap((p, i) => {
      const country = Provinces.country(p.country), lead = country.lead!, room = Provinces.room(p.country);
      const who = `${t}_${lead.ask}`, prev = led[i - 1], after = prev ? ` and ${this.reached(prev, 'party')}` : '';
      const way = Provinces.way(p.country), host = `${t}_wood_${this.host(country)}`, before = this.before(led, i);
      return KyrTemplates.group(TownReturn.template, 'returnlead', { t, id: `${room}_lead`, room, who, beyond: `${room}_beyond`,
        after, hostafter: before ? ` and ${this.reached(before, 'party')}` : '',
        seen: q(lead.seen.replaceAll('{heart}', heart).replaceAll('{house}', house).replaceAll('{who}', `{${who}}`)), title: q(`Ask {${who}} about ${lead.about}`),
        standing: SettlementWriter.standing(region, s, lead.ask), about: lead.about,
        says: q(lead.says.replaceAll('{who}', `{${who}}`)), aim: q(this.aim(country, host, p.name)),
        way, host, shown: i ? '' : ` or knows(party, ${t}_answered)`, reached: this.reached(p, 'party'), reachedby: this.reached(p, 'actor'), wayname: q(`the way to ${p.name}`),
        track: q(`the ${country.side} track toward ${p.name}`),
        wayfact: q(this.track(t, p)),
        waymark: q(`A waymark lies fallen where a track goes off ${country.side}. Its arm reads: ${p.name}.`),
        wayscene: q(`The track goes on ${country.side} into ${p.name}.`) },
      'town leads');
    });
  }
  // The first of them, for what leads there of itself: its lead, what is heard of its country, and its way in
  // (Village.promise); none, where the town leads nowhere.
  static first(region: Region, s: Settlement): FirstLead | undefined {
    const [p] = this.led(region, s);
    return p && { id: `${Provinces.room(p.country)}_lead`, way: Provinces.way(p.country),
      track: JSON.stringify(this.track(s.id, p)) };
  }
  // What is told of the track to a province's way in: which way it goes, and off what open place.
  private static track(t: string, p: Province): string {
    const country = Provinces.country(p.country);
    return `A track goes ${country.side} from {${t}_wood_${this.host(country)}}, toward ${p.name}.`;
  }
  // The aim a lead gives (OR-9540): its track from the open place it leaves, in the world's own words, never a road
  // across the map.
  static aim(c: Country, host: string, name: string): string { return `Take the ${c.side} track from {${host}} toward ${name}.`; }
  // The way in before a province's off the same open place of the wild, in the order the town leads: once it is
  // reached, this one's waymark there can be noticed (OR-9520), so that a dozen tracks never show at once.
  static before(led: readonly Province[], i: number): Province | undefined {
    const host = this.host(Provinces.country(led[i]!.country));
    return led.slice(0, i).findLast(p => this.host(Provinces.country(p.country)) === host);
  }
  // Whether a province's way in has been reached by the company (who): its gate, or its way within the hex.
  private static reached(p: Province, who: string): string {
    return `(been(${who}, ${Provinces.room(p.country)}) or been(${who}, ${Provinces.way(p.country)}))`;
  }
  // The ways within the town's own hex it leads to (see leads), with the open place each leaves from and the ways to it
  // (see course), which the country gives others to speak of (AdventureHearsay).
  static ways(region: Region, s: Settlement): string[] {
    const led = this.led(region, s).map(p => Provinces.country(p.country));
    return [...new Set(led.flatMap(c => [Provinces.way(c.id), `${s.id}_wood_${this.host(c)}`, ...this.course(s.id, c)]))];
  }
  // The ways from a town's green to a province's way in, one after another: the wild's own to the open place its track
  // leaves from (data/generation/town/woods.kyrt; every wild has them), and the track.
  static course(town: string, c: Country): string[] {
    const wild = ['path', 'into', 'burnway'].slice(0, ['edge', 'ride', 'burners'].indexOf(this.host(c)) + 1);
    return [...wild.map(w => `${town}_wood_${w}`), `${Provinces.way(c.id)}_track`];
  }
  // The open place of the town's wild a province's track leaves from, by the kind of land the province is (the
  // places every wild of SettlementArchetypes has, known from the first: its edge, its ride and its clearing): wet or
  // wooded country off the ride, high country off the clearing, open country, a shore or a desert off the edge.
  static readonly hosts: Record<string, string> = { forest: 'ride', marsh: 'ride', mountain: 'burners', frost: 'burners' };
  static host(c: Country): string { return c.shore ? 'edge' : this.hosts[c.terrain] ?? 'edge'; }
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
