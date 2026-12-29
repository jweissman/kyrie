import { describe, expect, it } from 'bun:test';
import { WorldAssembler } from '../src/world/world-assembler';
import { NodeBundleSource } from '../src/campaign/node-bundle-source';
import { PlayerView } from '../src/presentation/player-view';
import { Countries } from '../src/world/countries';
import { Provinces } from '../src/world/provinces';
import { Terrain } from '../src/world/land/terrain';
import { RegionGeography } from '../src/world/region-geography';
import { MapPlay } from './support/map-play';
import { WorldDrawings } from '../src/world/world-drawings';
import { Played } from './support/played';

// The four provinces placed by integrate3-1201, each as the others are placed: their own specs are their folders'
// (data/adventures/<id>/specs); where each stands in a world that goes on is the world's, read here.
// The Sea Is Late in a world that goes on: a province of the first country, as every adventure is
// (test/small/every-adventure-placed), placed after the others so that no way in placed before moves. Its way in stands
// to the east, on the coast, on fen and heath where the harbour's flat runs out, clear of the others and never in the
// first town's neighbourhood (what is integrated is found by travel, not at the start; the town's lead after the first
// return points there: test/features/world/the-town-leads-on); set out for on the map, its road comes down to the
// Landfall road, where the harbour wall stands in front of the mud.
describe('The Sea Is Late, placed', () => {
  it('stands its way in to the east, clear of the others, and away from the first town', async () => {
    expect(Countries.provinces.map(c => c.id)).toContain('dryfleet');
    const w = await WorldAssembler.assemble('kite', NodeBundleSource.shared), all = w.report.region.provinces ?? [];
    const province = all.find(p => p.country === 'dryfleet');
    expect(province?.name).toBe('the Seaward Flat');
    expect(all.filter(p => p.gate.cell === province!.gate.cell).map(p => p.country)).toEqual(['dryfleet']);
    for (const seed of ['kite', 'a1', 'b2', 'debt']) {
      const region = WorldAssembler.region(seed, [0, 0]), town = region.settlements[0]!;
      const gate = Provinces.situate(region).find(p => p.country === 'dryfleet')!.gate;
      expect(Terrain.distance(RegionGeography.atlas(region).land, town.cell!, gate.cell)).toBeGreaterThanOrEqual(4);
      expect(gate.road.cells[0]).not.toBe(town.cell);
    }
  }, 120000);
  it('is set out for on the map, and its road comes down to the Landfall road', async () => {
    const j = await MapPlay.start('kite', 'debt');
    expect(await MapPlay.press(j, 'region__gate_dryfleet')).toEqual({ to: 'region__gate_dryfleet', arrived: true });
    expect(j.campaign.installed).toContain('pdryfleet');
    const road = PlayerView.choices(j.campaign).find(x => x.choice.id.endsWith(',pdryfleet__road)'));
    expect(road?.choice.id).toBeDefined();
    await Played.leg(j.session, road!.choice.id);
    expect(MapPlay.at(j)).toBe('pdryfleet__road');
    expect(j.campaign.module.entities.some(e => e.id === 'pdryfleet__ketil')).toBe(true);
  }, 900000);
});

// Rejoinder in a world that goes on: a province of the first country, as every adventure is
// (test/small/every-adventure-placed), placed after the others so that no way in placed before moves. Its way in stands
// to the west, on fell and heath above the red canyon, clear of the others and never in the first town's neighbourhood
// (what is integrated is found by travel, not at the start; the town's lead after the first return points there:
// test/features/world/the-town-leads-on); set out for on the map, its road comes down to the road above Rejoinder.
describe('Rejoinder, placed', () => {
  it('stands its way in clear of the others, and away from the first town', async () => {
    expect(Countries.provinces.map(c => c.id)).toContain('rejoinder');
    const w = await WorldAssembler.assemble('kite', NodeBundleSource.shared), all = w.report.region.provinces ?? [];
    const province = all.find(p => p.country === 'rejoinder');
    expect(province?.name).toBe('the Reply country');
    expect(all.filter(p => p.gate.cell === province!.gate.cell).map(p => p.country)).toEqual(['rejoinder']);
    for (const seed of ['kite', 'a1', 'b2', 'debt']) {
      const region = WorldAssembler.region(seed, [0, 0]), town = region.settlements[0]!;
      const gate = Provinces.situate(region).find(p => p.country === 'rejoinder')!.gate;
      expect(Terrain.distance(RegionGeography.atlas(region).land, town.cell!, gate.cell)).toBeGreaterThanOrEqual(4);
      expect(gate.road.cells[0]).not.toBe(town.cell);
    }
  }, 120000);
  it('is set out for on the map, and its road comes down to the road above Rejoinder', async () => {
    const j = await MapPlay.start('kite', 'debt');
    expect(await MapPlay.press(j, 'region__gate_rejoinder')).toEqual({ to: 'region__gate_rejoinder', arrived: true });
    expect(j.campaign.installed).toContain('prejoinder');
    const road = PlayerView.choices(j.campaign).find(x => x.choice.id.endsWith(',prejoinder__road)'));
    expect(road?.choice.id).toBeDefined();
    await Played.leg(j.session, road!.choice.id);
    expect(MapPlay.at(j)).toBe('prejoinder__road');
    expect(j.campaign.module.entities.some(e => e.id === 'prejoinder__ines')).toBe(true);
  }, 900000);
});

