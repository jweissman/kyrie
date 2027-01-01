import { expect, test } from 'bun:test';
import { ArenaAside, type Shown } from '../../web/arenas/arena-aside';
import type { ArenaPainter, Frame } from '../../web/arenas/arena-painter';
import type { ArenaPlay } from '../../web/arenas/arena-play';

// What the effects need is made and drawn out of sight, a frame between one thing and the next, before they are asked
// for (OR-14214): so that the press itself makes nothing and sends nothing.
test('what another painter shows is made once, out of sight, and only drawn as it is asked for', async () => {
  const said: string[] = [], play = {} as ArenaPlay, part = { drop: () => { said.push('let go'); } };
  const by = { paint: ({ things, over }: Frame) => { said.push(`drawn ${things.length}${over.length}`); return true; } };
  let coming = 2;
  const aside = new ArenaAside({ next: async () => { said.push('a frame'); return Promise.resolve(); },
    still: async () => { said.push('stands'); return Promise.resolve(); },
    made: async (of, painter) => { said.push('made'); return Promise.resolve({ by: painter, floors: part, below: part, over: part,
      opened: part, standing: { ...part, play: of } } as unknown as Shown); },
    told: () => ({ frame: { things: [1], over: [1] } as unknown as Frame, more: coming-- > 0 }) });
  const best = by as unknown as ArenaPainter;
  await aside.make(play, best);
  expect(said.splice(0)).toEqual(['made', 'a frame', 'a frame', 'stands', 'drawn 00', 'a frame', 'stands',
    'drawn 10', 'a frame', 'stands', 'drawn 11', 'a frame']);
  const shown = await aside.taken(play, best);
  expect(said.splice(0)).toEqual(['drawn 11']);
  // Put off again it is kept, and let go only for another arena.
  aside.put(shown);
  await aside.make(play, best);
  expect(said.splice(0)).toEqual([]);
  await aside.make({} as ArenaPlay, best);
  expect(said.slice(0, 6)).toEqual(['let go', 'let go', 'let go', 'let go', 'let go', 'made']);
});
