import { describe, expect, it } from 'bun:test';
import { PlayTool } from '../../../src/cli/play-tool';
import { QuantityDungeon } from '../../../scripts/quantity/dungeon';

// Feature pins: see test/features/choice/consequence.pin.test.ts. World › The first level pays (OR-7354; the owner's
// play of 3 December: "nothing was giving me gold anywhere"). On the page's seeds a barrow's first level held some
// seventy to a hundred coin, coin and what a dealer pays together: a company owing fifty could pay it only by selling
// its own gear. Its grave goods and the coin left in its rooms (DeepPacing.purse) now come to the debt and more than
// half again on every seed the page draws a life from, and still well under what the second level holds, so the
// town's dearer wares wait on the levels below. The world gate's economy group reads what careful lives make of it.
describe('World › The first level pays', () => {
  it('holds the debt and half again on each of the page\'s seeds, and less than half the second level', async () => {
    const takes: Record<string, [number, number]> = {};
    for (const seed of ['pufopude', 'talirawe', 'nuvabefu', 'tazegoze']) {
      const { journey } = await PlayTool.start(PlayTool.parse(['--world', seed, '--as', 'human/warrior/Wenna',
        '--origin', 'debt']));
      const [first, second] = QuantityDungeon.takes(journey.session.campaign, 'region__s1_ud_site');
      takes[seed] = [first!.take, second!.take];
    }
    for (const [first, second] of Object.values(takes)) {
      expect(first).toBeGreaterThan(75);
      expect(first).toBeLessThan(second / 2);
    }
  }, 120_000);
});
