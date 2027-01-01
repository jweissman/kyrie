import { afterAll, beforeAll, describe, expect, it } from 'bun:test';
import { Tiny } from '../support/tiny';
import { EngineHost } from '../../web/engine/engine-host';
import { Runner } from '../../src/cli/runner';
import { Costs } from '../../src/costs';
import type { PlaySession, Spent } from '../../src/session/play-session';
import { Played } from '../support/played';

// Every command's receipt says where its time went (the architecture review of 1 December): resolved, executed,
// expanded, narrated (and of the narrator's leaf, its glance apart: OR-8474), settled, checkpointed, projected and in
// the background, each charged once (a part within another is charged to itself alone), so that the parts add up to no
// more than the request took whole; what comes after the receipt (the frame, the game kept, what is reckoned ahead)
// charged to it by the host that does it.
const yard = `
  Place yard "the yard" is room outdoors.
  Place byre "the byre" is room indoors.
  Passage door "the byre door" is door between yard and byre.
  Company party "You" of 1 at yard.
  Goal false.`;
const party = [{ name: 'Wenna', raceId: 'human', classId: 'warrior' }];
const parts: Spent[] = ['resolve', 'execute', 'expand', 'narrate', 'glance', 'settle', 'checkpoint', 'project',
  'background'];
const sum = (t: Record<Spent, number>) => parts.reduce((n, p) => n + t[p], 0);

describe('a receipt\'s timings', () => {
  // This proves keeping, which a spec worker otherwise skips (EngineHost.keeps; OR-7963).
  beforeAll(() => { EngineHost.keeps = true; });
  afterAll(() => { EngineHost.keeps = false; });
  it('say where a page\'s request went, its frame and the game kept charged to it, and add up to no more', async () => {
    const s = (await Tiny.start(yard, { horizon: [], party })).session, host = new EngineHost(() => undefined);
    (host as unknown as { session: PlaySession }).session = s;
    const mark = Costs.mark(), began = performance.now();
    await host.handle({ kind: 'perform', command: 'wait' });
    const whole = performance.now() - began, t = s.receipts.at(-1)!.timings, costs = Costs.since(mark);
    expect(Object.keys(t).sort()).toEqual([...parts].sort());
    expect(parts.every(p => t[p] >= 0)).toBe(true);
    for (const p of ['resolve', 'execute', 'narrate', 'glance', 'settle', 'checkpoint', 'project'] as const) {
      expect(t[p]).toBeGreaterThan(0);
    }
    expect(sum(t)).toBeLessThanOrEqual(whole + 0.01);
    // The act, as the world's own stage counts it, is within what it was executed in.
    expect(t.execute + 0.01).toBeGreaterThanOrEqual(costs.act?.ms ?? 0);
    // The game kept once its frame has gone, charged to the same receipt: a few turns of the loop after it, any press
    // made meanwhile going first (EngineTakeUp.clear), so waited for and not timed.
    const kept = t.checkpoint;
    for (let i = 0; i < 400 && s.receipts.at(-1)!.timings.checkpoint <= kept; i++) {
      await new Promise(resolve => setTimeout(resolve, 5));
    }
    expect(s.receipts.at(-1)!.timings.checkpoint).toBeGreaterThan(kept);
  });
  it('say what the runner\'s frame and the fights reckoned ahead took, after the command', async () => {
    const s = (await Tiny.start(yard, { horizon: [], party })).session, r = new Runner(s);
    r.said();
    await r.ask(JSON.stringify({ act: 'wait' }));
    const t = s.receipts.at(-1)!.timings, projected = t.project, narrated = t.narrate, glanced = t.glance;
    expect([projected > 0, narrated > 0, glanced > 0]).toEqual([true, true, true]);
    r.idle();
    expect(t.background).toBeGreaterThan(0);
    expect(t.project).toBe(projected);
  });
  it('are a fresh account for a command undone by a host', async () => {
    const s = (await Tiny.start(yard, { horizon: [], party })).session, mark = s.mark();
    await Played.perform(s, 'wait');
    s.retract(mark, 'wait');
    expect(sum(s.receipts.at(-1)!.timings)).toBe(0);
  });
});
