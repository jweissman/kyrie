import { describe, expect, test } from 'bun:test';
import { Runs } from 'kyr-cartographer';
import { ArenaGait } from '../../web/arenas/arena-gait';
import { ArenaGround } from '../../web/arenas/arena-ground';
import { ArenaWalk } from '../../web/arenas/arena-walk';

// Somebody walking about an arena (OR-14119): along walls and round pillars, never through or stuck, and the same walk
// from the same presses. A floor of 20 squares by 12, its walls a square thick, with a round pillar in the middle.
class Floor {
  static readonly fine = 8;
  static stopped(x: number, y: number): boolean {
    return x < 1 || y < 1 || x > 19 || y > 11 || Math.hypot(x - 10, y - 6) < 1.7;
  }
  static of(): ArenaGround {
    const { fine } = this, grid = new Uint8Array(20 * 12 * fine * fine)
      .map((_, s) => this.stopped((s % (20 * fine) + 0.5) / fine, (Math.floor(s / 20 / fine) + 0.5) / fine) ? 1 : 0);
    return new ArenaGround({ wide: 20, tall: 12, fine, step: Runs.of(grid) });
  }
  static clear({ at: [x, y] }: ArenaWalk): boolean {
    return x > 1.4 && y > 1.4 && x < 18.6 && y < 10.6 && Math.hypot(x - 10, y - 6) > 1.7 + 0.35;
  }
}

describe('somebody walking about an arena', () => {
  test('slides along a wall walked at slantwise, and round a pillar walked into', () => {
    const walk = new ArenaWalk(Floor.of(), [3, 2]);
    walk.head([1, -1]);
    for (let i = 0; i < 30; i++) { walk.tick(); expect(Floor.clear(walk)).toBe(true); }
    expect(walk.at[0]).toBeGreaterThan(6);
    const round = new ArenaWalk(Floor.of(), [5, 5.6]);
    round.head([1, 0]);
    for (let i = 0; i < 105; i++) { round.tick(); expect(Floor.clear(round)).toBe(true); }
    expect(round.at[0]).toBeGreaterThan(13);
  });
  test('walks to a place pressed on, round what stands between, and stops there', () => {
    const walk = new ArenaWalk(Floor.of(), [5, 6]), goal = walk.to([15, 6])!;
    for (let i = 0; i < 120 && walk.moving; i++) { walk.tick(); expect(Floor.clear(walk)).toBe(true); }
    expect([walk.moving, Math.hypot(walk.at[0] - goal[0], walk.at[1] - goal[1]) < 0.2]).toEqual([false, true]);
    expect(walk.to([15, 40])).toBeUndefined();
  });
  test('sets each foot down at a jog on one spot, and leaves it there until it lifts', () => {
    const gait = ArenaGait.of(1), spots = new Set<string>();
    let least = Infinity, most = -Infinity;
    for (let gone = 0; gone < 3; gone += 0.002) {
      for (const left of [true, false]) {
        const { ahead, up } = ArenaGait.foot(gone, gait, left);
        if (!up) { spots.add(`${left} ${Math.floor(gone + (left ? 0.5 : 0))}`); }
        if (!up) { [least, most] = [Math.min(least, ahead), Math.max(most, ahead)]; }
      }
    }
    // Two feet, three double steps; each carried over just as far as the body goes.
    expect(spots.size).toBe(6);
    expect(Math.abs(gait.down * gait.whole - gait.carried)).toBeLessThan(0.01);
    expect(most - least).toBeLessThan(0.45);
  });
  test('the same presses walk the same walk, however the frames fall', () => {
    const [a, b] = [new ArenaWalk(Floor.of(), [5, 6]), new ArenaWalk(Floor.of(), [5, 6])];
    for (const w of [a, b]) { w.to([15, 7]); }
    for (let i = 0; i < 40; i++) { a.on(50); }
    for (let i = 0; i < 250; i++) { b.on(8); }
    expect(a.at.map(n => n.toFixed(6))).toEqual(b.at.map(n => n.toFixed(6)));
  });
});
