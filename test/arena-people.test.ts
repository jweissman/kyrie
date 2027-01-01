import { describe, expect, test } from 'bun:test';
import { ArenaPerson } from '../web/arenas/arena-person';
import { ArenaPlay } from '../web/arenas/arena-play';
import type { Arena, Somebody } from '../web/arenas/arena-types';
import { ArenaUses } from '../web/arenas/arena-uses';
import { Peoples } from '../web/arenas/beasts/peoples';
import { ExploredPlaces } from '../src/frame/explored-places';

const ebba: Somebody = { id: 'ebba', name: 'Ebba Garrow', note: 'a herring-wife', stand: 'slab',
  looks: ['herring-wife', 4], row: 'ebba#talk' };
const quay = (): Arena => ({ key: 'one', kind: 'quay', name: 'The quay', asks: '', box: [0, 0, 10, 10],
  picture: { units: [1], tile: 1, over: 0 }, start: { at: [5, 8] }, wide: 10, tall: 10, fine: 4, step: [1600],
  stands: [{ id: 'slab', at: [5, 5], facing: 1 }] });

// Somebody given to an arena from outside (OR-14352), as a life that is walked gives those who are there.
describe('whoever else is in an arena', () => {
  test('stands at their stand, in their own clothes, and nobody does who has none there', () => {
    const arena = quay(), { people } = new ArenaPlay(arena);
    expect(people.stood(() => [0, 0], 1)).toEqual([]);
    arena.people = [ebba, { ...ebba, id: 'another', stand: 'nowhere' }];
    expect(people.stood(() => [0, 0], 1).map(s => [s.id, s.at, s.body?.of])).toEqual([['ebba', [5, 5], 'herring-wife']]);
  });
  test('stops a step, and is before whoever has walked up to them, whichever way these look', () => {
    const arena = quay(), play = new ArenaPlay(arena);
    arena.people = [ebba];
    expect(play.faced).toBeUndefined();
    play.head([0, -1]);
    const far: number[] = [], faced: (string | undefined)[] = [];
    for (let i = 0; i < 200; i++) {
      play.tick();
      const { walk: { at: [x, y] } } = play;
      far.push(Math.hypot(x - 5, y - 5));
      play.turns([x, 9]);
      if (far.at(-1)! < 1) { faced.push(play.faced?.name); }
    }
    far.sort((a, b) => a - b);
    expect(far[0]).toBeGreaterThan(0.8);
    expect([...new Set(faced)]).toEqual(['ebba']);
  });
  test('is spoken with by the row of the page alone, and not where there is none', () => {
    const arena = quay(), play = new ArenaPlay(arena), asking = { arenas: [arena], person: new ArenaPerson() };
    arena.people = [ebba];
    const [at] = play.people.pointed;
    expect(ArenaUses.of(at!, arena, asking)).toEqual({ title: 'Ebba Garrow', lines: ['A herring-wife'], verb: 'Speak',
      act: { does: 'speaks', row: 'ebba#talk' } });
    arena.people = [{ id: ebba.id, name: ebba.name, stand: ebba.stand, looks: ebba.looks }];
    expect(ArenaUses.of(at!, arena, asking)?.act).toBeUndefined();
  });
  test('is clothed as somebody there are clothes for', () => {
    const [of] = ExploredPlaces.stand('pentrice__salt_quay', 'pentrice__herring_wife')!.looks;
    expect(Object.keys(Peoples.met)).toContain(of);
  });
});
