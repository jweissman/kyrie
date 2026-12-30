import { afterAll, beforeAll, describe, expect, it, spyOn } from 'bun:test';
import type { Frame, Message, Request } from '../src/creation/protocol';
import { EngineHost } from '../web/engine/engine-host';
import { Undertakings } from '../src/presentation/undertakings';
import { EngineTakeUp } from '../web/engine/engine-take-up';
import { Digest } from '../src/session/digest';
import { Creation } from '../web/engine/creation';
import { EngineCreation } from '../web/engine/engine-creation';
import { EngineStarts } from '../web/engine/engine-starts';
import { FirstKept } from '../web/engine/first-kept';
import { FirstWalk } from './support/first-walk';
import { PlaySession, type SessionCheckpoint } from '../src/session/play-session';
import { DrawnWorld } from '../src/composition/drawn-world';
import { NodeBundleSource } from '../src/campaign/node-bundle-source';

// The game kept at a receipt (MT-24, command-receipt.md's second step): the page's host keeps a game once for each
// command committed (its receipt written), and once as it begins, never again for a message that commits nothing (a
// story asked for, a frame drawn again); it had been kept twice for every act. And a command goes through its phases
// in order, its receipt written at the last (OpenCommand).
class Kept {
  static readonly saved: Message[] = [];
  static readonly host = new EngineHost(m => { if (m.kind === 'saved') { Kept.saved.push(m); } });
  // The keep is made a turn after the frame, and packed: waited for, up to five seconds, until there are as many as
  // expected, and a moment more, so that one too many is seen too.
  static async settle(expected: number) {
    for (let i = 0; i < 50 && Kept.saved.length < expected; i++) {
      await new Promise(resolve => setTimeout(resolve, 100));
    }
    await new Promise(resolve => setTimeout(resolve, 400));
  }
}
describe('a game kept by the page\'s host', () => {
  // This proves keeping, which a spec worker otherwise skips (EngineHost.keeps; OR-7963).
  beforeAll(() => { EngineHost.keeps = true; });
  afterAll(() => { EngineHost.keeps = false; });
  // What the world holds back taken up between frames is a step committed and kept of its own (EngineTakeUp): put off
  // here, so that the commands' keeps are counted alone, whenever the background would take one.
  const grace = EngineTakeUp.grace;
  beforeAll(() => { EngineTakeUp.grace = 1e9; });
  afterAll(() => { EngineTakeUp.grace = grace; });
  it('is kept once as it begins and once for each command committed, and not for what commits nothing', async () => {
    const host = Kept.host;
    // wren, whose first life begins in its first town (OR-10361: a1's begins at the fever's, s4, holding nothing near).
    await host.handle({ kind: 'world', seed: 'wren' });
    await host.handle({ kind: 'creation' });
    await host.handle({ kind: 'set-out', rolled: true, apart: true });
    // What the world held through the first frame (wren's factors, brood-hollow and drover) is taken up as the frame
    // goes, before the game is kept: the receipts read a moment after it have it, so that the page's first press,
    // waiting for it as they do, is its act alone (OR-8825: taken up only once the new world was keyed, the press had
    // paid for it).
    await new Promise(resolve => setTimeout(resolve, 0));
    const first = await host.handle({ kind: 'receipts' }) as { id: string }[];
    expect(first.length).toBeGreaterThan(0);
    expect(first.every(r => PlaySession.taking(r.id))).toBe(true);
    await Kept.settle(1);
    expect(Kept.saved.length).toBe(1);
    for (let i = 0; i < 3; i++) { await host.handle({ kind: 'perform', command: 'wait' }); await Kept.settle(i + 2); }
    expect(Kept.saved.length).toBe(4);
    // The commands' receipts: what the world held through the first frame is taken up by a step of the session's own
    // (PlaySession.soon), not a command's.
    expect(host.played!.receipts.filter(r => !PlaySession.taking(r.id)).length).toBe(3);
    // An aim followed, kept once (two keeps had been asked for it, and both had kept it).
    const aim = Undertakings.held(host.played!.campaign)[0]!;
    await host.handle({ kind: 'perform', command: `follow:${aim.id}` }); await Kept.settle(5);
    expect(Kept.saved.length).toBe(5);
    await host.handle({ kind: 'story' }); await host.handle({ kind: 'receipts' }); await Kept.settle(6);
    expect(Kept.saved.length).toBe(5);
    await host.handle({ kind: 'perform', command: 'wait' }); await Kept.settle(6);
    expect(host.played!.last!.phases).toEqual(['resolved', 'executed', 'expanded', 'told', 'settled', 'committed']);
  }, 120000);
});

