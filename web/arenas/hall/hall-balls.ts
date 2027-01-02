import type { Point } from 'kyr-cartographer';
import type { Happening } from '../../../src/survival/hall-types';
import { Fireball, type Thrown } from '../../effects/spells/fireball';
import { FireBurst } from '../../effects/spells/fire-burst';
import type { High } from '../../effects/spells/over-ground';
import { FireParts, type Held, type Shown } from '../../effects/spells/fire-parts';
import { ArenaFigure } from '../arena-figure';
import type { Ring } from '../arena-painter';
import { Deeds } from '../figure/deeds';

// One ball of fire: how many milliseconds since it was first gathered; and once it is thrown, from where and where to,
// and when it bursts. ball: its number, as the rules have it.
interface Ball { id: number; since: number; ball?: number; thrown?: Omit<Thrown, 'key' | 'held'> & { lands: number } }

// The balls of fire of a run (HallFireball), from the hand to the last ember, as the page carries them by the frame
// between what the rules say of them.
export class HallBalls {
  // How long the whole of a casting takes, of which the gathering is the first part, in seconds.
  static readonly casts = 1.25;
  private static readonly gathers = Fireball.times.gathers;
  // How far through a casting an arm may come before the ball is thrown: it is held there, drawn back.
  private static readonly drawn = 0.42;
  all: Ball[] = [];
  private many = 0;
  // How high the floor is, where it is not all of one height.
  high?: High | undefined;
  clear(): void { this.all = []; }
  told(r: Happening): void {
    if (r.kind === 'gathers') { this.all.push({ id: ++this.many, since: 0 }); }
    if (r.kind === 'hurls') {
      // The one that was gathered, or another that leaves with it, or goes on from where one burst.
      const { at, up } = HallBalls.hand(r.at, Math.atan2(r.to[1] - r.at[1], r.to[0] - r.at[0]), HallBalls.leaves);
      let one = this.all.find(b => !b.thrown);
      if (!one) { this.all.push(one = { id: ++this.many, since: 0 }); }
      one.since = HallBalls.gathers * 1000;
      one.ball = r.ball;
      one.thrown = { from: at, up, to: r.to, far: r.far, lands: HallBalls.gathers + r.lasts };
    }
    const one = r.kind === 'bursts' && !r.of ? this.all.find(b => b.ball === r.ball) : undefined;
    if (one?.thrown) { one.since = Math.max(one.since, one.thrown.lands * 1000); }
  }
  on(ms: number): void {
    const over = FireBurst.times.scorch;
    for (const ball of this.all) { ball.since += ms; }
    this.all = this.all.filter(({ since, thrown }) => !thrown || since / 1000 < thrown.lands + over);
  }
  private static readonly leaves = HallBalls.gathers / HallBalls.casts;
  // Where the hand that casts is, of somebody at a place who faces one way, so far through it.
  private static hand([x, y]: Point, facing: number, part: number): Held {
    const [right, before, high] = Deeds.hand(part), { tall } = ArenaFigure;
    const [c, s] = [Math.cos(facing), Math.sin(facing)];
    return { at: [x + (c * before - s * right) * tall, y + (s * before + c * right) * tall], up: high * tall + 0.12 };
  }
  // The same as the ball is gathered, so far through that.
  private static drawing(at: Point, facing: number, part: number): Held {
    return HallBalls.hand(at, facing, Math.min(HallBalls.drawn, part * HallBalls.gathers / HallBalls.casts));
  }
  // How far through casting one whoever plays is now, from 0 to 1, and nothing where they are not.
  get casts(): number {
    const last = this.all.at(-1), part = last ? last.since / 1000 / HallBalls.casts : 1;
    if (!last || part >= 1 && last.thrown) { return 0; }
    return Math.max(0.001, last.thrown ? part : Math.min(HallBalls.drawn, part));
  }
  // All that is seen of them, by where whoever plays is, and faces.
  shown(at: Point, facing: number, still: boolean): Shown {
    const out: Shown[] = [];
    for (const { id, since, thrown } of this.all) {
      const t = since / 1000, { gathers } = HallBalls;
      const one: Thrown = thrown ? { key: `ball/${id}`, ...thrown, high: this.high }
        : { key: `ball/${id}`, from: at, up: 1, to: at, far: 1, held: HallBalls.drawing.bind(HallBalls, at, facing) };
      const now = thrown ? t : Math.min(t, gathers * 0.999);
      out.push(still ? Fireball.still(one, now) : Fireball.at(one, now));
    }
    return FireParts.all(out);
  }
  // For a painter without effects: a ring on the floor where one shall burst, and as it does.
  rings(): Ring[] {
    return this.all.flatMap(({ since, thrown }) => thrown && since / 1000 < thrown.lands + 0.5
      ? [{ at: thrown.to, wide: thrown.far, part: 1, thick: since / 1000 < thrown.lands ? 1 : 3 }] : []);
  }
}
