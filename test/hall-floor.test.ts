import { describe, expect, test } from 'bun:test';
import { HallRun } from '../src/survival/hall-run';
import { HallSpace } from '../src/survival/hall-space';
import type { Place } from '../src/survival/hall-types';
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
  test('has one who is left far behind come in again by a door', () => {
    const run = new HallRun('one', ground, floor), at: Place = [2.5, 2.5];
    run.on(at);
    const [foe] = run.fight.foes;
    foe!.at = [62, 37];
    for (let i = 0; i < 31; i++) { run.on(at); }
    expect(HallSpace.far(foe!.at, [62, 37])).toBeGreaterThan(10);
  });
});
