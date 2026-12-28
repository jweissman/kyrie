import { Canon } from '../canon/canon';
import { RegionWeather } from './region-weather';
import { Draw } from './land/draw';
import { Geology } from './land/geology';
import { RegionGeography } from './region-geography';
import { RegionZones } from './region-zones';
import { RegionRoads } from './region-roads';
import { ModuleSource } from './kyr-values';
import { RegionKey } from './region-key';
import { ReferenceSettlement } from './reference-settlement';
import type { Region } from './region-writer';
import type { Plant } from '../rules/catalog-schema';

// What grows wild in a country, where the land lets it: willows and meadowsweet where a road or a wood runs by water,
// sphagnum in the fen, yarrow at the waysides of open country. Each is a stand at a place on the land, seen there,
// that gives a little of what it yields (willow bark for a fever, moss for a wound) to whoever gathers it. Only what
// grows on a place's own cells is there: a herb-wife who says the willow grows by water is right.
export class RegionGrowth {
  // The habitats a place on the land has, from its cells, as the one vocabulary says each is on the land
  // (data/catalog/habitats.json): the ground beside water, and what each cell's cover is (fen, meadow, wood, fells,
  // heath, heights).
  static habitats(region: Region, cells: number[]): Set<string> {
    const atlas = RegionGeography.atlas(region), W = atlas.land.width, cover = atlas.land.cover;
    const wet = new Set([...atlas.rivers.flatMap(r => r.cells), ...atlas.lakes.flatMap(l => l.cells)]);
    const out = new Set<string>(), all = Object.entries(Canon.habitats);
    for (const c of cells) {
      const around = [c, c - 1, c + 1, c - W, c + W];
      if (around.some(n => wet.has(n) || ['lake', 'sea'].includes(cover[n] ?? ''))) {
        for (const [id] of all.filter(([, h]) => h.water)) { out.add(id); }
      }
      // The shore of the sea: what lives in it is seen from there (a whale blowing offshore).
      if (around.some(n => cover[n] === 'sea')) { for (const [id] of all.filter(([, h]) => h.shore)) { out.add(id); } }
      for (const [id] of all.filter(([, h]) => h.covers?.includes(cover[c] ?? ''))) { out.add(id); }
    }
    return out;
  }
  // The plants that can be gathered, in the order data/catalog/plants.json gives them: a place grows the first two
  // written without an abundance whose habitat it has, most particular first, and beside them each with an abundance
  // whose habitat it has, by that chance in ten (a rare herb is rare), twice that on the rock it does best on (heather
  // on the granite, selfheal on the limestone: M19-68). A plant added there grows where it lives.
  static get plants(): string[] { return Object.keys(Canon.plants).filter(id => Canon.plants[id]!.stand); }
  static grown(place: { id: string; climate?: string }, habitats: Set<string>, rocks: Set<string> = new Set()):
    [string, Plant][] {
    const fits = this.plants.map(id => [id, Canon.plants[id]!] as [string, Plant])
      .filter(([, o]) => o.habitats.some(h => habitats.has(h))
        && (!o.climates || !place.climate || o.climates.includes(place.climate)));
    return [...fits.filter(([, o]) => !o.abundance).slice(0, 2),
      ...fits.filter(([id, o]) => o.abundance && new Draw(`${place.id}:${id}`).chance(this.odds(o, rocks)))];
  }
  // Drawn by the country as well as the place, whose id every country has (DR-013, OR-11177).
  private static keyed(region: Region, place: { id: string; climate?: string }): { id: string; climate?: string } {
    return { ...place, id: RegionKey.town(region, place) };
  }
  private static odds(o: Plant, rocks: Set<string>): number {
    return Math.min(1, (o.abundance ?? 0) / 10 * (o.grounds?.some(g => rocks.has(g)) ? 2 : 1));
  }
  // The rock under a place's cells (see Geology), and the soils it makes.
  static rocks(region: Region, cells: number[]): Set<string> {
    const rock = RegionGeography.atlas(region).land.ground?.rock ?? [];
    const under = cells.flatMap(c => rock[c] ?? []);
    return new Set([...under, ...under.flatMap(id => Geology.formations[id]?.soils ?? [])]);
  }
  static places(region: Region): { id: string; cells: number[]; name: string }[] {
    const atlas = RegionGeography.atlas(region);
    return [...RegionGeography.roads(region)
      .map(r => ({ id: r.way, cells: r.route.cells, name: RegionRoads.names(r, region).way })),
      ...atlas.zones.flatMap(z => RegionZones.landmarks(region, z).filter(l => l.cell !== undefined)
        .map(l => ({ id: l.id, cells: [l.cell!], name: l.name })))];
  }
  // Where a plant grows near a settlement, nearest first: what someone who knows the water would say.
  static near(region: Region, plant: string, cell: number): { id: string; name: string }[] {
    const W = RegionGeography.atlas(region).land.width, o = Canon.plants[plant]!;
    return this.places(region).filter(p => o.habitats.some(h => this.habitats(region, p.cells).has(h)))
      .map(p => ({ p, d: p.cells.reduce((a, c) => Math.min(a, this.apart(c, cell, W)), Infinity) }))
      .filter(x => x.d <= 8)
      .sort((a, b) => a.d - b.d).map(x => ({ id: x.p.id, name: x.p.name }))
      // Two fords of the same river are one place to someone telling the way.
      .filter((n, i, all) => all.slice(0, i)
        .every(o => !this.proper(o.name).some(w => this.proper(n.name).includes(w))))
      .slice(0, 2);
  }
  private static proper(name: string): string[] { return name.split(/\s+/).filter(w => /^\p{Lu}/u.test(w)); }
  private static apart(a: number, b: number, W: number): number {
    return Math.max(Math.abs(a % W - b % W), Math.abs(Math.floor(a / W) - Math.floor(b / W)));
  }
  // What grows in a town's gardens, seen from its green (the owner's garden herbs, 6 November: rosemary and rue,
  // hyssop and gilliflower): two at most of what lives by houses, by the same chance, on the town's own rock.
  static readonly gardens = 2;
  private static planted(region: Region): { place: { id: string; cells: number[] }; here: [string, Plant][] }[] {
    // None on the green of the village a life begins in, whose page is kept spare (DR-510).
    return ReferenceSettlement.others(region).filter(t => t.cell !== undefined).map(t => {
      const place = { id: `${t.id}_green`, cells: [t.cell!], climate: RegionWeather.climate(region) };
      return { place, here: this.grown(this.keyed(region, place), new Set(['settlement']), this.rocks(region, place.cells))
        .filter(([, o]) => o.abundance).slice(0, this.gardens) };
    });
  }
  // Each stand's facts (it grows; each crop is of it) declared as values (ModuleSource: AX-04, by declarations the
  // country's most numerous writer of Initially), their Kyr beside them.
  private static readonly provenance = { generator: 'region-growth', construct: 'Initially' };
  // A stand, the thing seen growing (`Thing <id> "<name>" at <place> is scenery { State growing "<said>". }`), as the
  // parser's field for its lines, those lines beside it (as its three lines, where values are written as their Kyr).
  private static stand(id: string, name: string, at: string, said: string): string[] {
    const q = JSON.stringify, kyr = [`  Thing ${id} ${q(name)} at ${at} is scenery {`, `    State growing ${q(said)}.`, '  }'];
    if (ModuleSource.asText) { return kyr; }
    return [ModuleSource.field({ field: 'thing', value: { id, name, type: 'scenery', site: { anchor: 'at', id: at },
      states: [{ id: 'growing', flags: [], text: said }], changes: [] } }, kyr.join('\n'),
    { generator: 'region-growth', construct: 'Thing' })];
  }
  // What is found of a stand is gathered, not searched for: `Discovery <stand>_hid "What grows at <place> is …".`
  private static hid(stand: string, at: string): string {
    const text = `What grows at ${at} is gathered, not found.`;
    return ModuleSource.field({ field: 'information', value: { id: `${stand}_hid`, text, sources: [] } },
      `  Discovery ${stand}_hid ${JSON.stringify(text)}.`, { generator: 'region-growth', construct: 'Discovery' });
  }
  // A crop of a stand: `Item <id> "<name>" is <kind> in <stand> hidden until <stand>_hid.`
  private static crop(id: string, name: string, kind: string, stand: string): string {
    return ModuleSource.field({ field: 'item', value: { id, kind, place: stand, inside: true, hidden: `${stand}_hid`,
      name } }, `  Item ${id} ${JSON.stringify(name)} is ${kind} in ${stand} hidden until ${stand}_hid.`,
    { generator: 'region-growth', construct: 'Item' });
  }
  static lines(region: Region): string[] {
    const lines: string[] = [];
    const roads = new Set(RegionGeography.roads(region).map(r => r.way)), greens = new Set<string>();
    const climate = RegionWeather.climate(region);
    const wild = this.places(region).map(place => ({ place,
      here: this.grown(this.keyed(region, { ...place, climate }), this.habitats(region, place.cells),
        this.rocks(region, place.cells)) }));
    const gardens = this.planted(region);
    for (const g of gardens) { greens.add(g.place.id); }
    for (const { place, here } of [...wild, ...gardens]) {
      for (const [id, o] of here) {
        const stand = `${place.id}_${id}`;
        // A stand by a road is somewhere along it, not wherever the road is seen from; one of a town's, in its gardens.
        const said = roads.has(place.id) ? o.stand!.replace(/ here\b/, ' along the road')
          : greens.has(place.id) ? o.stand!.replace(/ here\b/, ' in the gardens about the green') : o.stand!;
        lines.push(...this.stand(stand, `the ${o.name.toLowerCase()}`, place.id, said),
          ModuleSource.asserted(this.provenance, 'grows', stand), this.hid(stand, place.id));
        for (let n = 1; n <= (o.count ?? 1); n++) {
          lines.push(this.crop(`${stand}_${n}`, o.gathered!, o.yields!, stand),
            ModuleSource.asserted(this.provenance, 'crop', `${stand}_${n}`, stand));
        }
        // What else is cut from it: a pole from the willows (a barrow's switch wants one; no shop near may sell it).
        for (let n = 1; o.cut && n <= (o.cut.count ?? 1); n++) {
          lines.push(this.crop(`${stand}_cut${n}`, o.cut.gathered, o.cut.yields, stand),
            ModuleSource.asserted(this.provenance, 'crop', `${stand}_cut${n}`, stand));
        }
      }
    }
    return lines;
  }
}
