import { describe, expect, it } from 'bun:test';
import { PendingPlacements } from '../src/campaign/pending-placements';
import { TwoRoads } from './support/two-roads';
import { Unplayed } from './support/unplayed';
import { Watches } from './support/watches';

// A town nobody is playing goes on as it does with somebody waiting in it (OR-11898): the settling of the world's rules
// (CampaignTick.rules) given a world, its bound rules, a clock and its draws, and no campaign. Bars put down and taken
// up by the watch's dice, the inn's price and stock following them, the keeper made and held back.
const also = `
  Rule bars when hour(clock) == 20 and dice(clock) <= 50 and not tolls(west_keeper, west) { Assert tolls(west_keeper, west). }
  Rule lifts when hour(clock) == 3 and dice(clock) <= 60 and tolls(?who, ?road) { Retract tolls(?who, ?road). }
  Rule carter when dice(clock) >= 97 and quantity(oak_innkeeper, rations) < 9 { Increase quantity(oak_innkeeper, rations) by 1. }
  Rule supper when dice(clock) <= 3 and quantity(oak_innkeeper, rations) >= 1 { Decrease quantity(oak_innkeeper, rations) by 1. }`;
describe('a town nobody is playing', () => {
  it('fires the rules the campaign does, in its order, and stands as it does after every watch', async () => {
    const whole = TwoRoads.prepared({ also }), placed = TwoRoads.prepared({ also, placed: true });
    const seen = new Set<string>();
    for (const [town, seed, held] of [[whole, 'oak', false], [whole, 'ash', false], [whole, 'elm', false],
      [placed, 'oak', true]] as const) {
      const life = await town.open({ seed, held }), alone = new Unplayed(life.campaign.world, life.campaign.readout);
      const played = await Watches.kept(() => life.play('=day 3 08:00'));
      const settled = await Watches.kept(() => played.forEach(() => alone.watch()));
      expect(played.length).toBeGreaterThan(200);
      const apart = played.findIndex((w, i) => !Bun.deepEquals(w, settled[i]));
      expect([seed, held, apart, settled[apart]]).toEqual([seed, held, -1, played[apart]]);
      expect(PendingPlacements.held(life.campaign)).toHaveLength(held ? 1 : 0);
      for (const f of played.flatMap(w => w.fired)) { seen.add(f.split(/[@:]/)[0]!); }
    }
    expect([...seen].filter(r => r.startsWith('town__')).sort()).toEqual(['bars', 'carter', 'lifts', 'oak_cheap',
      'oak_dear', 'oak_restock', 'oak_toll_over', 'oak_toll_told', 'supper'].map(r => `town__${r}`));
  }, 30000);
});
