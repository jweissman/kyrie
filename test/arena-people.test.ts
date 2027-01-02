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
  // OR-14421.
  test('comes along behind whoever plays, from where they stood as they joined, and lets them by', () => {
    const arena = quay(), play = new ArenaPlay(arena), far = () => play.company.stood(() => [0, 0], 1, 0)
      .map(({ at: [x, y] }) => Math.hypot(x - play.walk.at[0], y - play.walk.at[1]));
    const goes = (to: readonly [number, number], ticks: number) => {
      play.head(to);
      for (let i = 0; i < ticks; i++) { play.tick(); }
    };
    arena.along = [{ id: 'bett', name: 'Bett', looks: ['wright', 0], stand: 'slab' },
      { id: 'lem', name: 'Lem', looks: ['player', 2] }];
    expect(play.company.stood(() => [0, 0], 1, 0)[0]!.at).toEqual([5, 5]);
    goes([-1, 0], 15);
    goes([0, -1], 25);
    goes([0, 0], 60);
    const [first, second] = far();
    expect([first! > 1, first! < 2, second! > first! + 1, second! < 3.2]).toEqual([true, true, true, true]);
    expect(play.company.moving).toBe(false);
    // Back the way they came, through where both stand: as far as with nobody there.
    const from = play.walk.at[1], alone = new ArenaPlay(quay());
    alone.walk.set(play.walk.at);
    alone.head([0, 1]);
    goes([0, 1], 20);
    for (let i = 0; i < 20; i++) { alone.tick(); }
    expect(play.walk.at[1] - from).toBeCloseTo(alone.walk.at[1] - from, 5);
    goes([0, 0], 60);
    expect(Math.min(...far())).toBeGreaterThan(0.5);
  });
  test('is walked in place of whoever plays, from where they stand, and is followed by them; and back', () => {
    const arena = quay(), play = new ArenaPlay(arena), { company } = play;
    const all = () => company.stood(() => [0, 0], 1, 0).map(({ id, at, body }) => [id, [...at], body!.of]);
    arena.along = [{ id: 'bett', name: 'Bett', looks: ['wright', 0], stand: 'slab' }];
    expect(company.turned()).toBe(false);
    const was = [...play.walk.at];
    arena.plays = 'bett';
    expect([company.turned(), company.played?.name, [...play.walk.at], all()])
      .toEqual([true, 'Bett', [5, 5], [['you', was, 'commoner']]]);
    play.head([1, 0]);
    for (let i = 0; i < 40; i++) { play.tick(); }
    const [[, [x]]] = all() as [[string, number[], string]];
    expect(x).toBeGreaterThan(was[0]! + 1);
    arena.plays = undefined;
    expect([company.turned(), company.turned(), company.played, play.walk.at[0], all()[0]![0]]).toEqual([true, false, undefined, x!, 'bett']);
  });
  test('is clothed as somebody there are clothes for', () => {
    const [of] = ExploredPlaces.stand('pentrice__salt_quay', 'pentrice__herring_wife')!.looks;
    expect(Object.keys(Peoples.met)).toContain(of);
  });
  // At a run a tick is longer than a thin wall is thick.
  test('goes through no wall at a run, however thin', () => {
    const step = [20, 1, ...Array.from({ length: 39 }, () => [39, 1]).flat(), 19], arena = { ...quay(), step };
    const play = new ArenaPlay(arena);
    play.walk.set([2, 5]);
    play.head([1, 0], true);
    for (let i = 0; i < 60; i++) { play.tick(); }
    expect([play.walk.runs, play.walk.at[0] < 5]).toEqual([true, true]);
  });
});