// The Still Hours in a world that goes on: a province of the first country, as every adventure is
// (test/small/every-adventure-placed), placed after the others so that no way in placed before moves. Its way in stands
// to the south, on wood and meadow at the Sellow's edge, clear of the others and never in the first town's
// neighbourhood (what is integrated is found by travel, not at the start; the town's lead after the first return points
// there: test/features/world/the-town-leads-on); set out for on the map, its road comes down to the Stile road.
describe('The Still Hours, placed', () => {
  it('stands its way in clear of the others, and away from the first town', async () => {
    expect(Countries.provinces.map(c => c.id)).toContain('stillhours');
    const w = await WorldAssembler.assemble('kite', NodeBundleSource.shared), all = w.report.region.provinces ?? [];
    const province = all.find(p => p.country === 'stillhours');
    expect(province?.name).toBe('Haywad on the Sellow');
    expect(all.filter(p => p.gate.cell === province!.gate.cell).map(p => p.country)).toEqual(['stillhours']);
    for (const seed of ['kite', 'a1', 'b2', 'debt']) {
      const region = WorldAssembler.region(seed, [0, 0]), town = region.settlements[0]!;
      const gate = Provinces.situate(region).find(p => p.country === 'stillhours')!.gate;
      expect(Terrain.distance(RegionGeography.atlas(region).land, town.cell!, gate.cell)).toBeGreaterThanOrEqual(4);
      expect(gate.road.cells[0]).not.toBe(town.cell);
    }
  }, 120000);
  it('is set out for on the map, and its road comes down to the Stile road', async () => {
    const j = await MapPlay.start('kite', 'debt');
    expect(await MapPlay.press(j, 'region__gate_stillhours')).toEqual({ to: 'region__gate_stillhours', arrived: true });
    expect(j.campaign.installed).toContain('pstillhours');
    const road = PlayerView.choices(j.campaign).find(x => x.choice.id.endsWith(',pstillhours__road)'));
    expect(road?.choice.id).toBeDefined();
    await Played.leg(j.session, road!.choice.id);
    expect(MapPlay.at(j)).toBe('pstillhours__road');
    expect(j.campaign.module.entities.some(e => e.id === 'pstillhours__edda')).toBe(true);
  }, 900000);
});

// The Fair on Old Winnard in a world that goes on: a province of the first country, as every adventure is
// (test/small/every-adventure-placed), placed after the others so that no way in placed before moves. Its way in stands
// to the south, on fen and meadow by the Slakes, clear of the others and never in the first town's neighbourhood (what
// is integrated is found by travel, not at the start; the town's lead after the first return points there:
// test/features/world/the-town-leads-on); set out for on the map, its road comes down to the Ebbscar road.
describe('The Fair on Old Winnard, placed', () => {
  it('stands its way in clear of the others, and away from the first town', async () => {
    expect(Countries.provinces.map(c => c.id)).toContain('winnard');
    const w = await WorldAssembler.assemble('kite', NodeBundleSource.shared), all = w.report.region.provinces ?? [];
    const province = all.find(p => p.country === 'winnard');
    expect(province?.name).toBe('the Hexam Slakes');
    expect(all.filter(p => p.gate.cell === province!.gate.cell).map(p => p.country)).toEqual(['winnard']);
    for (const seed of ['kite', 'a1', 'b2', 'debt']) {
      const region = WorldAssembler.region(seed, [0, 0]), town = region.settlements[0]!;
      const gate = Provinces.situate(region).find(p => p.country === 'winnard')!.gate;
      expect(Terrain.distance(RegionGeography.atlas(region).land, town.cell!, gate.cell)).toBeGreaterThanOrEqual(4);
      expect(gate.road.cells[0]).not.toBe(town.cell);
    }
  }, 120000);
  it('is set out for on the map, and its road comes down to the Ebbscar road', async () => {
    const j = await MapPlay.start('kite', 'debt');
    expect(await MapPlay.press(j, 'region__gate_winnard')).toEqual({ to: 'region__gate_winnard', arrived: true });
    expect(j.campaign.installed).toContain('pwinnard');
    const road = PlayerView.choices(j.campaign).find(x => x.choice.id.endsWith(',pwinnard__road)'));
    expect(road?.choice.id).toBeDefined();
    await Played.leg(j.session, road!.choice.id);
    expect(MapPlay.at(j)).toBe('pwinnard__road');
    expect(j.campaign.module.entities.some(e => e.id === 'pwinnard__thorne')).toBe(true);
  }, 900000);
});

