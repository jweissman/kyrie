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

// The Blue Hour at Woadsel in a world that goes on: a province of the first country, as every adventure is
// (test/small/every-adventure-placed), placed after the others so that no way in placed before moves. Its way in
// stands to the west, on fell and heath under the mountain, clear of the others and never in the first town's
// neighbourhood (what is integrated is found by travel, not at the start); set out for on the map, its road comes
// up to Woadsel's gate, where its people are.
describe('The Blue Hour at Woadsel, placed', () => {
  it('stands its way in to the west, clear of the others, and away from the first town', async () => {
    expect(Countries.provinces.map(c => c.id)).toContain('woadsel');
    const w = await WorldAssembler.assemble('kite', NodeBundleSource.shared), all = w.report.region.provinces ?? [];
    const province = all.find(p => p.country === 'woadsel');
    expect(province?.name).toBe('the Woadsel vale');
    expect(all.filter(p => p.gate.cell === province!.gate.cell).map(p => p.country)).toEqual(['woadsel']);
    for (const seed of ['kite', 'a1', 'b2', 'debt']) {
      const region = WorldAssembler.region(seed, [0, 0]), town = region.settlements[0]!;
      const gate = Provinces.situate(region).find(p => p.country === 'woadsel')!.gate;
      expect(Terrain.distance(RegionGeography.atlas(region).land, town.cell!, gate.cell)).toBeGreaterThanOrEqual(4);
      expect(gate.road.cells[0]).not.toBe(town.cell);
    }
  }, 120000);
  it('is set out for on the map, and its road comes to the dyers\' gate', async () => {
    const j = await MapPlay.start('kite', 'debt');
    expect(await MapPlay.press(j, 'region__gate_woadsel')).toEqual({ to: 'region__gate_woadsel', arrived: true });
    expect(j.campaign.installed).toContain('pwoadsel');
    const road = PlayerView.choices(j.campaign).find(x => x.choice.id.endsWith(',pwoadsel__road)'));
    expect(road?.choice.id).toBeDefined();
    await Played.leg(j.session, road!.choice.id);
    expect(MapPlay.at(j)).toBe('pwoadsel__road');
    expect(j.campaign.module.entities.some(e => e.id === 'pwoadsel__hester')).toBe(true);
  }, 900000);
});
