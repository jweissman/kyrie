import type { Point } from '../plan-types';
import type { StairShape } from '../stair-shape';
import type { Brush, Colour } from './brush';
import { Dice } from './dice';
import { Surface, type Vertex } from './surface';

// Of a place on it: how far along the stair, how far across it from its left, and how high.
type Place = readonly [along: number, across: number, high: number];

// A stair that goes up off a floor: a body of stone that stands there, its steps between two low walls that go up as
// they do, each with a post at its foot. All of it is faces in the round (Surface), so that it is lit, throws its shade
// and hides whoever is behind it as any other body does.
export class StairUp {
  private static readonly wall = 0.2;
  private static readonly over = 0.42;
  private static readonly post = { wide: 0.3, over: 0.66 } as const;
  private static readonly course = 0.3;
  private readonly body: Surface;
  private readonly dice: Dice;
  private readonly broad: number;
  constructor(private readonly on: Brush, private readonly lies: Brush, private readonly shape: StairShape,
    private readonly floor: Colour) {
    const { at: [x, y, w, h], rise, side } = shape;
    this.body = new Surface(on, [x - 0.1, y - 0.1, w + 0.2, h + 0.2], rise + StairUp.over + 0.5);
    this.dice = new Dice(x * 31 + y * 977);
    this.broad = side % 2 ? w : h;
  }
  // Between walls that stand already it is its steps alone.
  walled(): void { this.treads(0); this.body.finish(); }
  paint(): void {
    const { shape: { at: [x, y, w, h], long, rise }, broad, lies, body } = this, { wall, over, post } = StairUp;
    lies.box([x - 0.12, y - 0.12, w + 0.3, h + 0.3], { colour: [8, 8, 10], dark: 0.42 }, 0.12);
    this.treads(wall);
    for (const [from, to] of [[0, wall], [broad - wall, broad]] as const) {
      const top = (a: number): number => over + a / long * rise;
      // Its two sides, the end of it, and the long stones that cover it, which stand out a little.
      for (const b of [from, to]) { this.laid(a => [a, b], [0, long], top); }
      this.laid(b => [long, b], [from, to], () => rise + over);
      this.covered([from - 0.03, to + 0.03], top);
      const middle = (from + to) / 2, half = post.wide / 2;
      this.post([-0.02, middle - half, post.wide, post.wide], post.over);
    }
    this.laid(b => [long, b], [wall, broad - wall], () => rise);
    body.finish();
  }
  private toned(by: number): Colour { return [this.floor[0] * by, this.floor[1] * by, this.floor[2] * by]; }
  private at([a, b, high]: Place): Vertex {
    const { shape: { at: [x, y, w, h], side } } = this;
    const [px, py] = ([[x + a, y + b], [x + b, y + a], [x + w - a, y + b], [x + b, y + h - a]] as const)[side];
    return this.body.point(px, py, high);
  }
  private face(colour: Colour, places: readonly Place[]): void {
    const [first, ...rest] = places.map(p => this.at(p));
    for (let i = 1; i < rest.length; i++) { this.body.triangle(colour, first!, rest[i - 1]!, rest[i]!); }
  }
  private treads(wall: number): void {
    const { shape: { steps, long, rise }, broad, dice } = this, each = long / steps, up = rise / steps;
    for (let i = 0; i < steps; i++) {
      const [a, high] = [i * each, (i + 1) * up], light = dice.between(1.04, 1.16), cut = broad * dice.between(0.35, 0.65);
      for (const [from, to] of [[wall, cut - 0.012], [cut + 0.012, broad - wall]] as const) {
        const tone = light * dice.between(0.95, 1.05);
        // What is stepped over is worn pale; and it is dark where the next one stands on it.
        for (const [s, e, by] of [[0, 0.14, 1.2], [0.14, 0.8, 1], [0.8, 1, 0.74]] as const) {
          this.face(this.toned(tone * by), [[a + s * each, from, high], [a + e * each, from, high],
            [a + e * each, to, high], [a + s * each, to, high]]);
        }
        this.face(this.toned(tone * 1.12), [[a, from, high - up], [a, to, high - up], [a, to, high], [a, from, high]]);
      }
    }
  }
  // A wall of it in courses, along a line of its foot, so high at each place of that: the joints first, and then every
  // stone as much as there is of it under the top.
  private laid(foot: (far: number) => Point, [from, to]: Point, top: (far: number) => number): void {
    const { course } = StairUp, { dice } = this, high = Math.max(top(from), top(to)), joint = 0.014;
    const place = (far: number, up: number): Place => [...foot(far), up];
    this.face(this.toned(0.84), [place(from, 0), place(to, 0), place(to, top(to)), place(from, top(from))]);
    this.body.before = 0.05;
    for (let row = 0; row * course < high; row++) {
      for (let cell = -1; from + cell * 0.66 < to; cell++) {
        const [l, r] = [Math.max(from, from + (cell + row % 2 / 2) * 0.66 + joint),
          Math.min(to, from + (cell + 1 + row % 2 / 2) * 0.66 - joint)], tone = this.toned(dice.between(1.3, 1.56));
        if (r - l > 0.01) { this.stone([l, r], [row * course + joint, (row + 1) * course - joint], { place, top, tone }); }
      }
    }
    this.body.before = 0;
  }
  private stone([l, r]: Point, [low, high]: Point, { place, top, tone }: { place: (far: number, up: number) => Place;
    top: (far: number) => number; tone: Colour }): void {
    // In slices, each no higher than the top of the wall is there.
    const n = Math.abs(top(l) - top(r)) < 0.01 ? 1 : 6, each = (r - l) / n;
    for (let i = 0; i < n; i++) {
      const [a, b] = [l + i * each, l + (i + 1) * each], [u, v] = [Math.min(high, top(a)), Math.min(high, top(b))];
      if (Math.max(u, v) <= low) { continue; }
      this.face(tone, [place(a, low), place(b, low), place(b, Math.max(low, v)), place(a, Math.max(low, u))]);
    }
  }
  private covered([from, to]: Point, top: (far: number) => number): void {
    const { shape: { long }, dice } = this, n = Math.max(1, Math.round(long / 1.1)), thick = 0.07;
    for (let i = 0; i < n; i++) {
      const [a, b] = [long * i / n + 0.008, long * (i + 1) / n - 0.008], tone = dice.between(1.24, 1.36);
      const [u, v] = [top(a) + thick, top(b) + thick];
      this.face(this.toned(tone), [[a, from, u], [b, from, v], [b, to, v], [a, to, u]]);
      for (const side of [from, to]) {
        this.face(this.toned(tone), [[a, side, u - thick], [b, side, v - thick], [b, side, v], [a, side, u]]);
      }
    }
    this.face(this.toned(1.3), [[long, from, top(long)], [long, to, top(long)], [long, to, top(long) + thick],
      [long, from, top(long) + thick]]);
  }
  // A post, and the stone on its head.
  private post([a, b, long, wide]: readonly [number, number, number, number], high: number): void {
    for (const [out, low, up, tone] of [[0, 0, high, 1.5], [0.045, high, high + 0.09, 1.36]] as const) {
      const [l, r, f, t] = [a - out, a + long + out, b - out, b + wide + out], colour = this.toned(tone);
      const round: readonly Point[] = [[l, f], [r, f], [r, t], [l, t]];
      for (const [i, from] of round.entries()) {
        const to = round[(i + 1) % 4]!;
        this.face(colour, [[...from, low], [...to, low], [...to, up], [...from, up]]);
      }
      this.face(colour, round.map(([x, y]): Place => [x, y, up]));
    }
  }
}
