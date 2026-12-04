import { describe, expect, it } from 'bun:test';
import { EngineHost } from '../web/engine/engine-host';
import type { Frame, Request } from '../src/creation/protocol';

// An aim taken up as the first act of play leaves the opening behind (the owner's play, 4 December, P0: on the order's
// and the debt's openings, which hold no act of their own, taking up the first aim put the whole opening back up,
// prologue and all: "I genuinely thought the game was broken"). The host had read the opening as any frame told
// before an act of the world, and an aim taken up is none.
describe('an aim taken up as the first act', () => {
  it.each(['order', 'debt'])('of %s leaves the opening behind, its question the place\'s', async origin => {
    const host = new EngineHost(() => undefined), ask = (r: Request) => host.handle(r) as Promise<Frame>;
    let frame = await ask({ kind: 'begin', campaign: 'world', seed: 'kite', origin, apart: true,
      party: [{ name: 'Aud', raceId: 'human', classId: 'warrior' }] } as Request);
    // Its pages read, and each moment of the life's forming answered by its first answer (5 December).
    for (let i = 0; i < 24 && frame.question?.focus.kind === 'opening'; i++) {
      const rows = frame.question.opening?.rows ?? [];
      const row = rows.find(r => r.command?.startsWith('focus:')) ?? rows[0]!;
      frame = await ask({ kind: 'perform', command: row.command! } as Request);
    }
    const follow = frame.question?.place?.rows.find(r => r.command?.startsWith('follow:'));
    expect(follow).toBeDefined();
    frame = await ask({ kind: 'perform', command: follow!.command! } as Request);
    expect(frame.question?.focus.kind).toBe('place');
    expect(frame.leaf.prologue).toBeUndefined();
  }, 120000);
});
