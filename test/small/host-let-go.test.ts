import { describe, expect, it, spyOn } from 'bun:test';
import { Battle } from '../../src/battle';
import { Content } from '../../src/content';
import { DangerSense } from '../../src/presentation/danger-sense';
import { PlaySession } from '../../src/session/play-session';
import { ModuleBundle } from '../../src/campaign/module-bundle';
import { NodeBundleSource } from '../../src/campaign/node-bundle-source';
import { Turns } from '../../src/world/turns';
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
// Countries drawn ahead (Frontier.prepare) that go on until their game is left; under: how many are being drawn;
// whole: how many were drawn to their end.
const drawing = () => ({ begun: 0, under: 0, whole: 0,
  async prepare(_campaign: unknown, _toward: unknown, left?: () => boolean) {
    this.begun++; this.under++;
    let i = 0;
    for (; i < 1000 && !left?.(); i++) { await Bun.sleep(1); }
    this.under--; this.whole += i < 1000 ? 0 : 1;
  } });
const begun = async (d: { begun: number }, n: number) => {
  for (let i = 0; i < 200 && d.begun < n; i++) { await Bun.sleep(5); }
  expect(d.begun).toBeGreaterThanOrEqual(n);
};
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
  // The countries beyond a village drawn ahead had been drawn to their end as a spec ended, some twenty seconds after a
  // walk of a first hour, and the hook gave up at five (test/features/character/first-hour).
  it('draws no more of the countries ahead once let go', async () => {
    const { host } = await played(), ahead = drawing();
    Object.assign(host, { frontier: ahead });
    await host.handle({ kind: 'perform', command: 'wait' });
    await begun(ahead, 1);
    await HostsLetGo.after();
    expect([ahead.begun, ahead.under, ahead.whole]).toEqual([1, 0, 0]);
  });
  it('draws no more of them for a game left for another, and begins the other\'s at once', async () => {
    const { host, session } = await played(), ahead = drawing(), other = drawing();
    Object.assign(host, { frontier: ahead });
    await host.handle({ kind: 'perform', command: 'wait' });
    await begun(ahead, 1);
    host.adopt(session);
    Object.assign(host, { frontier: other });
    await begun(other, 1);
    expect([ahead.under, ahead.whole]).toEqual([0, 0]);
  });
  it('gives up a country half drawn at its next turn, and the files not yet read ahead of it', async () => {
    let left = false;
    const drawn: number[] = [], turns = new Turns(0, () => left);
    const work = function* () { for (let i = 0; i < 9; i++) { drawn.push(i); if (i === 2) { left = true; } yield; } };
    expect(turns.through(work())).rejects.toThrow('has been left');
    await Bun.sleep(10);
    expect(drawn).toEqual([0, 1, 2]);
    const { session: { campaign } } = await played(), read = spyOn(NodeBundleSource.shared, 'read');
    try {
      await ModuleBundle.prepare(campaign.vocabulary, 'test/fixtures/ford-road/module.json', NodeBundleSource.shared,
        () => left);
      expect(read).not.toHaveBeenCalled();
    } finally { read.mockRestore(); }
  });
  // A trial of the books' left at a fight's threshold had its odds reckoned on into the spec after it, which counted
  // them as its own (test/small/danger-later, red after book-trial in one process, 31 December).
  it('reckons a fight that waits on the player no further once let go', async () => {
    const { host } = await played(), content = new Content('let-go');
    const battle = new Battle({ id: 'road', combatants: [content.character('warrior', 'a', 'fighters', 'human'),
      content.creature('zombie', 'z', 'goblins', 1)], abilities: Content.abilities }, 'let-go', 60);
    const of = spyOn(DangerSense, 'of').mockReturnValue(undefined as unknown as ReturnType<typeof DangerSense.of>);
    try {
      void host.controller(battle);
      await Bun.sleep(10);
      const waiting = of.mock.calls.length;
      expect(waiting).toBeGreaterThan(0);
      await HostsLetGo.after();
      await Bun.sleep(5);
      const then = of.mock.calls.length;
      await Bun.sleep(20);
      expect(of.mock.calls.length).toBe(then);
    } finally { of.mockRestore(); }
  });
});