// The first press of a new life goes before the work that can wait (OR-7110): once what the world held through its
// first frame is taken up, a press is heard before what the next frame would read is worked out and before the game is
// first written out. Whenever it is made, the game is the same, its steps too but for which of the two came first: a
// press that turns to a page of the opening goes before what the world held is taken up, where that is not done yet
// (TakingUp.first). The game is kept after it; and whatever was last kept when the page is closed opens as a state the
// game had committed.
type Saved = Extract<Message, { kind: 'saved' }>;
interface Played { frame: string; steps: string; digest: string; saved: Saved[]; before: number; waited: number }
const until = async (done: () => boolean) => {
  for (let i = 0; i < 400 && !done(); i++) { await Bun.sleep(25); }
  expect(done()).toBe(true);
};
describe('the first press of a new life', () => {
  const keeps = EngineHost.keeps, grace = EngineTakeUp.grace;
  let start = '';
  beforeAll(async () => {
    EngineHost.keeps = true; EngineTakeUp.grace = 1e9;
    const creation = new Creation(), made = new EngineCreation(), starts = new EngineStarts(creation, () => undefined);
    made.begun(await creation.generate('pufopude'), { campaign: Creation.generated, seed: 'pufopude' });
    const session = await starts.made(made.rolled());
    expect(session.holding()).toBe(true);
    start = JSON.stringify(session.checkpoint(true));
  }, 120000);
  afterAll(() => { EngineHost.keeps = keeps; EngineTakeUp.grace = grace; });
  const begun = () => {
    const saved: Saved[] = [], host = new EngineHost(m => { if (m.kind === 'saved') { saved.push(m); } });
    const first = host.adopt(DrawnWorld.again(PlaySession.resume(JSON.parse(start) as SessionCheckpoint,
      { owned: true, trusted: true, settled: true }), NodeBundleSource.shared));
    return { host, saved, first, press: FirstWalk.press(first) };
  };
  // The life begun, and its first press made when it is said to be; then its game, once kept.
  const played = async (when: (saved: Saved[]) => Promise<unknown>, twice = false): Promise<Played> => {
    const { host, saved, press } = begun();
    await when(saved);
    const before = saved.length, from = performance.now();
    const [frame] = await Promise.all([host.handle(press), ...twice ? [host.handle(press)] : []]) as Frame[];
    const waited = performance.now() - from, session = host.played!;
    await until(() => saved.length > before);
    const said = FirstKept.said({ ...frame!, transcript: { ...frame!.transcript, steps: [] } });
    const out = { frame: said, steps: session.transcript.steps.map(x => x.command).sort().join(' '),
      digest: Digest.of(session.campaign), saved, before, waited };
    await host.letGo();
    return out;
  };
  const opened = async (saved: Saved[]): Promise<string> => {
    const host = new EngineHost(() => undefined), last = saved.at(-1)!;
    const world = saved.findLast(s => s.world)!.world!.text;
    await host.handle({ kind: 'resume', saved: last.save, world } satisfies Request);
    const digest = Digest.of(host.played!.campaign);
    await host.letGo();
    return digest;
  };
  it('gives the same game whenever it is made, and one kept that opens as it stands', async () => {
    const at = [() => Promise.resolve(), () => Bun.sleep(1), () => Bun.sleep(30), () => Bun.sleep(300),
      (saved: Saved[]) => until(() => saved.length > 0)];
    const runs: Played[] = [];
    for (const when of at) { runs.push(await played(when)); }
    const [one] = runs;
    for (const r of runs) {
      expect([r.frame, r.steps, r.digest]).toEqual([one!.frame, one!.steps, one!.digest]);
      expect(await opened(r.saved)).toBe(r.digest);
    }
    expect(runs.map(r => r.before)).toEqual([0, 0, expect.any(Number), expect.any(Number), 1]);
  }, 120000);
  it.each([0, 10])('goes before the game is first written out, made %i ms after the frame', async ms => {
    const written = spyOn(PlaySession.prototype, 'checkpoint'), read = spyOn(EngineTakeUp, 'reading');
    try {
      const { host, saved, press } = begun();
      // Asked in the turn after the take-up's, as a message come during it is.
      await new Promise(resolve => { setTimeout(resolve, ms); });
      await host.handle(press);
      // This host's alone: a spec's before it may still be keeping its own.
      const wrote = written.mock.contexts.filter(s => s === host.played).length;
      const looked = read.mock.calls.filter(([s]) => s === host.played).length;
      expect([wrote, looked, saved.length]).toEqual([0, 0, 0]);
      await until(() => saved.length > 0);
      expect(await opened(saved)).toBe(Digest.of(host.played!.campaign));
      await host.letGo();
    } finally { written.mockRestore(); read.mockRestore(); }
  }, 60000);
  it('leaves the page closed at any moment a game that had been committed', async () => {
    const { host, saved, press } = begun();
    await until(() => saved.length > 0);
    await host.handle(press); await until(() => saved.length > 1);
    const committed = (host.played!.transcript.steps as { digest?: string }[]).map(s => s.digest);
    for (let n = 1; n <= saved.length; n++) { expect(committed).toContain(await opened(saved.slice(0, n))); }
    await host.letGo();
  }, 60000);
  it('waits on no timer in a tab put away, whose timers the browser slows', async () => {
    const real = globalThis.setTimeout, slow = spyOn(globalThis, 'setTimeout').mockImplementation(((go: () => void,
      ms = 0) => real(go, ms + 1500)) as typeof setTimeout);
    try {
      const { host, saved, press } = begun();
      // The start's own timer come round, what was held taken up, and the turn after it a slow one.
      await new Promise(resolve => { real(resolve, 2200); });
      const from = performance.now();
      await host.handle(press);
      expect(performance.now() - from).toBeLessThan(1200);
      // Come back to, the game is kept.
      slow.mockRestore();
      await until(() => saved.length > 0);
      expect(await opened(saved)).toBe(Digest.of(host.played!.campaign));
      await host.letGo();
    } finally { slow.mockRestore(); }
  }, 90000);
  it('is done once, a second press made during it answered by what it came to', async () => {
    const one = await played(() => Bun.sleep(1)), two = await played(() => Bun.sleep(1), true);
    expect([two.steps, two.digest, two.frame]).toEqual([one.steps, one.digest, one.frame]);
  }, 60000);
});
