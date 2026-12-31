import { expect } from 'bun:test';
import { QuantityExpeditions } from '../../scripts/quantity/expeditions';
import { GoldFollower } from './gold-follower';

// Every life creation offers on a coast seed, led by its gold alone into the deep under the headland, and a first
// expedition there and home (test/features/world/gold-to-the-deep one coast each night, test/more-countries another
// each week).
export class CoastLed {
  static async down(seed: string): Promise<void> {
    const offered = await GoldFollower.offered(seed);
    expect(offered.length).toBeGreaterThanOrEqual(4);
    const walked = [];
    for (const origin of offered) { walked.push(await GoldFollower.walk(seed, origin)); }
    // In the deep within a dozen acts: in the vault under the church that opens on it, or on its stair.
    expect(walked.filter(w => !w.reached || w.acts > 12).map(w => `${w.origin} ${w.acts}: ${w.stopped ?? ''}`)).toEqual([]);
    const [trip] = await QuantityExpeditions.run(1, { grammar: true }, seed);
    const s = QuantityExpeditions.session!;
    expect([trip!.fell, trip!.rooms > 0, s.campaign.world.related('at').find(r => r.args[0] === 'party')?.args[1]])
      .toEqual([false, true, 'region__s1_taproom']);
  }
}
