import { afterAll, beforeAll, describe, expect, it } from 'bun:test';
import { EngineHost } from '../web/engine/engine-host';
import type { Frame, Message } from '../src/creation/protocol';
import { Charted } from './support/charted';

// A journey is kept once it ends, not after every leg (AX-05, computation locality: each keeping writes the whole game
// out, and a journey of four legs had kept it five times while the page waited on the worker).
describe('a journey', () => {
  // This proves keeping, which a spec worker otherwise skips (EngineHost.keeps; OR-7963).
  beforeAll(() => { EngineHost.keeps = true; });
  afterAll(() => { EngineHost.keeps = false; });
  it('keeps the game once, however many legs it goes', async () => {
    let saves = 0;
    const host = new EngineHost((m: Message) => { if (m.kind === 'saved') { saves++; } });
    await host.handle({ kind: 'begin', campaign: 'world', seed: 'kite', origin: 'debt',
      party: [{ name: 'Wenna', raceId: 'human', classId: 'ranger' }] });
    // On the earned stage (OR-1245): the far place set out for is the map's (Charted.frame).
    const first = await host.handle({ kind: 'earn' }) as Frame;
    // The opening is kept first (its world packed whole), before the journey is counted: waited for until it has come
    // and nothing more comes for half a second (a fixed two seconds had let it land after the count began, on a loaded
    // runner, and the journey was counted twice: flaky on main, 13 December).
    for (let i = 0; i < 300 && saves === 0; i++) { await new Promise(r => setTimeout(r, 100)); }
    for (let seen = -1, i = 0; seen !== saves && i < 60; i++) {
      seen = saves; await new Promise(r => setTimeout(r, 500));
    }
    const { screen: map } = await Charted.frame(host, first);
    const far = [...map.destinations ?? [], ...map.roads ?? []].at(-1)!;
    const before = saves, went = await host.handle({ kind: 'travel', destination: far.id }) as Frame;
    // Kept when it is done, on a loaded runner more than a second after (the full run, 19 Nov): waited for,
    // then a while more for any second keeping.
    for (let i = 0; i < 100 && saves === before; i++) { await new Promise(r => setTimeout(r, 100)); }
    await new Promise(r => setTimeout(r, 1000));
    expect(went.travel!.legs.length).toBeGreaterThan(1);
    expect(saves - before).toBe(1);
  }, 120000);
});
