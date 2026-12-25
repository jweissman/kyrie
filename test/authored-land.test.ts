import { describe, expect, it } from 'bun:test';
import { Pellam } from './support/pellam';
import { ScreenModel } from '../src/ui/screen-model';
import { AuthoredLand } from '../src/world/authored-land';

// An authored region drawn as land (the owner's review of Mission 18: Pellam's map was five icons joined by dashed
// lines, and no river under a fair held on one). Its author said what ways join its places and which are river; the
// Lisk runs under the bridge, the Fair and the Reach, a band of water from one edge of the land to another, with the
// city on one bank and Bankside on the other; and the map at the Glove Post knows the Fair's stretch of the ice and the
// roads walked.
describe('an authored region, as land', () => {
  // Every cell come to from one over dry land.
  const dry = (from: number, { cover, width }: { cover: string; width: number }): Set<number> => {
    const seen = new Set([from]);
    for (const c of seen) {
      const x = c % width, beside = [...x ? [c - 1] : [], ...x < width - 1 ? [c + 1] : [], c - width, c + width];
      for (const n of beside) { if (cover[n] && cover[n] !== 'o') { seen.add(n); } }
    }
    return seen;
  };
  it('draws Pellam with the Lisk under the Fair, between the city and Bankside, and the roads walked', async () => {
    const g = await Pellam.start();
    const chart = AuthoredLand.of(g.j.campaign.world.module, 'pellam__lisk');
    expect(chart).toBeDefined();
    const water = (id: string) => chart!.cover[chart!.places[id]!];
    expect([water('pellam__the_ice'), water('pellam__reach'), water('pellam__pellam_city')]).toEqual(['o', 'o', '.']);
    const bank = dry(chart!.places.pellam__pellam_city!, chart!);
    expect(['north_country', 'flashes_land', 'bankside'].map(id => bank.has(chart!.places[`pellam__${id}`]!)))
      .toEqual([true, true, false]);
    await g.play('go:swan_lane', 'Shake on a penny a stair', 'go:freezeland');
    const land = ScreenModel.build(g.j.campaign).region!.land!;
    expect(land.blocks?.pellam__the_ice?.length).toBeGreaterThan(0);
    expect(land.known).toEqual(expect.arrayContaining(land.blocks!.pellam__the_ice!));
    expect(Object.keys(land.roads)).toEqual(expect.arrayContaining(['pellam__north_way']));
  }, 120000);
});