// The provinces placed by integrate4-1201, each in a world that goes on as the four above: a province of the first
// country (test/small/every-adventure-placed), placed after the others so that no way in placed before moves, clear of
// the others and never in the first town's neighbourhood (found by travel, not at the start; the town's lead after the
// first return points there: test/features/world/the-town-leads-on). Set out for on the map, its road comes down to
// its way in, where its marker stands in the country installed. Literal tables, read without running (haystack).
const placed4: Record<string, [string, string]> = {
  latethunder: ['the Brattle Cleugh', 'drice'],
  ridgerace: ['Thackrow', 'wickes'],
  lowlight: ['the Pellmouth country', 'marde'],
};
describe('The provinces of integrate4-1201, placed', () => {
  it.each([['latethunder'], ['ridgerace'], ['lowlight']] as const)(
    'stands %s\'s way in clear of the others, and away from the first town',
    async id => {
      expect(Countries.provinces.map(c => c.id)).toContain(id);
      const w = await WorldAssembler.assemble('kite', NodeBundleSource.shared), all = w.report.region.provinces ?? [];
      const province = all.find(p => p.country === id);
      expect(province?.name).toBe(placed4[id]![0]);
      expect(all.filter(p => p.gate.cell === province!.gate.cell).map(p => p.country)).toEqual([id]);
      for (const seed of ['kite', 'a1', 'b2', 'debt']) {
        const region = WorldAssembler.region(seed, [0, 0]), town = region.settlements[0]!;
        const gate = Provinces.situate(region).find(p => p.country === id)!.gate;
        expect(Terrain.distance(RegionGeography.atlas(region).land, town.cell!, gate.cell)).toBeGreaterThanOrEqual(4);
        expect(gate.road.cells[0]).not.toBe(town.cell);
      }
    }, 120000);
  it.each([['latethunder'], ['ridgerace'], ['lowlight']] as const)(
    'is set out for on the map, and %s\'s road comes down to its way in',
    async id => {
      const j = await MapPlay.start('kite', 'debt');
      expect(await MapPlay.press(j, `region__gate_${id}`)).toEqual({ to: `region__gate_${id}`, arrived: true });
      expect(j.campaign.installed).toContain(`p${id}`);
      const road = PlayerView.choices(j.campaign).find(x => x.choice.id.endsWith(`,p${id}__road)`));
      expect(road?.choice.id).toBeDefined();
      await Played.leg(j.session, road!.choice.id);
      expect(MapPlay.at(j)).toBe(`p${id}__road`);
      expect(j.campaign.module.entities.some(e => e.id === `p${id}__${placed4[id]![1]}`)).toBe(true);
    }, 900000);
});

// The provinces placed beyond2-1201 (OR-5910): placed after the first country filled (countries.json's late), each
// takes a way in four hexes or more from the first town and off every road, looked for further in on the country's
// interior land where the edge on its side has no room left (Gates' apart), so that nothing placed before moves and
// no country beyond is needed (the owner, 1 December: authored stories are laid into one country). The town leads to
// them after the others (test/features/world/the-town-leads-on walks each to its way in).
describe('The provinces placed after the first country filled (OR-5910)', () => {
  it('places each within the first country, four hexes or more from its town and off the roads', async () => {
    for (const seed of ['s0', 'kite', 'a1', 'debt']) {
      const { region } = await WorldDrawings.of(seed, NodeBundleSource.shared);
      const atlas = RegionGeography.atlas(region), town = region.settlements[0]!;
      const roads = new Set(atlas.ways.flatMap(w => w.cells));
      // And no story without a way in: a country of sixty-eight had left up to eleven out of a world (OR-13237).
      const given = new Set((region.provinces ?? []).map(p => p.country));
      expect([seed, Countries.provinces.map(c => c.id).filter(id => !given.has(id))]).toEqual([seed, []]);
      const late = (region.provinces ?? []).filter(x => Countries.provinces.find(c => c.id === x.country)!.late);
      // Borrowed Bell joined the late provinces with the corpus raised (abc097a41: countries.json marks it late); and
      // A Hill Left Off and The Long Line on 25 December, and the rest on the 26th.
      expect(late.map(p => p.country))
        .toEqual(['glassfall', 'haywad', 'candlewing', 'whaleface', 'skirl', 'borrowedbell', 'leftoff', 'longline',
          'gaddow', 'drumble', 'crowle', 'bounds', 'strawking', 'soulby', 'bearsrind',
          'lastnote', 'lotforty', 'smoor', 'kettlewarm']);
      for (const p of late) {
        expect(Terrain.distance(atlas.land, town.cell!, p.gate.cell)).toBeGreaterThanOrEqual(Provinces.apart);
        expect(roads.has(p.gate.cell)).toBe(false);
      }
    }
  }, 240000);
});
