import { describe, expect, it } from 'bun:test';
import { Tiny } from '../support/tiny';
import { EngineHost } from '../../web/engine/engine-host';
import type { PlaySession } from '../../src/session/play-session';
import type { Frame } from '../../src/creation/protocol';

// An act's engine time leaves out the player's own time choosing in a fight (OR-8731: the crystal ball's attack on
// Captain Morrow said 6,365 ms of engine where the engine's own was 64; the rest was the player choosing). The engine's
// time is read against the act's whole time less the thinking: counted in, the thinking would make them equal, on any
// runner however slow (OR-8706: a second's thought a turn against a bare bound had been the file's second).
describe('an act\'s engine time, with a fight in it', () => {
  it('leaves out the time the fight waited on the player', async () => {
    const t = await Tiny.start(`
      Place cellar "the cellar" is room indoors.
      Person band "the rats" at cellar { Role "rats". Species rat. Numbers 2. Level 1. Lair cellar. }
      Company party "You" of 1 at cellar.`, { horizon: ['conflict'], party: [{ name: 'Ilse', raceId: 'human', classId: 'warrior' } as never] });
    const posts: Frame[] = [], host = new EngineHost(m => { if (m.kind === 'frame') { posts.push(m.frame); } });
    (host as unknown as { session: PlaySession }).session = t.session;
    const turn = () => (host as unknown as { turn?: object }).turn;
    const began = performance.now(), acting = host.handle({ kind: 'perform', command: 'attack(t__band)' });
    let thought = 0;
    for (let i = 0; i < 400; i++) {
      if (turn()) {
        const t0 = performance.now();
        await new Promise(r => setTimeout(r, 200));
        thought += performance.now() - t0;
        await host.handle({ kind: 'fight', through: true });
      }
      const done = await Promise.race([acting.then(() => true), new Promise(r => setTimeout(() => r(false), 5))]);
      if (!turn() && done) { break; }
    }
    const answered = await acting as Frame | null, whole = performance.now() - began;
    const engine = (answered ?? posts.at(-1))?.timing?.engine ?? Number.NaN;
    expect(thought).toBeGreaterThan(180);
    expect(engine).toBeLessThan(whole - thought * 0.9);
  }, 30000);
});
