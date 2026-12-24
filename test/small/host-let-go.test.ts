import { describe, expect, it, spyOn } from 'bun:test';
import { PlaySession } from '../../src/session/play-session';
import { NodeBundleSource } from '../../src/campaign/node-bundle-source';
import { EngineHost } from '../../web/engine/engine-host';
import { EngineTakeUp } from '../../web/engine/engine-take-up';
import { HostsLetGo } from '../support/hosts-let-go';

// An engine host is let go as a spec ends (OR-8790; test/support/hosts-let-go). After a frame it arms what is done
// while a player reads: the game kept, then the world held back within reach taken up 400 ms on (EngineTakeUp.at), and
// the danger ahead reckoned. A spec ended within those 400 ms had left it armed in test:small's shared process, where
// it came due in whatever spec ran next and was counted there (install-batched counted another campaign's projections
// and settlings, OR-8771). Let go, it takes nothing up; asked again, it arms as before.
async function played() {
  const session = await PlaySession.start('test/fixtures/ford-road/campaign.json', 'host-let-go',
    NodeBundleSource.shared, [{ name: 'Wenna', raceId: 'human', classId: 'warrior' },
      { name: 'Bran', raceId: 'human', classId: 'warrior' }]);
  const host = new EngineHost(() => undefined);
  Object.assign(host, { session });
  await host.handle({ kind: 'unbind' });
  return { session, host, taken: spyOn(session, 'takeUp') };
}
// A frame's work done, and the grace a take-up waits for past (the keeping comes a turn of the loop after the frame).
const past = () => Bun.sleep(EngineTakeUp.grace + 150);
describe('an engine host let go as a spec ends', () => {
  it('takes nothing up once let go, and takes up again once asked again', async () => {
    const { host, taken } = await played();
    await host.handle({ kind: 'perform', command: 'wait' });
    await Bun.sleep(10);
    await HostsLetGo.after();
    await past();
    expect(taken).not.toHaveBeenCalled();
    await host.handle({ kind: 'perform', command: 'wait' });
    // Waited for, not timed: on a loaded shard the take-up came later than the grace and a moment (51523520283).
    for (let i = 0; i < 50 && !taken.mock.calls.length; i++) { await past(); }
    expect(taken).toHaveBeenCalledTimes(1);
  });
});
