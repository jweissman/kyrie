import { describe, expect, test } from 'bun:test';
import { ArenaGait } from '../../web/arenas/arena-gait';
import { ArenaWalk } from '../../web/arenas/arena-walk';
import { Bone, Bones } from '../../web/arenas/figure/bones';
import { FigureMesh } from '../../web/arenas/figure/figure-mesh';
import { Joints } from '../../web/arenas/figure/joints';
import { Moves, type Move } from '../../web/arenas/figure/moves';
import { Poses } from '../../web/arenas/figure/poses';
import { Space, type V } from '../../web/arenas/figure/space';
import type { Stance } from '../../web/arenas/figure/stances';
import { Nested } from '../support/figure-nested';

// How a staff is carried, and how the feet go with the floor (OR-14304). Lengths are in hundredths of a square.
const mage: Stance = 'learned skirt staff empty', rest = new Joints(0, Bones.rest).arms[1];
const hand = [rest.hand, rest.end].reduce<V>((sum, at, i) =>
  sum.map((n, k) => n + at[k]! * (i ? 0.55 : 0.45)) as unknown as V, [0, 0, 0]);
const parts = (move: Move): number[] => Array.from({ length: Moves.moments[move] }, (_, i) => i / Moves.moments[move]);
// The foot of the staff, the hand on it, and its head.
const staff = (move: Move, part: number): [V, V, V] => {
  const rows = Bones.of(Poses.of(mage, move, part));
  return [-58, 0, 64].map(up => Bones.moved(rows, Bone.right, [hand[0], hand[1], hand[2] + up])) as [V, V, V];
};

describe('a staff, as its bearer goes', () => {
  test('at a run it is at the trail: all but level, its head before them and a little up, the hand by the hip', () => {
    for (const part of parts('run')) {
      const [foot, held, head] = staff('run', part), up = (head[2] - foot[2]) / 122;
      expect(up, `${part}`).toBeWithin(0.05, 0.35);
      expect(head[0] - foot[0], `${part}`).toBeGreaterThan(110);
      expect(held[2], `${part}`).toBeWithin(38, 60);
    }
  });
  test('and it is never through the robe', () => {
    const mesh = FigureMesh.mesh();
    for (const part of parts('run')) {
      const nested = new Nested(mesh, Poses.bones(mage, 'run', part)), [foot, , head] = staff('run', part);
      const along = Array.from({ length: 31 }, (_, i) => Space.between(foot, head, i / 30));
      // Its own sleeve may lie on it, beside the hand.
      const clear = along.filter(at => Math.hypot(...Space.from(at, staff('run', part)[1])) > 16);
      expect(nested.deep(clear, ['robe', 'robe.under']).deep, `${part}`).toBeLessThan(0.45);
    }
  });
  test('at a walk it stands on the floor while the left foot does, and is left behind with it', () => {
    const down = parts('walk').filter(part => part < 0.5).map(part => staff('walk', part));
    for (const [foot, , head] of down) {
      expect(foot[2]).toBeWithin(-3, 5);
      expect(head[2] - foot[2]).toBeGreaterThan(110);
    }
    expect(down[0]![0][0] - down.at(-1)![0][0]).toBeGreaterThan(20);
  });
});
describe('the feet of whoever runs', () => {
  test('go with the floor while they are on it, in a long skirt too', () => {
    const whole = ArenaGait.of(1).whole;
    expect(Moves.goes.run).toBeCloseTo(whole, 5);
    expect(Moves.goes.run / Moves.lasts.run).toBeWithin(ArenaWalk.full * 0.98, ArenaWalk.full * 1.02);
    for (const stance of [mage, 'easy free empty empty', 'square free blade shield'] as const) {
      const [from, to] = [0, 0.12].map(part => Poses.of(stance, 'run', part).feet[0].ahead) as [number, number];
      expect((from - to) / 12, stance).toBeWithin(whole * 0.85, whole * 1.15);
    }
  });
});
