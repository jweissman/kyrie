import { Terrain } from './land/terrain';
import { ReferenceSettlement } from './reference-settlement';
import sites from '../../data/generation/scenes/sites.json';
import type { Atlas, Way } from './land/atlas';
import type { Landmark } from './region-land';
import type { Region, Settlement, Site } from './region-writer';

type Spot = [number, number];
// A road between two settlements and the land it is known by: the river it fords or bridges, the pass it climbs,
// the wood it runs through. Its way is the stretch of country between, where travellers meet and are waylaid.
export interface Road { from: Settlement; to: Settlement; land: string; way: string; spot: Spot; form?: Landmark;
  route: Way }
// Where a site stands: the wild country (or the stretch of open country) it is in, its cell, and the settlement
// nearest it, which knows it.
export interface Seat { site: Site; land: string; spot: Spot; town: Settlement; form?: Landmark }

// Where everything in a generated region lies, from its atlas (see Atlases): the settlements on the cells people
// settled, the roads between them as the land let them run, the wild country, and the sites in it. Positions on the
// region's chart are the cells themselves.
export class RegionGeography {
  static readonly country: Record<string, string> = { forest: 'woods', marsh: 'fen', mountain: 'fells', frost: 'snowfields' };
  // How each kind of site looks come to: the author's (data/generation/scenes/sites.json).
  static readonly looks: Record<string, string> = Object.fromEntries(Object.entries(sites.kinds)
    .map(([k, v]) => [k, v.look]));
  static atlas(region: Region): Atlas {
    if (!region.atlas) { throw new Error(`${region.name} has no atlas`); }
    return region.atlas;
  }
  static spot(region: Region, cell: number): Spot {
    const land = this.atlas(region).land;
    return [Terrain.x(land, cell), Terrain.y(land, cell)];
  }
  static town(region: Region, i: number): Spot { return this.spot(region, region.settlements[i]!.cell!); }
  static roads(region: Region): Road[] {
    const atlas = this.atlas(region);
    return atlas.ways.map(way => {
      const from = region.settlements[way.start]!, to = region.settlements[way.end]!;
      const middle = way.cells[Math.floor(way.cells.length / 2)]!, form = this.form(region, way);
      return { from, to, land: `${from.id}_${to.id}_land`, way: `${from.id}_${to.id}_way`,
        spot: this.spot(region, middle), route: way, ...form ? { form } : {} };
    });
  }
  // What a road is known by: the river it crosses (the largest, if more than one), the pass it climbs, or the wild
  // country most of it runs through.
  static form(region: Region, way: Way): Landmark | undefined {
    const atlas = this.atlas(region), crossing = way.crossings[0];
    const river = crossing && atlas.rivers[crossing.river];
    if (river) { return { id: 'river', form: 'river', ...river.naming }; }
    if (way.over) { return { id: 'pass', form: 'pass', ...way.over }; }
    const wood = atlas.zones.find(z => z.wild === 'wood' && way.cells.filter(c => z.cells.includes(c)).length * 2
      >= way.cells.length);
    return wood ? { id: 'wood', form: 'wood', ...wood.naming } : undefined;
  }
  static seats(region: Region): Seat[] {
    return region.sites.filter(site => site.cell !== undefined).map(site => ({ site, town: this.near(region, site),
      spot: this.spot(region, site.cell!), land: site.zone ?? `${site.id}_land` }));
  }
  // The settlement each site is reached from: the one it names, or the nearest.
  static near(region: Region, site: Site): Settlement {
    const named = region.settlements.find(s => s.id === site.near);
    if (named || site.cell === undefined) { return named ?? region.settlements[0]!; }
    // Not from the reference game's town, where the country has another: it tells of its old woods alone (the owner,
    // 26 November: "the First Town and the Big Dungeon and not much else around at all").
    const land = this.atlas(region).land, others = ReferenceSettlement.others(region);
    return [...others.length ? others : region.settlements].sort((a, b) => Terrain.distance(land, a.cell!, site.cell!)
      - Terrain.distance(land, b.cell!, site.cell!))[0]!;
  }
  // Which way one spot lies from another, as people say it: "north", "south-east".
  static compass(from: Spot, to: Spot): string {
    const [dx, dy] = [to[0] - from[0], to[1] - from[1]];
    const ns = dy < 0 ? 'north' : dy > 0 ? 'south' : '', ew = dx < 0 ? 'west' : dx > 0 ? 'east' : '';
    if (!ns && !ew) { return 'here'; }
    if (Math.abs(dx) > 2 * Math.abs(dy)) { return ew; }
    if (Math.abs(dy) > 2 * Math.abs(dx)) { return ns; }
    return `${ns}-${ew}`;
  }
  static terrain(t: string): string {
    return ({ forest: 'forest', marsh: 'fen', mountain: 'upland', frost: 'frozen', desert: 'desert', hills: 'hill' } as
      Record<string, string>)[t] ?? t;
  }
  // What a name means, when it was given in the folk's own tongue: " The name is Westron for “cold hill”."
  static meaning(place: { gloss?: string; tongue?: string }): string {
    if (!place.gloss || !place.tongue) { return ''; }
    return ` The name is ${place.tongue}${place.tongue === 'Aenean' ? ', the old tongue,' : ''} for “${place.gloss}”.`;
  }
  // Where a settlement lies, as it is seen from its heart, told with its description so that the land is met before
  // it is crossed: the river going by below its houses, the lake beyond its roofs, the fells behind; not when it grew
  // up (doc/authoring/narratology.md (archived: docs-prune-2026-12-28)). What the scene has said already (a ford's
  // river, a harbour's water) is not
  // said again.
  static placement(region: Region, i: number, shore = true, said = ''): string {
    const atlas = this.atlas(region), seat = atlas.seats[i], s = region.settlements[i];
    if (!seat || !s) { return ''; }
    const near = [seat.cell, ...Terrain.neighbours(atlas.land, seat.cell)];
    const rivers = atlas.rivers.filter(r => r.cells.some(c => near.includes(c))).map(r => r.naming.name)
      .filter(r => !said.includes(r));
    const lake = atlas.lakes.find(l => l.cells.some(c => near.includes(c)))?.naming.name;
    const where = rivers.length > 1 ? `Below the houses the ${rivers[1]} runs into the ${rivers[0]}`
      : rivers.length ? `The ${rivers[0]} runs by below the houses` : '';
    const over = !lake || said.includes(lake) ? '' : where ? `, and beyond the roofs lies the ${lake}`
      : `Beyond the roofs lies the ${lake}`;
    const fells = seat.lie.includes('fells') ? 'The fells rise steeply behind the last houses. ' : '';
    const coast = !shore ? '' : seat.lie.includes('harbour') ? 'Boats are drawn up where the shore gives a landing. '
      : seat.lie.includes('coast') ? 'The sea is close; you can smell it. ' : '';
    const first = `${where}${over}`;
    return `${first ? `${first}. ` : ''}${fells}${coast}`;
  }

}
