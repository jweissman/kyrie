import type { Point } from 'kyr-cartographer';
import type { ArenaGround } from '../arena-ground';

// A body on a floor: where it is, how fast it goes, in squares a second, and how wide it is from its middle.
export interface Mover { at: Point; going: Point; wide: number }

// How a body goes among others (DR-718). Of some ways on from where it is, each a little aside or slower, it takes that
// which best brings it where it would be and meets nobody in the next moments; and it is never let any nearer to
// another than both are wide, whatever it would do. So nobody goes through anybody.
export class FolkSteps {
  // Aside from the straight way, to the right first, as all of them do, so that two who meet go by each other.
  private static readonly aside = [0, 0.3, -0.34, 0.65, -0.7, 1.05, -1.15, 1.6, -1.7] as const;
  // How many seconds ahead they look, and how near they care to come over what they must.
  private static readonly looks = 1.5;
  private static readonly room = 0.16;
  constructor(private readonly ground: ArenaGround) {}
  // How it would go: the way and the pace of it, by the others about.
  wants(me: Mover, wish: Point, others: readonly Mover[]): Point {
    const pace = Math.hypot(...wish as [number, number]), near = others.filter(o => FolkSteps.near(me, o));
    if (!near.length && this.open(me, wish)) { return wish; }
    let best: Point = [0, 0], least = this.costs(me, [0, 0], near) + (pace ? 1.1 : 0);
    // One who stands goes out of the way of whoever comes at them, and no further.
    const on = pace ? Math.atan2(wish[1], wish[0]) : FolkSteps.away(me, near);
    if (!pace && least < 0.2) { return best; }
    for (const by of pace ? [1, 0.5] : [1]) {
      for (const turn of FolkSteps.aside) {
        const go: Point = [Math.cos(on + turn) * (pace || 1.3) * by, Math.sin(on + turn) * (pace || 1.3) * by];
        const cost = Math.abs(turn) * 0.42 + (1 - by) * 0.7 + (pace ? 0 : 0.5) + this.costs(me, go, near)
          + (this.open(me, go) ? 0 : 2.5);
        if (cost < least) { [best, least] = [go, cost]; }
      }
    }
    return best;
  }
  private static near(me: Mover, { at, wide }: Mover): boolean {
    return Math.hypot(at[0] - me.at[0], at[1] - me.at[1]) < 4.2 + wide;
  }
  private static away(me: Mover, near: readonly Mover[]): number {
    const far = (o: Mover): number => Math.hypot(o.at[0] - me.at[0], o.at[1] - me.at[1]);
    const o = near.reduce((a, b) => far(b) < far(a) ? b : a, near[0] ?? me), [dx, dy] = o.going;
    const side = dx * (me.at[1] - o.at[1]) - dy * (me.at[0] - o.at[0]) < 0 ? -1 : 1;
    return Math.atan2(dx * side, -dy * side);
  }
  private open({ at, wide }: Mover, [dx, dy]: Point): boolean {
    const there: Point = [at[0] + dx * 0.4, at[1] + dy * 0.4], [x, y] = this.ground.off(there, wide);
    return Math.hypot(x - there[0], y - there[1]) < 0.05;
  }
  // How ill it is to go so: more the sooner they would touch, and a little where they would all but.
  private costs(me: Mover, go: Point, near: readonly Mover[]): number {
    return near.reduce((sum, o) => {
      const [x, y] = [o.at[0] - me.at[0], o.at[1] - me.at[1]], [u, v] = [go[0] - o.going[0], go[1] - o.going[1]];
      const fast = u * u + v * v, when = fast < 1e-4 ? 0
        : Math.max(0, Math.min(FolkSteps.looks, (x * u + y * v) / fast));
      const apart = Math.hypot(x - u * when, y - v * when) - me.wide - o.wide, { room, looks } = FolkSteps;
      if (apart >= room) { return sum; }
      const now = Math.hypot(x, y) - me.wide - o.wide;
      // Those who are as near already, and come no nearer, are no reason to go anywhere else.
      if (apart > now - 0.02) { return sum; }
      return sum + (apart < 0 ? 3.2 : 1.2 * (1 - apart / room)) * (1.15 - when / looks);
    }, 0);
  }
  // Where it is after so much of a second of going so. It stays where it is rather than touch anybody.
  moves(me: Mover, seconds: number, others: readonly Mover[]): Point {
    const [x, y] = this.ground.off([me.at[0] + me.going[0] * seconds, me.at[1] + me.going[1] * seconds], me.wide);
    const free = others.every(({ at, wide }) => {
      const far = Math.hypot(at[0] - x, at[1] - y), was = Math.hypot(at[0] - me.at[0], at[1] - me.at[1]);
      return far >= Math.min(wide + me.wide, was);
    });
    return free ? [x, y] : me.at;
  }
}
