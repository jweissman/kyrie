import { describe, expect, it } from 'bun:test';
import { WorldAssembler } from '../src/world/world-assembler';
import { NodeBundleSource } from '../src/campaign/node-bundle-source';
import { PlayerView } from '../src/presentation/player-view';
import { Countries } from '../src/world/countries';
import { Provinces } from '../src/world/provinces';
import { Terrain } from '../src/world/land/terrain';
import { RegionGeography } from '../src/world/region-geography';
import { MapPlay } from './support/map-play';
import { Played } from './support/played';

// When the Moths Are Late in a world that goes on: a province of the first country, as every adventure is
// (test/small/every-adventure-placed), placed after the others so that no way in placed before moves. Its way in
// stands to the west, on hills and heath under the Lantern Scarp, clear of the others and never in the first town's
// neighbourhood (what is integrated is found by travel, not at the start); set out for on the map, its road comes
// up the terrace road into Ombry Steps.
describe('When the Moths Are Late, placed', () => {
  it('stands its way in to the west, clear of the others, and away from the first town', async () => {
    expect(Countries.provinces.map(c => c.id)).toContain('ombry');
    const w = await WorldAssembler.assemble('kite', NodeBundleSource.shared), all = w.report.region.provinces ?? [];
    const province = all.find(p => p.country === 'ombry');
    expect(province?.name).toBe('the Ombry country');
    expect(all.filter(p => p.gate.cell === province!.gate.cell).map(p => p.country)).toEqual(['ombry']);
    for (const seed of ['kite', 'a1', 'b2', 'debt']) {
      const region = WorldAssembler.region(seed, [0, 0]), town = region.settlements[0]!;
      const gate = Provinces.situate(region).find(p => p.country === 'ombry')!.gate;
      expect(Terrain.distance(RegionGeography.atlas(region).land, town.cell!, gate.cell)).toBeGreaterThanOrEqual(4);
      expect(gate.road.cells[0]).not.toBe(town.cell);
    }
  }, 120000);
  it('is set out for on the map, and its road is the carters\' turning below the Steps', async () => {
    const j = await MapPlay.start('kite', 'debt');
    expect(await MapPlay.press(j, 'region__gate_ombry')).toEqual({ to: 'region__gate_ombry', arrived: true });
    expect(j.campaign.installed).toContain('pombry');
    const road = PlayerView.choices(j.campaign).find(x => x.choice.id.endsWith(',pombry__road)'));
    expect(road?.choice.id).toBeDefined();
    await Played.leg(j.session, road!.choice.id);
    expect(MapPlay.at(j)).toBe('pombry__road');
    expect(j.campaign.module.entities.some(e => e.id === 'pombry__cuthra')).toBe(true);
  }, 900000);
});
