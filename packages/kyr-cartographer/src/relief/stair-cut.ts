import type { Box, Point, Side } from '../plan-types';
import { StairShape, type Struck } from '../stair-shape';
import type { Brush, Colour } from './brush';
import { Dice } from './dice';
import { Grain } from './grain';
import { Surface } from './surface';

// How a stair down is seen: lit, whether something burns at its foot; walled, whether it goes down between walls that
// stand already, and has no rim.
interface Look { floor: Colour; lit?: boolean | undefined; walled?: boolean }

// A stair that goes down through a floor, painted as the true hole that it is: each point of it is what the eye comes
// to there, going down past the rim and to the north as it sees all things, and in a little toward the middle. So its
// far wall stands over the steps, which go in under the near edge of the floor, each with its face and its tread.
export class StairCut {
  // How much nearer to one another its sides are for each square that they are down.
  private static readonly narrows = 0.11;
  // How wide the stones of its rim are, and how high they stand.
  private static readonly rim = 0.2;
  private static readonly high = 0.1;
  private static readonly four = [[0.25, 0.25], [0.75, 0.25], [0.25, 0.75], [0.75, 0.75]] as const;
  private readonly tones: readonly number[];
  private readonly open: Box;
  constructor(private readonly on: Brush, private readonly shape: StairShape, private readonly look: Look) {
    const dice = new Dice(shape.at[0] * 31 + shape.at[1] * 977);
    this.tones = Array.from({ length: 97 }, () => dice.between(0.86, 1.12));
    this.open = shape.at;
  }
  paint(): void {
    this.cut();
    if (!this.look.walled) { this.rim(); }
  }
  private cut(): void {
    const { on, on: { from: { unit, left, top }, wide, tall }, open: [l, t, w, h] } = this;
    const [a, b, c, d] = [(l - left) * unit, (t - top) * unit, (l + w - left) * unit, (t + h - top) * unit]
      .map(Math.round) as [number, number, number, number];
    // Each point of it is the middle of four.
    for (let y = Math.max(0, b); y < Math.min(tall, d); y++) {
      for (let x = Math.max(0, a); x < Math.min(wide, c); x++) {
        const p = (y * wide + x) * 4;
        on.paint.fill(0, p, p + 3);
        for (const [u, v] of StairCut.four) {
          const at: Point = [(x + u) / unit + left, (y + v) / unit + top];
          for (const [i, n] of this.coloured(at, this.struck(at), [x, y]).entries()) { on.paint[p + i]! += n / 4; }
        }
        on.paint[p + 3] = 1; on.high[y * wide + x] = 0; on.glow[y * wide + x] = 0;
      }
    }
  }
  // What the eye comes to at a point of the floor's own height.
  private struck([x, y]: Point): Struck {
    const { shape, open: [l, t, w, h] } = this, { narrows } = StairCut, each = 0.34 / this.on.unit;
    const [mx, my] = [l + w / 2, t + h / 2];
    let last = shape.step([x, y]);
    for (let deep = 0; ; deep += each) {
      const by = 1 + narrows * deep, at: Point = [mx + (x - mx) * by, my + (y - my) * by - deep / Surface.rise];
      const out: Side | undefined = at[1] < t ? 3 : at[0] < l ? 2 : at[0] > l + w ? 0 : at[1] > t + h ? 1 : undefined;
      if (out !== undefined) { return { of: 'wall', way: out, at: [out % 2 ? at[0] : at[1], deep], deep, step: last }; }
      const step = shape.step(at), foot = shape.off(step);
      if (deep < foot) { last = step; continue; }
      const across = shape.side % 2 ? at[0] : at[1];
      // It has come in under the edge of a step that is higher than the one it was over: that is its face.
      return step < last && deep > foot + each * 1.5
        ? { of: 'riser', way: shape.side, at: [across, deep - foot], deep, step }
        : { of: 'tread', way: 'up', at: [across, shape.along(at) * shape.steps - step], deep, step };
    }
  }
  private coloured([x]: Point, { of, way, at: [a, b], deep, step }: Struck, [i, j]: Point): Colour {
    const { look: { floor, lit }, shape, on: { unit } } = this, grain = Grain.of(unit / 7, 3).point(i, j) - 0.5;
    const far = deep / shape.rise, fine = Grain.of(Math.max(1.5, unit / 22), 5).point(i, j) - 0.5;
    let light = 1;
    if (of === 'tread') {
      // Two stones or three to a step, no joint over another; each is worn pale along the edge that one steps over, and
      // dark in the corner where the next begins.
      const wide = 1.1 + 0.25 * (step % 3), part = a / wide + step * 0.37, cell = Math.floor(part);
      const joint = Math.min(part - cell, 1 - part + cell) * wide;
      light = 1.1 * this.tone(cell * 7 + step * 13) * (joint < 0.018 ? 0.62 : 1);
      light *= b > 0.86 ? 1.2 : 0.66 + 0.34 * Math.min(1, b / 0.34);
    } else if (of === 'riser') {
      light = 0.5 * this.tone(Math.floor(a / 1.3) + step * 5) * (b > 0.02 ? 1 : 0.8);
    } else {
      // Its walls, in courses.
      const tall = 0.34, row = Math.floor(b / tall), part = a / 0.82 + row * 0.5, cell = Math.floor(part);
      const joint = Math.min((part - cell) * 0.82, (1 - part + cell) * 0.82, b - row * tall, (row + 1) * tall - b);
      light = (way === 3 ? 0.82 : 0.58) * this.tone(cell * 3 + row * 11);
      light *= joint < 0.018 ? 0.55 : joint < 0.04 ? 0.9 : 1;
      // In the corner that it makes with a step it is darker; and so it is close under the rim.
      light *= 0.72 + 0.28 * Math.min(1, b / 0.12);
    }
    light *= 1 + 0.24 * grain + 0.14 * fine;
    // The near edge of the floor, and its sides, keep the light off what is close under them.
    const [l, , w] = shape.at, near = Math.min(x - l, l + w - x);
    const shut = 1 - 0.3 * Math.exp(-near / 0.16) * Math.min(1, deep * 3);
    light *= shut * (1 - 0.8 * Math.min(1, far) ** 0.85);
    const warm = lit ? Math.max(0, far - 0.3) ** 1.3 * (of === 'riser' ? 0.35 : of === 'wall' ? 0.8 : 1) * (0.8 + 0.5 * grain) : 0;
    return [floor[0] * light + 196 * warm, floor[1] * light + 104 * warm, floor[2] * light + 38 * warm];
  }
  private tone(n: number): number { return this.tones[(n % 97 + 97) % 97]!; }
  private toned(by: number): Colour {
    const [r, g, b] = this.look.floor;
    return [r * by, g * by, b * by];
  }
  // Long stones about three sides of it, which stand a little out of the floor, and none where one goes on to it.
  private rim(): void {
    const { shape: { at: [x, y, w, h], side }, tones } = this, { rim, high } = StairCut;
    const back = (side + 2) % 4, up = high * Surface.rise;
    const runs: readonly (readonly [Side, Box])[] = [[3, [x - rim, y - rim, w + 2 * rim, rim]],
      [2, [x - rim, y, rim, h]],
      [0, [x + w, y, rim, h]], [1, [x - rim, y + h, w + 2 * rim, rim]]];
    for (const [of, [l, t, a, b]] of runs) {
      if (of === back) { continue; }
      const wide = a > b, n = Math.max(1, Math.round((wide ? a : b) / 1.25));
      // Its shade on the floor, the face of it that looks to the eye, and then its top.
      this.on.box([l + 0.05, t, a + 0.06, b + 0.1], { colour: [8, 8, 10], dark: 0.34 }, 0.06);
      this.on.box([l, t + b - up, a, up], { colour: this.toned(0.6) }, 0.02);
      for (let i = 0; i < n; i++) {
        const light = 1.3 * tones[(i * 5 + of * 17) % 97]!, box: Box = wide ? [l + a * i / n, t - up, a / n, b]
          : [l, t - up + b * i / n, a, b / n];
        this.on.box(box, { colour: this.toned(light * 0.66) }, 0.03);
        this.on.box([box[0] + 0.014, box[1] + 0.014, box[2] - 0.028, box[3] - 0.03],
          { colour: this.toned(light) }, 0.03);
        this.on.box([box[0] + 0.02, box[1] + 0.016, box[2] - 0.04, 0.022], { colour: this.toned(light * 1.16) }, 0);
      }
    }
  }
}
