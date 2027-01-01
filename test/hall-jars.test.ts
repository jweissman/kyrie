import { describe, expect, test } from 'bun:test';
import { HallFight } from '../src/survival/hall-fight';
import { HallCast } from '../src/survival/hall-cast';
import { HallJars } from '../src/survival/hall-jars';
import { HallSpace } from '../src/survival/hall-space';
import type { Happening } from '../src/survival/hall-types';
import { HallPieces } from '../web/arenas/hall/hall-pieces';
import { HallRoom } from '../web/arenas/hall/hall-room';

const room = HallRoom.room(), ground = HallRoom.ground(room);
const jars = (key = 'one'): HallJars => new HallJars(key, ground, room.start);

describe('the jars of a hall', () => {
  test('stand by its walls, where they can be seen, in the same places for the same key', () => {
    const all = [...jars().standing.values()];
    expect(all.length).toBeGreaterThan(15);
    expect([...jars().standing.values()]).toEqual(all);
    expect([...jars('two').standing.values()]).not.toEqual(all);
    for (const at of all) {
      expect(HallSpace.far(ground.stood(at, HallJars.round), at)).toBeLessThan(0.02);
      expect(HallSpace.far(at, room.start)).toBeGreaterThan(2);
    }
  });
  test('break once by whatever comes near, and not through a wall', () => {
    const one = jars(), [[jar, at]] = one.standing as unknown as [[number, [number, number]]], said: Happening[] = [];
    one.breaks([at[0], at[1] + 3], 0.5, r => said.push(r));
    expect(said).toEqual([]);
    for (let i = 0; i < 2; i++) { one.breaks(at, 0.1, r => said.push(r), [1, 0]); }
    expect(said).toEqual([{ kind: 'shatters', jar, at, way: [1, 0] }]);
  });
  test('break by one who is thrown against them', () => {
    const own = jars(), [at] = [...own.standing.values()].filter(([x]) => x < 2);
    const foe = HallCast.foe(1, [at![0] + 1.6, at![1]]);
    const fight = new HallFight('one', ground, HallCast.you([at![0] + 3.6, at![1]]), { foes: [foe], slots: [], jars: own });
    fight.flings(3, 3);
    const all = Array.from({ length: 20 }, () => fight.on([at![0] + 3.6, at![1]])).flat();
    expect(all.filter(r => r.kind === 'shatters').length).toBeGreaterThan(0);
    expect([...own.standing.values()]).not.toContainEqual(at);
  });
  test('are seen to break into pieces that fly and are gone; and into none for whoever asks for less motion', () => {
    const was = globalThis.document, light = { addColorStop: () => undefined };
    const on = new Proxy({}, { get: () => () => light, set: () => true });
    const path = globalThis.Path2D;
    Object.assign(globalThis, { Path2D: class {}, document: { createElement: () => ({ getContext: () => on }) } });
    try {
      for (const still of [false, true]) {
        const seen = new HallPieces(), many = (): number => seen.things([0, 0, 20, 20]).length;
        seen.told({ kind: 'jars', all: [{ jar: 1, at: [5, 5] }, { jar: 2, at: [90, 5] }] }, still);
        expect(many()).toBe(1);
        seen.told({ kind: 'shatters', jar: 1, at: [5, 5], way: [1, 0] }, still);
        expect(many() > 8).toBe(!still);
        for (let i = 0; i < 120; i++) { seen.on(16); }
        expect(many()).toBe(0);
      }
    } finally { Object.assign(globalThis, { document: was, Path2D: path }); }
  });
});
