import { describe, expect, test } from 'bun:test';
import { ArenaBook } from '../scripts/arenas/arena-book';
import { ArenaTellings } from '../scripts/arenas/arena-told';
import { HallRun } from '../src/survival/hall-run';
import type { Place } from '../src/survival/hall-types';
import { ArenaSheets } from '../src/topology/arenas/arena-sheets';
import { HallRoom } from '../web/arenas/hall/hall-room';
import { GroveGround } from '../web/solids/grove-ground';
import { grove } from '../web/solids/grove-measures';
import { GroveWater } from '../web/solids/grove-water';
import { SolidFile } from '../web/solids/solid-file';
import { Kinds } from '../web/solids/solid-kinds';
import { SolidPlaces } from '../web/solids/solid-places';
import { stuffs } from '../web/solids/solid-types';

// What is low in the king's gardens stops a step there and no bolt: the water of the grove, and the clipped hedges.
const sheet = (kind: string): ReturnType<typeof ArenaSheets.sheet> => ArenaSheets.sheet(ArenaBook.all.laid(kind,
  'one'));
const floor = (kind: string): ReturnType<typeof HallRoom.sheet> => HallRoom.sheet(kind, sheet);
const points = (wide: number, tall: number): Place[] => Array.from({ length: wide * tall * 16 },
  (_, i): Place => [(i % (wide * 4) + 0.5) / 4, (Math.floor(i / (wide * 4)) + 0.5) / 4]);

describe('the water of the grove', () => {
  const floors = ['grove-corner', 'grove-terrace', 'grove-spring'];
  // Where it is gone over, from one row to another: on its stones, and on a slab of each terrace.
  const over = [[22.5, 24.5], [11.8, 14], [4.3, 6.5]] as const;
  test.each(floors)('nobody stands in it on %s, but where it is gone over, and each way in is dry', kind => {
    const n = floors.indexOf(kind), told = floor(kind), ground = HallRoom.ground(told), terrace = grove.terraces[n]!;
    const [from, to] = over[n]!, { up } = terrace;
    const wet = ([x, y]: Place): boolean => GroveWater.plots(terrace).some(([l, t, w, h]) => x > l && x < l + w
      && y > t && y < t + h);
    const deep = ([x, y]: Place): boolean => wet([x, y])
      && up + grove.water - GroveGround.bed(terrace, x, y) > 0.2;
    const all = points(told.wide, told.tall).filter(deep);
    expect(all.length).toBeGreaterThan(100);
    expect(all.filter(at => !ground.stopped(at) && (at[1] < from || at[1] > to))).toEqual([]);
    expect([told.start, ...told.doors].filter(at => deep(at) || ground.stopped(at))).toEqual([]);
  });
  test('a bolt goes over the pool, and the page is told that it does', () => {
    const ground = HallRoom.ground(floor('grove-corner')), told = ArenaTellings.of(sheet('grove-corner'));
    expect(ground.stopped([13, 18])).toBe(true);
    expect(ground.clear([8, 18], [19, 18])).toBe(true);
    expect([!!told.bolt, !!ArenaTellings.of(sheet('kings-court')).bolt]).toEqual([true, false]);
  });
});

describe('the hedges of the terraces', () => {
  const ground = HallRoom.ground(floor('kings-court'));
  test('a knot is gone round and shot over, and is as high as the garden that it stands in', () => {
    for (const x of [4.4, 31.6]) {
      for (const y of [11.6, 14.9, 18.2]) {
        for (const at of [[x, y + 0.8], [x - 1.25, y + 0.8], [x + 1.25, y], [x + 0.8, y - 1.35]] as const) {
          expect([at, ground.stopped(at), ground.high!(at)]).toEqual([at, true, 2.4]);
        }
      }
      expect(ground.clear([x - 1, 9.4], [x - 1, 20.2])).toBe(true);
    }
  });
});

describe('foes late in a run', () => {
  // They had come in within a wall that was wider than they are, and been pressed through one by those behind them.
  test.each(['grove-corner', 'kings-court-gardens'])('none of them is ever off the ground of %s', kind => {
    const told = floor(kind), ground = HallRoom.ground(told), run = new HallRun('green', ground, told), [x, y] = told.start;
    run.resumes({ tick: 9000, at: [x, y], level: 9, got: 0, spells: ['fireball', 'web', 'burning_hands'], found: [],
      places: { fireball: 'area', web: 'aura' }, foes: [], gold: [], things: [], whole: true, charms: {} });
    const off: Place[] = [];
    let many = 0;
    for (let i = 0; i < 400; i++) {
      run.on(ground.stood([x + 5 * Math.sin(i / 90), y - 1 + Math.cos(i / 90)], 0.42), {});
      many += run.fight.foes.length;
      for (const { at } of run.fight.foes) { if (ground.stopped(at)) { off.push(at); } }
    }
    expect([many > 20_000, off]).toEqual([true, []]);
  });
});

describe('a place that a page has sooner', () => {
  const stuff = 9, wide = 13;
  test('what it is said to be made of is all that it is made of', () => {
    for (const [name, few] of Object.entries(SolidPlaces.few)) {
      const { floats } = SolidPlaces.of(name)!.solids, all = new Set<string>();
      for (let i = stuff; i < floats.length; i += wide) { all.add(stuffs[floats[i]!]!); }
      expect([name, [...all].filter(s => !few!.includes(s as typeof stuffs[number]))]).toEqual([name, []]);
    }
  });
  test('a shader for a few stuffs asks after no other', () => {
    const [leaf, rock] = [Kinds.is('leaf'), Kinds.is('rock')];
    expect(Kinds.only(`${leaf} ${rock}`, ['rock'])).toBe(`(false) ${rock}`);
  });
  test('out of its file it is the same as it was made', async () => {
    const made = SolidPlaces.of('grove-corner')!, had = await SolidFile.unpacked(new Response(Bun.gzipSync(SolidFile.bytes(made))));
    const { solids: { floats, order, casting, blocks, stairs }, airy } = made;
    expect({ ...had.solids, bodies: [] }).toEqual({ floats, order, casting, blocks, stairs, bodies: [] });
    expect(had.airy).toEqual(airy!);
    expect([had.lamp, had.edge, had.lo, had.hi]).toEqual([made.lamp, made.edge, made.lo, made.hi]);
  });
});
