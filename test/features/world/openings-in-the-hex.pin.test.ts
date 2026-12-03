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
// OR-7282). Outside the reference country a life's reason is across the hex (the drover's ruts on the road, the
// courier's next town), where no way is drawn while no map is carried. Played as the page leads it (HonestPlayer, whose
// every act is a row some client draws: Walked), the life stays in the hex it began in until it carries a map, which
// its town's surveyor sells it (Surveyors' told); then the aim leads it across.
const life = async (origin: string) => {
  const w = await WorldAssembler.assemble('kahitude', NodeBundleSource.shared, { origin,
    party: [{ name: 'Wenna', raceId: 'human', classId: 'warrior' }] });
  return new HonestPlayer(Glanced.following(await PlaySession.start(w.path, 'kahitude', w.source)));
};
class Opening {
  // Played until the map is carried, every place stood in until then in the hex it began in; then on, across it.
  static async walk(origin: string): Promise<void> {
    const p = await life(origin), c = p.s.campaign;
    const hex = () => HexBoundary.hex(c.module, c.world.one('at', 'party') ?? '');
    const mapped = () => Earned.of(c.world, c.playerActor).includes('the_map');
    await p.step();
    const first = hex(), stood = new Set<string>();
    for (let i = 0; i < 20 && !mapped(); i++) {
      stood.add(hex() ?? first ?? '');
      expect(await p.step()).toBe(true);
    }
    expect(mapped()).toBe(true);
    expect([...stood]).toEqual([first ?? '']);
    expect(await p.until(() => hex() !== first, 20)).toBe(true);
  }
}
describe('World › Openings in the hex', () => {
  it('leads a son come home to a map within the hex he began in, by drawn rows alone, then across it', async () => {
    await Opening.walk('kin');
  }, 300000);
  it('leads a courier to a map within the hex the letter began in, by drawn rows alone, then across it', async () => {
    await Opening.walk('courier');
  }, 300000);
});
