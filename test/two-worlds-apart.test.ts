import { describe, expect, it } from 'bun:test';
import { NodeBundleSource } from '../src/campaign/node-bundle-source';
import { OverlayBundleSource } from '../src/campaign/overlay-bundle-source';
import { AwaitedStagings } from '../src/campaign/awaited-stagings';
import { PendingPlacements } from '../src/campaign/pending-placements';
import { PlaySession } from '../src/session/play-session';
import { Played } from './support/played';

// Two games in one process, of one campaign read from two sources that differ in who rings a bell: each takes up what
// it held through its first frame from its own (OR-13894; a review of 30 December, which found the second game's
// bell-ringer in the first's town). The bell is held through the first frame alone.
const root = 'test/fixtures/lazy-placements', at = { bell: `${root}/bell/bell.kyr`, world: `${root}/world.campaign.json` };
const text = await Bun.file(at.bell).text(), world = JSON.parse(await Bun.file(at.world).text()) as {
  lazy: { id: string; frame?: true }[] };
world.lazy.find(u => u.id === 'bell')!.frame = true;
class Bells {
  static source(ringer: string) {
    return new OverlayBundleSource(NodeBundleSource.shared, { [at.world]: JSON.stringify(world),
      [at.bell]: text.replace('"the bell-ringer"', `"${ringer}"`) });
  }
  static start(ringer: string) {
    const source = this.source(ringer);
    return PlaySession.start(source.resolve(at.world), 'lazy', source, { lazy: 'frame' });
  }
  // Who rings it, two hours on: what a life does in its first hour may go before what is held (see
  // PendingPlacements.first).
  static async rung(session: PlaySession): Promise<string | undefined> {
    expect(PendingPlacements.soon(session.campaign)).toContain('bell');
    for (let hour = 0; hour < 2; hour++) { await Played.perform(session, 'wait_hour(party)'); }
    return session.campaign.world.module.entities.find(e => e.id === 'bell__ringer')?.name.split(',')[0];
  }
}
describe('two games in one process', () => {
  it('each take up their own world, whichever was begun last', async () => {
    const [alice, betty] = [await Bells.start('Alice'), await Bells.start('Betty')];
    expect([await Bells.rung(alice), await Bells.rung(betty)]).toEqual(['Alice', 'Betty']);
  });
  it('are copied and resumed as their own, and none is played on without what it holds', async () => {
    const alice = await Bells.start('Alice'), kept = JSON.stringify(alice.checkpoint());
    const again = () => PlaySession.resume(JSON.parse(kept) as Parameters<typeof PlaySession.resume>[0]);
    await Bells.start('Betty');
    expect(await Bells.rung(alice.copy())).toBe('Alice');
    expect(await Bells.rung(again().extend(new AwaitedStagings(Bells.source('Alice'))))).toBe('Alice');
    await expect(Played.perform(again(), 'wait_hour(party)')).rejects.toThrow('given nothing to take them up from');
  });
});
