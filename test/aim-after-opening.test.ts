import { describe, expect, it } from 'bun:test';
import { EngineHost } from '../web/engine/engine-host';
import type { Frame, Request } from '../src/creation/protocol';
import { GoldFollower } from './support/gold-follower';

// An aim taken up as the first act of play leaves the opening behind (the owner's play, 4 December, P0: on the order's
// and the debt's openings, which hold no act of their own, taking up the first aim put the whole opening back up,
// prologue and all: "I genuinely thought the game was broken"). The host had read the opening as any frame told
// before an act of the world, and an aim taken up is none.
describe('an aim taken up as the first act', () => {
  it.each(['order', 'debt'])('of %s leaves the opening behind for the place, or whoever is there', async origin => {
    const host = new EngineHost(() => undefined), ask = (r: Request) => host.handle(r) as Promise<Frame>;
    let frame = await ask({ kind: 'begin', campaign: 'world', seed: 'kite', origin, apart: true,
      party: [{ name: 'Aud', raceId: 'human', classId: 'warrior' }] } as Request);
    for (let i = 0; i < 8 && frame.question?.focus.kind === 'opening'; i++) {
      const rows = frame.question.opening?.rows ?? [];
      frame = await ask({ kind: 'perform', command: rows.find(r => r.command?.startsWith('focus:'))!.command! } as Request);
    }
    const follow = GoldFollower.taking(frame);
    expect(follow).toBeDefined();
    frame = await ask({ kind: 'perform', command: follow!.command! } as Request);
    // The debt's first is a word with whoever it is owed to, who stands there (OR-14233): the question is the talk's.
    expect(frame.question?.focus.kind).toBe(follow!.opens === 'talk' ? 'talk' : 'place');
    expect(frame.leaf.prologue).toBeUndefined();
  }, 120000);
});
