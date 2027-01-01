import { describe, expect, test } from 'bun:test';
import { Runs } from 'kyr-cartographer';
import { HallCast } from '../src/survival/hall-cast';
import { HallClock } from '../src/survival/hall-clock';
import { HallCrowd } from '../src/survival/hall-crowd';
import { HallRun } from '../src/survival/hall-run';
import { HallSpace } from '../src/survival/hall-space';
import type { Body, Place } from '../src/survival/hall-types';
import { HallWays } from '../src/survival/hall-ways';
import { HallRoom } from '../web/arenas/hall/hall-room';

// An arena as a hall to play in (OR-14058): the plain one's walls, with a door in each side and a pool.
const doors: readonly Place[] = [[2.5, 20], [61, 20], [30, 2.5], [30, 37.5]];
const floor = HallRoom.told({ ...HallRoom.arena(), spawns: doors.map((at, i) => ({ id: `door-${i}`, at, facing: 0 })),
  water: [{ name: 'pool', at: [[46, 18], [50, 18], [50, 22], [46, 22]], seen: [], deep: 0.5 }] });
const ground = HallRoom.ground(floor);

describe('an arena played in as a hall', () => {
  test('has its water gone round, and a bolt goes over it', () => {
    expect(ground.stood([45.9, 20], 0.42)[0]).toBeCloseTo(45.58, 2);
    expect(ground.stood([45, 20], 0.42)).toEqual([45, 20]);
    expect([ground.clear([44, 20], [52, 20]), ground.clear([18, 8], [18, 13])]).toEqual([true, false]);
  });
  test('has all who come after the first five come in by a door that is not in view', () => {
    const run = new HallRun('one', ground, floor), sees: Place = [14, 10], came = new Set<string>();
    run.fight.player.wards = 1e6;
    for (let i = 0; i < 900; i++) {
      run.on(floor.start, { sees, ...run.offers && { takes: 0 } });
      for (const { at, fighter: { id } } of run.fight.foes) {
        if (came.has(id) || came.add(id).size <= 5) { continue; }
        expect(Math.min(...doors.map(door => HallSpace.far(door, at)))).toBeLessThan(1);
        expect(Math.abs(at[0] - floor.start[0]) > 14 || Math.abs(at[1] - floor.start[1]) > 10).toBe(true);
      }
    }
    expect(came.size).toBeGreaterThan(20);
  });
  // The ways between the cellars' rooms are a square wide, and nobody found them (OR-14349).
  test('has a way through a door of one square, wherever in the grid of parts that lies', () => {
    for (const x of [30, 30.25, 30.5]) {
      const { fine } = HallRoom.arena(), [wide, tall] = [60, 40], grid = new Uint8Array(wide * tall * fine * fine);
      for (let i = 0; i < wide * fine; i++) {
        if (i >= x * fine && i < (x + 1) * fine) { continue; }
        for (let j = 19 * fine; j < 21 * fine; j++) { grid[j * wide * fine + i] = 1; }
      }
      const walled = HallRoom.ground({ wide, tall, fine, step: Runs.of(grid), start: [30, 30], doors: [] });
      const ways = new HallWays(walled, [wide, tall], 1);
      ways.lead([30, 30]);
      let at: Place = [10, 5];
      for (let i = 0; i < 200; i++) { at = walled.stood(HallSpace.toward(at, ways.next(at) ?? at, 0.5), 0.3); }
      expect(HallSpace.far(at, [30, 30])).toBeLessThan(1.5);
    }
  });
  test('has the biggest of them stoop through such a door, and the lesser run past it there', () => {
    const { wide, tall, fine } = floor, grid = new Uint8Array(wide * tall * fine * fine), [x, y] = [30, 20];
    for (let j = 0; j < tall * fine; j++) {
      if (j < y * fine || j >= (y + 1) * fine) { grid.fill(1, (j * wide + x) * fine, (j * wide + x + 3) * fine); }
    }
    const walled = HallRoom.ground({ wide, tall, fine, step: Runs.of(grid), start: [20, 20.5], doors: [] });
    const ogre = HallCast.comes('ogre', 1, [39, 20.5]), crowd = new HallCrowd(walled);
    const rats = Array.from({ length: 10 }, (_, n) => HallCast.foe(n, [41 + n % 3, 19 + n / 3]));
    const you = HallCast.you([20, 20.5]), first = new Set<Body>();
    for (let tick = 0; tick < 8 * HallClock.ticks; tick++) {
      crowd.comes([ogre, ...rats], you, () => you);
      for (const rat of rats) { if (rat.at[0] < 29 && ogre.at[0] > 30) { first.add(rat); } }
    }
    expect([ogre.at[0] < 29, first.size > 3]).toEqual([true, true]);
  });
  test('has one who is left far behind come in again by a door', () => {
    const run = new HallRun('one', ground, floor), at: Place = [2.5, 2.5];
    run.on(at);
    const [foe] = run.fight.foes;
    foe!.at = [62, 37];
    for (let i = 0; i < 31; i++) { run.on(at); }
    expect(HallSpace.far(foe!.at, [62, 37])).toBeGreaterThan(10);
  });
  test('has whoever walks any way from the start meet a rat within eight seconds (OR-14059)', () => {
    const wide = HallRoom.told({ ...HallRoom.arena(), wide: 140, tall: 140, step: [313600], start: { at: [70, 70] },
      spawns: [{ id: 'far', at: [2, 2], facing: 0 }] }), open = HallRoom.ground(wide), sees: Place = [14, 9];
    const first = Array.from({ length: 8 }, (_, way) => {
      const run = new HallRun(`way-${way}`, open, wide), { fight, fight: { player: { pace } } } = run;
      for (let i = 0; i < 300; i++) {
        const far = i * pace / 30, at: Place = [70 + far * Math.cos(way * Math.PI / 4),
          70 + far * Math.sin(way * Math.PI / 4)];
        run.on(at, { sees });
        if (fight.foes.some(f => HallSpace.far(f.at, at) < 8)) { return i / 30; }
      }
      return 10;
    });
    expect(Math.max(...first)).toBeLessThan(8);
    const phone = new HallRun('one', open, wide);
    phone.on([70, 70], { sees: [4.9, 10.5] });
    expect(Math.min(...phone.fight.foes.map(f => HallSpace.far(f.at, [70, 70])))).toBeGreaterThan(8);
  });
});
