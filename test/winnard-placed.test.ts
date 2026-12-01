import { describe, expect, it } from 'bun:test';
import { WorldAssembler } from '../src/world/world-assembler';
import { NodeBundleSource } from '../src/campaign/node-bundle-source';
import { PlayerView } from '../src/presentation/player-view';
import { Countries } from '../src/world/countries';
import { Provinces } from '../src/world/provinces';
import { Terrain } from '../src/world/land/terrain';
import { RegionGeography } from '../src/world/region-geography';
import { MapPlay } from './support/map-play';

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
    await j.session.leg(road!.choice.id);
    expect(MapPlay.at(j)).toBe('pwinnard__road');
    expect(j.campaign.module.entities.some(e => e.id === 'pwinnard__thorne')).toBe(true);
  }, 900000);
});
