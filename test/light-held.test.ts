import { expect, test } from 'bun:test';
import { ArenaFlames } from '../web/arenas/arena-flames';
import { Bone, Bones } from '../web/arenas/figure/bones';
import { Carriage } from '../web/arenas/figure/carriage';
import { LightHeld } from '../web/arenas/figure/light-held';
import { Poses } from '../web/arenas/figure/poses';
import { PersonPlayed } from '../web/arenas/figure/played';
import { Space, type V } from '../web/arenas/figure/space';

// A flame that is carried is in the free hand (OR-14143), whichever way they face, and not in the air by their face.
const ways = Array.from({ length: 8 }, (_, k) => k * Math.PI / 4);

test('it is where the left hand of the body in the round is, as they stand, walk and run', () => {
  const { hand, end } = Bones.still.arms[0], grip = Space.between(hand, end, 0.55);
  for (const [move, pace] of [['stand', 0], ['walk', 0.3], ['run', 1]] as const) {
    for (const gone of [0, 0.2, 0.55, 0.8]) {
      const rows = Poses.bones('easy free empty light', move, move === 'stand' ? 0 : gone);
      const [x, y] = Bones.moved(rows, Bone.hand, grip), { off } = LightHeld.by({ facing: 0, gone, pace });
      expect(Math.hypot(off[0] - x / 100, off[1] - y / 100)).toBeLessThan(0.02);
    }
  }
});
test('it is on their left, before them, and behind them on the page where their left is turned up it', () => {
  const behind = ways.map(facing => LightHeld.by({ facing, gone: 0, pace: 0 }).off[1] < 0);
  expect(behind).toEqual([true, true, false, false, false, false, true, true]);
  const { at, up } = ArenaFlames.held({ at: [10, 20], facing: Math.PI / 2, gone: 0, pace: 0 });
  expect(at[0]).toBeGreaterThan(10.1);
  expect(up).toBeGreaterThan(0.6);
  expect(up).toBeLessThan(0.95);
});
test('it goes with the swing of that arm, and never far', () => {
  const along = Array.from({ length: 12 }, (_, i) => LightHeld.by({ facing: 0, gone: i / 12, pace: 1 }).off[0]);
  const swing = Math.max(...along) - Math.min(...along);
  expect(swing).toBeGreaterThan(0.01);
  expect(swing).toBeLessThan(0.15);
});
test('it stays in the hand of whoever is brought up by a stop, or turned about', () => {
  const { hand, end } = Bones.still.arms[0], grip = Space.between(hand, end, 0.55), by = new Carriage();
  const poses = new Poses(), played = new PersonPlayed(poses, 'easy free empty empty');
  let x = 0, seconds = 0, most = 0;
  const on = (many: number, way: number): void => {
    for (let i = 0; i < many; i++) {
      const facing = way < 0 ? Math.PI : 0,
        body = { of: '', facing, gone: 0, pace: Math.abs(way), light: true, borne: by };
      by.on(body, [x += way * 0.11, 0], seconds += 1 / 60);
      const [a, b, t] = played.pose(body, 0, by), [one, other] = [a, b].map(row =>
        Bones.moved(poses.rows.subarray(row * Bones.wide, (row + 1) * Bones.wide), Bone.hand, grip)) as [V, V];
      const [ahead, right, up] = Space.between(one, other, t).map(n => n / 100) as [number, number, number];
      const c = Math.cos(by.facing), s = Math.sin(by.facing), { off } = LightHeld.by(body);
      most = Math.max(most, Math.hypot(off[0] - (c * ahead - s * right + by.leans[0] * up),
        off[1] - (s * ahead + c * right + by.leans[1] * up)));
    }
  };
  for (const [many, way] of [[30, 1], [12, -1], [20, 1], [40, 0], [5, 1], [30, 0]] as const) { on(many, way); }
  expect(by.stops).toBeUndefined();
  expect(most).toBeLessThan(0.04);
});
