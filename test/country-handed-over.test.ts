import { describe, expect, it } from 'bun:test';
import type { Entity, LandChart } from 'kyr-lang';
import { PlayMaps, type Drawn } from '../src/cli/service/play-maps';
import { LandModel } from '../src/presentation/land-model';
import type { RegionChart } from '../src/presentation/screen-types';
import { RegionChart as Charted } from '../src/world/region-chart';
import { RegionGeography } from '../src/world/region-geography';
import type { Region } from '../src/world/region-writer';
import { RegionZones } from '../src/world/region-zones';
import { WorldAssembler } from '../src/world/world-assembler';
import { HexLand } from '../web/reader/hex-land';
import { Tiny } from './support/tiny';

type Land = NonNullable<RegionChart['land']>;
// Drawn countries half walked, each with no world about it: the towns, roads, landmarks and open country a company has
// come to are drawn by chance from the seed, so few that about half the land is known, and of the rest it has been told
// of a third. What the map is drawn from is the land's own rows (LandModel), as the screen's are.
class HalfWalked {
  readonly region: Region;
  readonly entities = new Map<string, Entity>();
  readonly country: RegionChart;
  constructor(readonly seed: string) {
    const region = this.region = WorldAssembler.region(seed, [0, 0]), roads = RegionGeography.roads(region);
    const chart = Charted.of(region, roads) as LandChart;
    this.place('region', region.name, 'region');
    for (const s of region.settlements) {
      this.place(s.id, s.name, 'settlement', 'region'); this.place(`${s.id}_green`, `${s.name} green`, 'room', s.id);
    }
    for (const z of RegionGeography.atlas(region).zones) {
      this.place(z.id, z.naming.name, 'wilderness', 'region');
      z.parts.forEach((_, i) => { this.place(RegionZones.room(z, i), `the heart of ${z.naming.name}`, 'room', z.id); });
      for (const l of RegionZones.landmarks(region, z)) { this.place(l.id, l.name, 'room', z.id); }
    }
    for (const w of region.sites) { this.place(w.id, w.name, 'site', 'region'); }
    for (const id of Object.keys({ ...chart.places, ...chart.roads })) {
      if (!this.entities.has(id)) { this.place(id, LandModel.tract.test(id) ? 'open country' : `the place ${id}`, 'room', 'region'); }
    }
    this.country = this.walked(chart);
  }
  private place(id: string, name: string, kind: string, parent?: string): void {
    this.entities.set(id, { id, name, type: 'place', space: { kind, ...parent ? { parent } : {} } } as unknown as Entity);
  }
  // The chance of a place, by the seed.
  private by(id: string, n: number): number {
    return HexLand.hash([...id].reduce((a, c) => a * 31 + c.charCodeAt(0) | 0, 7), Number(this.seed.slice(4)) * 3 + n);
  }
  private walked(chart: LandChart): RegionChart {
    const { settlements } = this.region, ids = [...this.entities.keys()], home = settlements[0]!.id;
    const visited = new Set([`${home}_green`, ...ids.filter(id => this.by(id, 1) < (LandModel.tract.test(id) ? .006 : .05)
      && !settlements.some(s => s.id === id))]);
    const told = ids.filter(id => !visited.has(id) && !LandModel.tract.test(id) && this.by(id, 2) < .33);
    const model = new LandModel(chart, this.entities), W = chart.width;
    const wide = [...this.entities.values()].filter(e => ['settlement', 'wilderness'].includes(e.space!.kind));
    const areas = wide.flatMap(e => {
      const inside = (id: string) => id === e.id || this.entities.get(id)?.space?.parent === e.id;
      const cell = chart.places[e.id] ?? 0;
      const been = [...visited].some(inside);
      return been || told.some(inside) ? [{ id: e.id, name: e.name, kind: e.space!.kind, x: cell % W,
        y: Math.floor(cell / W), visited: been, here: e.id === home }] : [];
    });
    return { areas, edges: [], within: {}, ...this.region.terrain ? { terrain: this.region.terrain } : {},
      land: model.placed(model.land({ visited, told }, [], areas), `${home}_green`) };
  }
  page(country = this.country): Promise<string> {
    return PlayMaps.html({ country, screen: { path: [{ id: 'region', name: this.region.name, kind: 'region' }],
      place: { id: 'here', name: 'the green' } } } as unknown as Drawn, []);
  }
  // The same company's map where all it has not seen is otherwise: other land on every hex it does not know, and every
  // river and road gone but where it is known and the next hex, toward which it is seen to go.
  otherwise(): RegionChart {
    const land = this.country.land!, known = new Set(land.known);
    const other: Record<string, string> = { '~': 'p', o: 'f', ',': 'w', '.': '~', w: 'o', h: ',', f: '.', p: 'h' };
    const cut = (cells: number[]) => cells.map((c, i) =>
      known.has(c) || known.has(cells[i - 1]!) || known.has(cells[i + 1]!) ? c : -99);
    const changed: Land = { ...land, cover: [...land.cover].map((c, i) => known.has(i) ? c : other[c]!).join(''),
      rivers: land.rivers.map(cut),
      roads: Object.fromEntries(Object.entries(land.roads).map(([id, cells]) => [id, cut(cells)])) };
    return { ...this.country, land: changed };
  }
  // The names of the country that are in nothing the company knows.
  unknown(): string[] {
    const { areas, land } = this.country, atlas = RegionGeography.atlas(this.region);
    const said = [this.region.name, ...areas.map(a => a.name), ...land!.marks.map(m => m.name)].join(' · ');
    return [...[...this.region.settlements, ...this.region.sites].map(e => e.name),
      ...[...atlas.zones, ...atlas.rivers, ...atlas.lakes].map(z => z.naming.name)]
      .filter(name => !said.includes(name));
  }
}

