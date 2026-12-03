import { Provinces } from './provinces';
import { RegionBorders } from './region-borders';
import { RegionGeography } from './region-geography';
import { RegionRoads } from './region-roads';
import { RegionTracts } from './region-tracts';
import { RegionZones } from './region-zones';
import type { Region } from './region-writer';

// What a country's manifest says of its land (RegionWriter.manifest's chart).
export class RegionChart {
  // The region's land for its map: the cover of each cell, the rivers and roads, and the cell of each place on it.
  static of(region: Region, roads: ReturnType<typeof RegionGeography.roads>): object {
    const atlas = RegionGeography.atlas(region), glyphs: Record<string, string> = { sea: '~', lake: 'o', fen: ',',
      meadow: '.', wood: 'w', heath: 'h', fell: 'f', peak: 'p' };
    return { width: atlas.land.width, height: atlas.land.height, cover: atlas.land.cover.map(c => glyphs[c]).join(''),
      rivers: atlas.rivers.map(r => r.cells), springs: atlas.rivers.map(r => r.spring ?? []),
      falls: atlas.rivers.map(r => r.fall ?? -1),
      roads: Object.fromEntries([...roads.map(r => [r.way, r.route.cells]),
        ...atlas.borders.map(b => [RegionBorders.room(b), b.road.cells]),
        ...(region.provinces ?? []).map(p => [Provinces.room(p.country), p.gate.road.cells])]),
      rooms: Object.fromEntries(roads.map(r => [r.way, r.route.cells[RegionRoads.room(r)]])),
      parts: Object.fromEntries(atlas.zones.flatMap(z => z.parts.map((cells, i) => [RegionZones.room(z, i), cells]))),
      // What each name means, in the tongue it was given in: kept with the chart, not said in the place's description.
      glosses: Object.fromEntries([...region.settlements, ...region.sites].filter(x => x.gloss && x.tongue)
        .map(x => [x.id, `${x.tongue}${x.tongue === 'Aenean' ? ', the old tongue,' : ''} for “${x.gloss}”`])),
      kinds: Object.fromEntries(region.sites.map(w => [w.id, w.kind])),
      places: Object.fromEntries([...region.settlements.map(s => [s.id, s.cell]),
        ...atlas.zones.flatMap(z => RegionZones.landmarks(region, z).map(l => [l.id, l.cell])),
        ...region.sites.filter(w => w.cell !== undefined).map(w => [w.id, w.cell]),
        ...atlas.borders.map(b => [RegionBorders.room(b), b.cell]),
        ...(region.provinces ?? []).flatMap(p => [[Provinces.room(p.country), p.gate.cell],
          ...p.region ? [[p.region, p.gate.cell]] : []]),
        ...atlas.zones.map(z => [z.id, z.centres[0]]), ...Object.entries(RegionTracts.places(region))]) };
  }
}
