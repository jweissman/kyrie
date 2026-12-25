import { describe, expect, it } from 'bun:test';
import { Earned } from 'kyr-lang';
import { WorldAssembler } from '../../../src/world/world-assembler';
import { NodeBundleSource } from '../../../src/campaign/node-bundle-source';
import { PlaySession } from '../../../src/session/play-session';
import { HexBoundary } from '../../../src/hex-boundary';
import { HonestPlayer } from '../../support/honest-player';
import { Glanced } from '../../support/glanced';
import type { Campaign } from '../../../src/campaign/campaign';

// Feature pins: see test/features/choice/consequence.pin.test.ts. World › Openings in the hex (the owner, 2 December:
// "openings stay in the hex, just to try to maintain order in navigation"; 24 December: no world map before the fourth
// level, DR-409; OR-7282, OR-11254). Outside the reference country a life's reason is across the hex (the drover's ruts
// on the road, the courier's next town), so such a life holds the map from the start, as the way it came, and is told
// so where it begins (Surveyors.held). Played as the page leads it (HonestPlayer, whose every act is a row some client
// draws: Walked), its aim leads it across the hex. A life begun in the reference country holds none.
const life = async (origin: string) => {
  const w = await WorldAssembler.assemble('kahitude', NodeBundleSource.shared, { origin,
    party: [{ name: 'Wenna', raceId: 'human', classId: 'warrior' }] });
  return new HonestPlayer(Glanced.following(await PlaySession.start(w.path, 'kahitude', w.source)));
};
class Opening {
  static hex(c: Campaign): string | undefined { return HexBoundary.hex(c.module, c.world.one('at', 'party') ?? ''); }
  // The map held where it begins, and the hex left by the page's leads.
  static async walk(origin: string): Promise<void> {
    const p = await life(origin), c = p.s.campaign, first = this.hex(c);
    expect(Earned.of(c.world, c.playerActor)).toContain('the_map');
    expect(first).toBeDefined();
    expect(await p.until(() => this.hex(c) !== first, 40)).toBe(true);
  }
}
describe('World › Openings in the hex', () => {
  it('gives a son come home the map he came by, and leads him across the hex by drawn rows alone', async () => {
    await Opening.walk('kin');
  }, 300000);
  it('gives a courier the map the letter came by, and leads them across the hex by drawn rows alone', async () => {
    await Opening.walk('courier');
  }, 300000);
});
