import { describe, expect, test } from 'bun:test';
import { Bones } from '../web/arenas/figure/bones';
import { Poses } from '../web/arenas/figure/poses';
import { RatBone, RatMesh } from '../web/arenas/figure/rat-mesh';
import { RatPoses } from '../web/arenas/figure/rat-poses';
import type { Body } from '../web/arenas/arena-painter';
import type { V } from '../web/arenas/figure/space';

// How a rat of the hall goes, bites, is struck and falls (OR-14320).
describe('a rat in the round', () => {
  const poses = new Poses(), rat = new RatPoses(poses), stands: Body = { of: 'rat', facing: 0, gone: 0, pace: 0 };
  const placed = (body: Partial<Body>, bone: number, at: V): V => {
    const [a, b, t] = rat.pose({ ...stands, ...body }, 0), [one, two] = [a, b].map(row =>
      Bones.moved(poses.rows.subarray(row * Bones.wide, (row + 1) * Bones.wide), bone, at));
    return [0, 1, 2].map(k => one![k]! + (two![k]! - one![k]!) * t) as unknown as V;
  };
  const foot = (body: Partial<Body>, leg: number): V => placed(body, RatBone.leg + leg * 2 + 1, RatMesh.legs[leg]![2]);
  const nose = (body: Partial<Body>): V => placed(body, RatBone.head, [27, 0, 6]);
  test('each of its feet is set down in a bound, and stays on its place while it is', () => {
    const { bound, down } = RatPoses, many = 200;
    for (const leg of [0, 1, 2, 3]) {
      const on = Array.from({ length: many }, (_, i) => foot({ gone: i / many * bound, pace: 1 }, leg));
      const low = on.flatMap(([x,, z], i) => z < 1.2 ? [{ i, x: x + i / many * bound * 100 }] : []);
      expect(low.length / many).toBeGreaterThan(down * 0.6);
      // Together, by the steps of its bound, and by the floor they have not moved on it.
      const first = low.find(({ i }) => !low.some(o => o.i === (i + many - 1) % many))!;
      const all = low.map(({ i, x }) => i < first.i ? x + bound * 100 : x);
      expect(Math.max(...all) - Math.min(...all)).toBeLessThan(6);
    }
  });
  test('it draws back before it bites, is a third of a square further on as it does, and comes back to its place', () => {
    const rest = nose({})[0];
    expect(nose({ gathers: 1 })[0]).toBeLessThan(rest - 2);
    expect(nose({ bites: 0.3 })[0]).toBeGreaterThan(rest + 24);
    expect(Math.abs(nose({ bites: 1 })[0] - rest)).toBeLessThan(1);
    // Where the page brings it forward, it goes no further by itself.
    expect(Math.abs(placed({ bites: 0.3, pace: 1 }, RatBone.rump, [-12, 0, 8])[0] + 12)).toBeLessThan(8);
  });
  test('it is flung by the side that a blow comes from', () => {
    const high = (from: number): number[] => [nose({ hurt: 0.16, from })[2],
      placed({ hurt: 0.16, from }, RatBone.rump, [-20, 0, 7])[2]];
    const [[nosed], [, tailed]] = [high(0), high(Math.PI)] as [[number, number], [number, number]];
    expect(nosed).toBeGreaterThan(20);
    expect(tailed).toBeGreaterThan(15);
    const back = (from: number): number => placed({ hurt: 0.16, from }, RatBone.fore, [3, 0, 16])[1];
    expect(back(Math.PI / 2)).toBeLessThan(-6);
    expect(back(-Math.PI / 2)).toBeGreaterThan(6);
  });
  test('dead, it lies on its side with its back to the blow, and not on its feet', () => {
    for (const from of [1, -1]) {
      const [, y, z] = placed({ lies: 1, from }, RatBone.rump, [-7, 0, 17]);
      const [, under, low] = placed({ lies: 1, from }, RatBone.rump, [-7, 0, 1]);
      expect(Math.abs(y - under)).toBeGreaterThan(13);
      expect(Math.abs(z - low)).toBeLessThan(6);
    }
  });
});
