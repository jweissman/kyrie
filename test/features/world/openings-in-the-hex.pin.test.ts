import { describe, expect, it } from 'bun:test';
import { Earned } from 'kyr-lang';
import { WorldAssembler } from '../../../src/world/world-assembler';
import { NodeBundleSource } from '../../../src/campaign/node-bundle-source';
import { PlaySession } from '../../../src/session/play-session';
import { HexBoundary } from '../../../src/hex-boundary';
import { HonestPlayer } from '../../support/honest-player';
import { Glanced } from '../../support/glanced';

// Feature pins: see test/features/choice/consequence.pin.test.ts. World › Openings in the hex (the owner, 2 December:
// "openings stay in the hex, just to try to maintain order in navigation. But you could earn a map quickly hopefully";
// OR-7282). Outside the reference country a life's reason had been across the hex (the drover's ruts on the road, the
// courier's next town), reached by a map its town's surveyor sold it. Played as the page leads it (HonestPlayer, whose
// every act is a row some client draws: Walked).
const life = async (origin: string) => {
  const w = await WorldAssembler.assemble('kahitude', NodeBundleSource.shared, { origin,
    party: [{ name: 'Wenna', raceId: 'human', classId: 'warrior' }] });
  return new HonestPlayer(Glanced.following(await PlaySession.start(w.path, 'kahitude', w.source)));
};
// Under the world map off (the owner's play of 6 December, R1; OR-7895, OR-7896): no surveyor sells the map, no map
// of the land earns it, and an aim whose places lie across the hex is not held, so the life stays in the hex it
// began in, played as the page leads it, and nothing it holds points out of it. Bringing such a reason's content into
// the hex is OR-7900's.
class Opening {
  static async walk(origin: string): Promise<void> {
    const p = await life(origin), c = p.s.campaign;
    const hex = () => HexBoundary.hex(c.module, c.world.one('at', 'party') ?? '');
    const mapped = () => Earned.of(c.world, c.playerActor).includes('the_map');
    await p.step();
    const first = hex(), stood = new Set<string>();
    for (let i = 0; i < 20; i++) {
      stood.add(hex() ?? first ?? '');
      if (!await p.step()) { break; }
    }
    expect(mapped()).toBe(false);
    expect([...stood]).toEqual([first ?? '']);
  }
}
describe('World › Openings in the hex', () => {
  it('keeps a son come home within the hex he began in, the map earned nowhere', async () => {
    await Opening.walk('kin');
  }, 300000);
  it('keeps a courier within the hex the letter began in, the map earned nowhere', async () => {
    await Opening.walk('courier');
  }, 300000);
});
