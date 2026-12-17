import { afterAll, afterEach, beforeAll, describe, expect, it } from 'bun:test';
import { EngineClient } from '../web/reader/engine-client';
import { EngineWatchdog, type Stall } from '../web/reader/engine-watchdog';
import { FlightRecorder } from '../web/reader/flight-recorder';
import type { Request } from '../src/creation/protocol';

// The page's engine client and its worker, each its own code (EngineClient; engine-worker.ts, with the faults of
// test/support/watchdog-worker), watched by the watchdog (OR-9661; the owner's iPad hang, OR-9660). Before it, a worker
// killed without an error, one wedged, and an answer lost had each left the request waited on for ever: the stage held,
// every press refused. Now each is told as a stall, recorded, and told as over once the worker answers again.
class Rig {
  static readonly script = new URL('./support/watchdog-worker.ts', import.meta.url).href;
  static live: EngineClient[] = [];
  private static shared?: Promise<Worker>;
  // A client on a worker begun and answering (its first request answered: the engine booted), the worker shared
  // between specs (booted once), each spec's client its own.
  static async begun(): Promise<{ worker: Worker; client: EngineClient; stalls: (Stall | undefined)[] }> {
    const worker = await (Rig.shared ??= Rig.booted());
    const client = new EngineClient(() => undefined, worker), stalls: (Stall | undefined)[] = [];
    client.watchdog.onStall = s => { stalls.push(s); };
    Rig.live.push(client);
    await Bun.sleep(250); // a beat heard (each fifth of a second: test/support/watchdog-beat)
    return { worker, client, stalls };
  }
  private static async booted(): Promise<Worker> {
    const worker = new Worker(Rig.script);
    const client = new EngineClient(() => undefined, worker);
    await client.request({ kind: 'about' }); client.watchdog.stop();
    return worker;
  }
  static async letGo() { for (const c of Rig.live.splice(0)) { c.watchdog.stop(); } (await Rig.shared)?.terminate(); }
  // The first stall told, or none within the time given.
  static async stalled(stalls: (Stall | undefined)[], within = 5000): Promise<Stall | undefined> {
    const until = performance.now() + within;
    while (performance.now() < until) {
      const s = stalls.find(x => x); if (s) { return s; }
      await Bun.sleep(25);
    }
    return undefined;
  }
  static ask(client: EngineClient, kind: string, more: object = {}): Promise<unknown> {
    return client.request({ kind, ...more } as unknown as Request);
  }
}
describe('the engine watched', () => {
  beforeAll(() => {
    EngineWatchdog.bounds = { booting: 4000, silent: 600, missed: 400, act: 1000, start: 4000, check: 50 };
    FlightRecorder.storage = undefined; FlightRecorder.begin('spec');
  });
  afterEach(() => { for (const c of Rig.live.splice(0)) { c.watchdog.stop(); } });
  afterAll(async () => { await Rig.letGo(); });
  it('tells a worker whose thread is held as silent, and the stall over once it answers', async () => {
    const { client, stalls } = await Rig.begun();
    const answered = Rig.ask(client, 'test:busy', { ms: 1200 });
    expect((await Rig.stalled(stalls))?.why).toBe('silent');
    expect(await answered).toBe('free');
    await Bun.sleep(150);
    expect(stalls.at(-1)).toBeUndefined();
    expect(FlightRecorder.events.some(e => e.e === 'beat-missed')).toBe(true);
  }, 9000);
  it('tells a request the worker never answers, its beat going on, as unanswered', async () => {
    const { client, stalls } = await Rig.begun();
    void Rig.ask(client, 'test:wedge');
    expect(await Rig.stalled(stalls)).toMatchObject({ why: 'unanswered', kind: 'test:wedge' });
  }, 9000);
  it('tells an answer lost on its way back as unanswered, the worker having crossed every boundary', async () => {
    const { client, stalls } = await Rig.begun();
    void Rig.ask(client, 'test:drop');
    const stall = await Rig.stalled(stalls);
    expect(stall).toMatchObject({ why: 'unanswered', kind: 'test:drop' });
    const from = FlightRecorder.events.findLastIndex(e => e.e === 'sent' && e.id === stall?.id);
    const passage = FlightRecorder.events.slice(from).filter(e => e.id === stall?.id).map(e => e.e);
    expect(passage).toEqual(expect.arrayContaining(['sent', 'received', 'handle', 'handled', 'replied', 'stalled']));
    expect(passage).not.toContain('answered');
  }, 9000);
  it('tells a worker killed in the middle of a request, with no error, as silent (the last: the worker shared is the one killed)', async () => {
    const { worker, client, stalls } = await Rig.begun();
    void Rig.ask(client, 'about'); worker.terminate();
    const stall = await Rig.stalled(stalls);
    expect(stall?.why).toBe('silent');
    expect(FlightRecorder.events.some(e => e.e === 'stalled' && e.id === stall?.id)).toBe(true);
  }, 9000);
});