describe('the country handed over', () => {
  it('has nothing unseen on it, over a hundred countries half walked, and is under a megabyte', async () => {
    let hidden = 0, dark = 0, known = 0, most = 0;
    for (let i = 0; i < 100; i++) {
      const c = new HalfWalked(`walk${i}`), html = await c.page(), land = c.country.land!, names = c.unknown();
      expect([c.seed, names.filter(n => html.includes(n))]).toEqual([c.seed, []]);
      expect(await c.page(c.otherwise()) === html ? c.seed : `${c.seed} shows what is not known`).toBe(c.seed);
      hidden += names.length; most = Math.max(most, html.length);
      known += land.known.length; dark += land.width * land.height - land.known.length;
    }
    // There was much to hide, and much to show.
    expect(hidden).toBeGreaterThan(500);
    expect(Math.min(known, dark) / (known + dark)).toBeGreaterThan(.3);
    expect(most).toBeLessThan(1_000_000);
  }, 120_000);
  it('has every town known of by its name, and every place that a note may be written of on it', async () => {
    const c = new HalfWalked('walk1'), html = await c.page(), on = PlayMaps.places({ country: c.country } as Drawn);
    const towns = c.country.areas.filter(a => a.kind === 'settlement');
    expect(towns.length).toBeGreaterThan(1);
    for (const t of towns) { expect(html).toContain(`${t.name}</tspan>`); expect(on.map(p => p.id)).toContain(t.id); }
    expect(on.length).toBeGreaterThan(towns.length);
  });
  // Played: from a town of two places, the town's plan and then the country; the smithy nobody has shown them is on
  // neither.
  it('has the plan of the town the company is in before it, with what they know of the town alone', async () => {
    const t = await Tiny.start(`
      Place shire "the Reedlands" is region.
      Place hythe "Hythe" is settlement within shire.
      Place green "the green" is room within hythe outdoors.
      Place inn "the Oar" is room within hythe indoors.
      Place yard "the smithy yard" is room within hythe outdoors.
      Place ashby "Ashby" is settlement within shire.
      Place cross "Ashby cross" is room within ashby outdoors.
      Passage door "the inn's door" is door between green and inn taking 1 minute.
      Passage back "the back lane" is path between inn and yard taking 1 minute.
      Passage fen_road "the fen road" is road between green and cross taking 2 hours.
      Company party "You" of 1 at green.
      Observe g at green when true "A green, and a road going east over the fen.".
      Goal false.`, { horizon: [] });
    const drawn = PlayMaps.of(t.session.campaign), html = await PlayMaps.html(drawn, [{ placeId: 't__inn', text: 'Shut.' }]);
    expect(PlayMaps.places(drawn).map(p => p.name)).toEqual(expect.arrayContaining(['the green', 'the Oar', 'Hythe', 'Ashby']));
    expect([...html.matchAll(/<h[12]>([^<]*)/g)].map(m => m[1])).toEqual(['Hythe', 'The Reedlands']);
    expect(html.match(/<g class="note">/g)).toHaveLength(1);
    expect(html).not.toContain('smithy');
  });
});
