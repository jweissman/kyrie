import { describe, expect, test } from 'bun:test';
import { HallThrown } from '../src/survival/hall-thrown';
import { BeastMade } from '../web/arenas/beasts/beast-made';
import { Beasts } from '../web/arenas/beasts/beasts';
import { Rig } from '../web/arenas/beasts/rig';
import type { Jointed, Thrown } from '../web/arenas/figure/jointed';
import { LooseBody } from '../web/arenas/figure/loose-body';
import { Mesh } from '../web/arenas/figure/mesh';
import { Poses } from '../web/arenas/figure/poses';
import { RatPoses } from '../web/arenas/figure/rat-poses';

const poses = new Poses(), rat = new RatPoses(poses), goblin = BeastMade.into(new Mesh(), 'goblin', Beasts.all.goblin);
const ran = poses.row(rat.pose({ of: 'rat', facing: 0, gone: 0.3, pace: 1 }, 0)[0]);
// One thrown three squares to the east, and seen each so many milliseconds: a row of its bones for each time.
const thrown = (joints: Jointed, row: Float32Array, each: number, id = 3): Float32Array[] => {
  const far = 3, lasts = HallThrown.lasts(far) * 1000, high = HallThrown.high(far), out: Float32Array[] = [];
  const now = (since: number): Thrown => {
    const s = Math.min(1, since / lasts);
    return { id, since, way: [1, 0], far, lasts, on: [far * s, 0], up: high * 4 * s * (1 - s), high };
  };
  const body = new LooseBody(joints, row, { thrown: now(0), facing: 1, size: 1 });
  for (let since = 0; since <= 1200; since += each) {
    const at = new Float32Array(row.length);
    body.on(now(since), 1);
    body.rows(at, now(since), { facing: 1, size: 1 });
    out.push(at);
  }
  return out;
};
const moved = (row: Float32Array, bone: number): number[] => [...row.subarray(bone * 12, bone * 12 + 12)];
const both = [['a rat', rat.joints, ran], ['a goblin', goblin.joints!, goblin.run(0)]] as const;

describe('a body that is thrown', () => {
  test.each(both)('begins as it was struck, and lies still at the end: %s', (_, joints, row) => {
    const all = thrown(joints, row, 1000 / 60), last = all.at(-1)!;
    expect(Math.max(...all[0]!.map((n, i) => Math.abs(n - row[i]!)))).toBeLessThan(1);
    expect(all.at(-9)).toEqual(last);
    expect(all[20]).not.toEqual(last);
  });
  test.each(both)('keeps its bones as they are, and ends upon the floor and not in it: %s', (_, joints, row) => {
    const last = thrown(joints, row, 1000 / 60).at(-1)!;
    for (const { places, bones } of joints.limbs) {
      for (const [i, bone] of bones.entries()) {
        const m = moved(last, bone), end = Rig.put(m, places[i + 1]!);
        // Turned, and neither stretched nor crushed.
        for (const r of [0, 4, 8]) { expect(Math.hypot(m[r]!, m[r + 1]!, m[r + 2]!)).toBeCloseTo(1, 3); }
        expect(end[2]).toBeWithin(-1.5, 40);
      }
    }
  });
  test('falls the same way each time and another number otherwise', () => {
    const [, joints, row] = both[1], one = thrown(joints, row, 50).at(-1)!;
    expect(thrown(joints, row, 50).at(-1)).toEqual(one);
    expect(thrown(joints, row, 50, 8).at(-1)).not.toEqual(one);
  });
});
