import { describe, expect, it } from 'bun:test';
import { WorldAssembler } from '../src/world/world-assembler';
import { NodeBundleSource } from '../src/campaign/node-bundle-source';
import { PlayerView } from '../src/presentation/player-view';
import { Countries } from '../src/world/countries';
import { Provinces } from '../src/world/provinces';
import { Terrain } from '../src/world/land/terrain';
import { RegionGeography } from '../src/world/region-geography';
import { MapPlay } from './support/map-play';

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
    await j.session.leg(road!.choice.id);
    expect(MapPlay.at(j)).toBe('pdryfleet__road');
    expect(j.campaign.module.entities.some(e => e.id === 'pdryfleet__hesper')).toBe(true);
  }, 900000);
});
