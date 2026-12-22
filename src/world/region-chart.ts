import { Histories } from './history/histories';
import { Provinces } from './provinces';
import { RegionBorders } from './region-borders';
import { RegionElements } from './region-elements';
import { RegionGeography } from './region-geography';
import { RegionRoads } from './region-roads';
import { RegionSites } from './region-sites';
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
      // A site gone into (its works, its deep) is written as <its ground>_site (data/generation/works, deep/sites.kyrt).
      grounds: Object.fromEntries(region.sites.map(w => [`${w.id}_site`, w.id])),
      signs: this.signs(region), forms: this.forms(region),
      places: Object.fromEntries([...region.settlements.map(s => [s.id, s.cell]),
        ...atlas.zones.flatMap(z => RegionZones.landmarks(region, z).map(l => [l.id, l.cell])),
        ...region.sites.filter(w => w.cell !== undefined).map(w => [w.id, w.cell]),
        ...atlas.borders.map(b => [RegionBorders.room(b), b.cell]),
        ...(region.provinces ?? []).flatMap(p => [[Provinces.room(p.country), p.gate.cell],
          ...p.region ? [[p.region, p.gate.cell]] : []]),
        ...RegionElements.places(region).map(e => [e.id, e.cell]),
        ...atlas.zones.map(z => [z.id, z.centres[0]]), ...Object.entries(RegionTracts.places(region))]) };
  }
  // What each other place on the land is, for the map's sign, as the world made it: each landmark of wild country by
  // its kind (a grove, a tarn, a ford) and an edge where a way comes in as a way; a march-stone; the way into a
  // province as its gate. The map had read them from words in their names ("the edge of", "gate", and a wood called
  // Oakhurst a grove at every edge of it: OR-5201).
  static signs(region: Region): Record<string, string> {
    const atlas = RegionGeography.atlas(region);
    return Object.fromEntries([
      ...atlas.zones.flatMap(z => RegionZones.landmarks(region, z).flatMap(l => l.sign ? [[l.id, l.sign]] : [])),
      ...RegionElements.places(region).map(e => [e.id, e.sign]),
      ...atlas.borders.map(b => [RegionBorders.room(b), 'stone']),
      ...(region.provinces ?? []).map(p => [Provinces.room(p.country), 'gate'])]);
  }
  // How each work of a plan with shapes stands (a round tower, a square, a half-fallen: see WorkPlan.forms).
  static forms(region: Region): Record<string, string> {
    return Object.fromEntries(region.sites.flatMap(w => {
      const forms = w.work && Histories.plan(w.work.plan).forms;
      return forms ? [[w.id, forms[RegionSites.shape(region, w)]!]] : [];
    }));
  }
}
