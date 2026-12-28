import { describe, expect, it } from 'bun:test';
import { GoldFollower } from '../../support/gold-follower';
import { QuantityExpeditions } from '../../../scripts/quantity/expeditions';

// Feature pins: see test/features/choice/consequence.pin.test.ts. Beside test/features/world/gold-to-the-deep, the
// reference country's.
// The coast's first town (settlement archetypes, OR-7590), walked over a pool of coast seeds, never one world pinned:
// every life creation offers is led by the gold alone into the deep under the headland within a dozen acts, never led
// round nor left with nothing to follow (no softlock); and a first expedition by the quantity gate's careful player
// goes down and comes home to the house, standing. Its texts' properties are test/fresh-seeds's.
// Two of them since 28 December (DR-510; six till then, in seven and a half minutes): a coast's country is drawn one of
// two deeps, the sea-halls or the drowned cisterns, and one of three ways to it, by the gully, the strand or the cliff;
// coast12 is the halls by the strand and coast18 the cisterns down the cliff, the two with nothing drawn alike. The
// other four are halls and cisterns again by the same ways; all six were walked that day, every life of each in the
// deep within the dozen.
const coasts = ['coast12', 'coast18'];
describe('World › Gold to the deep, on the coast', () => {
  it.each(coasts.map(s => [s]))('leads every life on %s by gold into the deep, and a first expedition home', async seed => {
    const offered = await GoldFollower.offered(seed);
    expect(offered.length).toBeGreaterThanOrEqual(4);
    const walked = [];
    for (const origin of offered) { walked.push(await GoldFollower.walk(seed, origin)); }
    // In the deep within a dozen acts: on its stair, or inside it by its second door (the lost sister's way in). How
    // far the gold leads on inside is not this count's: since a snare's way is crossed at a risk (OR-8712, the lead's
    // ruling of 19 December), coast21's lost sister, in by act 6, is led past the stair's foot to the great wheel.
    const inside = (w: Awaited<ReturnType<typeof GoldFollower.walk>>) => w.reached ? w.acts <= 12
      : w.log.slice(0, 12).some(l => /^\d+\. .*: (Into|Down to) /.test(l));
    expect(walked.filter(w => !inside(w)).map(w => `${w.origin} ${w.acts}: ${w.stopped ?? ''}`)).toEqual([]);
    const [trip] = await QuantityExpeditions.run(1, { grammar: true }, seed);
    const s = QuantityExpeditions.session!;
    expect([trip!.fell, trip!.rooms > 0, s.campaign.world.related('at').find(r => r.args[0] === 'party')?.args[1]])
      .toEqual([false, true, 'region__s1_taproom']);
  }, 600_000);
});
