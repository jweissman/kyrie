import { describe, expect, test } from 'bun:test';
import { ArenaFigure } from '../../web/arenas/arena-figure';
import { ArenaGait } from '../../web/arenas/arena-gait';
import { ArenaWalk } from '../../web/arenas/arena-walk';
import { Bone, Bones } from '../../web/arenas/figure/bones';
import { Deeds } from '../../web/arenas/figure/deeds';
import { FigureMesh } from '../../web/arenas/figure/figure-mesh';
import { Joints } from '../../web/arenas/figure/joints';
import { Moves, type Move } from '../../web/arenas/figure/moves';
import { Poses } from '../../web/arenas/figure/poses';
import { Space, type V } from '../../web/arenas/figure/space';
import type { Stance } from '../../web/arenas/figure/stances';
import { Stature } from '../../web/arenas/figure/stature';
import { Nested } from '../support/figure-nested';

// How a staff is carried, and how the feet go with the floor (OR-14304). Lengths are in hundredths of a square.
const mage: Stance = 'learned skirt staff empty', rest = new Joints(0, Bones.rest).arms[1];
const hand = [rest.hand, rest.end].reduce<V>((sum, at, i) =>
  sum.map((n, k) => n + at[k]! * (i ? 0.55 : 0.45)) as unknown as V, [0, 0, 0]);
const parts = (move: Move): number[] => Array.from({ length: Moves.moments[move] }, (_, i) => i / Moves.moments[move]);
// The foot of the staff, the hand on it, and its head.
const staff = (move: Move, part: number): [V, V, V] => {
  const rows = Bones.of(Poses.of(mage, move, part));
  return [-Bones.shaft, 0, 64].map(up => Bones.moved(rows, Bone.right, Space.plus(hand, Space.up, up))) as [V, V, V];
};

test('the wrist stays behind the knuckles through both a sword stroke and a thrust', () => {
  const poses = new Poses();
  for (const stance of ['square free blade shield', 'square free staff empty'] as const) {
    let last: V | undefined;
    for (let i = 0; i <= 32; i++) {
      const [a, b, t] = poses.once('strike', i / 32, stance);
      const rows = poses.rows.slice(a * Bones.wide, (a + 1) * Bones.wide)
        .map((x, k) => x + t * (poses.rows[b * Bones.wide + k]! - x));
      const wrist = Bones.moved(rows, Bone.hand + 1, rest.hand), centre = Bones.moved(rows, Bone.right, hand);
      const forward = Space.unit(Bones.moved(rows, Bone.right, [1, 0, 0], true));
      const elbow = Bones.moved(rows, Bone.fore + 1, rest.elbow), arm = Space.unit(Space.from(elbow, wrist));
      const joint = Bones.moved(rows, Bone.right, Stature.wrist);
      expect(Math.hypot(...Space.from(joint, wrist)), stance).toBeLessThan(0.001);
      expect(Space.dot(arm, forward), stance).toBeGreaterThan(0.85);
      expect(Space.dot(arm, Space.unit(Space.from(wrist, centre))), stance).toBeGreaterThan(0.83);
      expect(Space.dot(Space.from(wrist, centre), forward), stance).toBeGreaterThan(4);
      if (last) { expect(Space.dot(forward, last), stance).toBeGreaterThan(0.7); }
      last = forward;
    }
  }
});

test('the guard starts and finishes at the carried wrist and hilt, even in mid-step', () => {
  const stance = 'square free blade shield';
  for (const move of ['stand', 'walk', 'run'] as const) {
    for (const step of [0, 0.25, 0.5, 0.75]) {
      const carried = Poses.bones(stance, move, step);
      for (const t of [0, 1]) {
        const strike = Deeds.going(stance, move, ['strike', t, step]);
        for (const bone of [Bone.fore + 1, Bone.hand + 1, Bone.right]) {
          const k = bone * 12;
          expect(strike.slice(k, k + 12)).toEqual(carried.slice(k, k + 12));
        }
      }
    }
  }
});

describe('a staff, as its bearer goes', () => {
  // It is square to the fore-arm, or nearly so, or nobody could have hold of it.
  test('at a run it is aslant in the fist, its head before them and up, and clear of the floor', () => {
    for (const part of parts('run')) {
      const [foot, held, head] = staff('run', part), up = (head[2] - foot[2]) / (Bones.shaft + 64);
      const { elbow, hand: fist } = new Joints(0, Poses.of(mage, 'run', part)).arms[1];
      const grip = Space.dot(Space.unit(Space.from(elbow, fist)), Space.unit(Space.from(foot, head)));
      expect(Math.abs(grip), `${part}`).toBeLessThan(0.45);
      expect(up, `${part}`).toBeWithin(0.6, 0.85);
      expect(head[0] - foot[0], `${part}`).toBeGreaterThan(60);
      expect(foot[2], `${part}`).toBeGreaterThan(1);
      expect(held[2], `${part}`).toBeWithin(42, 62);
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
    // The ball of the foot, which it turns on as the heel comes up, is on one place of the floor all the while.
    for (const stance of [mage, 'easy free empty empty', 'square free blade shield'] as const) {
      const on = [0.01, 0.03, 0.06, 0.08, 0.1, 0.114].map(part => {
        const { ahead, toe = 0 } = Poses.of(stance, 'run', part).feet[0];
        return ahead + 8 * Math.cos(toe) + 6 * Math.sin(toe) + whole * 100 * part;
      });
      expect(Math.max(...on) - Math.min(...on), stance).toBeLessThan(1.5);
    }
  });
});
describe('the figure drawn by hand, for who has no lights', () => {
  // The ends of the staff as it is drawn, in squares from their feet.
  const drawn = (facing: number, gone: number, pace: number): [[number, number], [number, number]] => {
    const lines: { ink: string; way: [number, number][] }[] = [], way: [number, number][] = [];
    const does: Record<string, unknown> = { beginPath: () => { way.length = 0; },
      moveTo: (x: number, y: number) => { way.push([x, y]); }, lineTo: (x: number, y: number) => { way.push([x, y]); },
      stroke: () => { lines.push({ ink: String(does['strokeStyle']), way: [...way] }); } };
    const on = new Proxy(does, { get: (all, name: string) => all[name] ?? ((): void => undefined) });
    ArenaFigure.draw(on as unknown as CanvasRenderingContext2D, [0, 0], 1,
      { facing, gone, pace, look: { holds: 'staff' } });
    const [line] = lines.filter(l => l.ink === '#5d4229');
    return [line!.way[0]!, line!.way.at(-1)!];
  };
  test('has its staff at the trail as it runs, and upright on the floor as it walks or stands', () => {
    for (const gone of [0, 0.25, 0.5, 0.75]) {
      for (const [facing, way] of [[0, 1], [Math.PI, -1]] as const) {
        const [foot, head] = drawn(facing, gone, 1);
        expect((head[0] - foot[0]) * way).toBeGreaterThan(0.9);
        expect(foot[1] - head[1]).toBeWithin(0.05, 0.4);
      }
      for (const pace of [0, 0.3]) {
        const [foot, head] = drawn(0, gone, pace);
        expect(foot[1]).toBeWithin(-0.15, 0.2);
        expect(foot[1] - head[1]).toBeGreaterThan(1.1);
      }
    }
  });
});
