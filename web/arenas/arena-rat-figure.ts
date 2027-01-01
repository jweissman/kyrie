import type { Point } from 'kyr-cartographer';

// Which way it faces, how far it has run, and whether it is dead.
export interface Scurry { facing: number; gone: number; dead?: boolean }

// A rat as it is drawn on the floor, seen from above and a little from the south: a low long body, a head with its
// ears, and a tail that swings as it runs. A square of the floor is the measure.
export class ArenaRatFigure {
  private static readonly ink = { fur: '#3d3029', back: '#54443a', tail: '#8a6a60', ear: '#7d5c52', eye: '#0d0a09',
    shadow: 'rgba(8, 8, 12, .45)' } as const;
  // How tall and how far across it is, in squares, from its middle.
  static readonly tall = 0.25;
  static readonly wide = 0.5;
  static as(how: Scurry, on: CanvasRenderingContext2D, put: Point, unit: number): void {
    this.draw(on, put, unit, how);
  }
  // A hole in the foot of a wall: dark, and darkest at its middle.
  static hole(on: CanvasRenderingContext2D, [x, y]: Point, unit: number): void {
    on.save();
    on.translate(x, y);
    on.scale(unit, unit);
    for (const [fill, wide, tall] of [['rgba(12, 10, 9, .55)', 0.24, 0.3], ['#0b0908', 0.17, 0.23]] as const) {
      on.beginPath();
      on.ellipse(0, -0.2, wide, tall, 0, Math.PI, 0);
      on.fillStyle = fill;
      on.fill();
    }
    on.restore();
  }
  static draw(on: CanvasRenderingContext2D, [x, y]: Point, unit: number, { facing, gone, dead }: Scurry): void {
    const { ink } = this, step = dead ? 0 : gone * 5, sway = Math.sin(step), lag = Math.sin(step - 0.8);
    const lean = Math.atan2(Math.sin(facing) * 0.72, Math.cos(facing));
    const long = Math.hypot(Math.cos(facing), Math.sin(facing) * 0.72);
    on.save();
    on.translate(x, y);
    on.scale(unit, unit);
    this.round(on, ink.shadow, [0.06, 0.04], [0.27, 0.12, facing * 0.5]);
    this.tail(on, [this.at(facing, -0.2, 0, 0.05), this.at(facing, -0.34, 0.07 * sway, 0.04),
      this.at(facing, -0.5, -0.05 * lag, 0.02)]);
    for (const [ahead, aside, turn] of ArenaRatFigure.feet) {
      this.round(on, ink.ear, this.at(facing, ahead + 0.05 * sway * turn, aside, 0.01), [0.035, 0.025, 0]);
    }
    this.round(on, ink.fur, this.at(facing, -0.05, 0, 0.07), [0.21 * long + 0.02, 0.115, lean]);
    this.round(on, ink.back, this.at(facing, -0.06, 0, 0.1), [0.15 * long, 0.07, lean]);
    this.round(on, ink.fur, this.at(facing, 0.17, 0, 0.07), [0.1 * long + 0.01, 0.07, lean]);
    for (const aside of [0.055, -0.055]) {
      this.round(on, ink.ear, this.at(facing, 0.12, aside, 0.12), [0.033, 0.033, 0]);
    }
    for (const aside of dead ? [] : [0.035, -0.035]) {
      this.round(on, ink.eye, this.at(facing, 0.21, aside, 0.095), [0.013, 0.013, 0]);
    }
    on.restore();
  }
  // A light edge about its body, laid before it is drawn over, for one that is alive; and eyes that shine: each so
  // much, from 0 to 1.
  static edge(on: CanvasRenderingContext2D, [x, y]: Point, unit: number, { facing, shines }:
  { facing: number; shines: number }): void {
    if (!shines) { return; }
    on.save();
    on.translate(x, y);
    on.scale(unit, unit);
    const long = Math.hypot(Math.cos(facing), Math.sin(facing) * 0.72), more = 0.022 + 0.022 * shines;
    const lean = Math.atan2(Math.sin(facing) * 0.72, Math.cos(facing)), ink = shines < 1 ? '#bfa98c' : '#ffe9c2';
    this.round(on, ink, this.at(facing, -0.05, 0, 0.07), [0.21 * long + 0.02 + more, 0.115 + more, lean]);
    this.round(on, ink, this.at(facing, 0.17, 0, 0.07), [0.1 * long + 0.01 + more, 0.07 + more, lean]);
    on.restore();
  }
  static eyes(on: CanvasRenderingContext2D, [x, y]: Point, unit: number, { facing, shines }:
  { facing: number; shines: number }): void {
    if (!shines) { return; }
    on.save();
    on.translate(x, y);
    on.scale(unit, unit);
    for (const aside of [0.045, -0.045]) {
      this.round(on, '#ffd98a', this.at(facing, 0.21, aside, 0.1), [0.014 + 0.02 * shines, 0.014 + 0.02 * shines, 0]);
    }
    on.restore();
  }
  // No more than its line, pale with a dark edge, which is seen over anything.
  static line(on: CanvasRenderingContext2D, [x, y]: Point, unit: number, facing: number): void {
    on.save();
    on.translate(x, y);
    on.scale(unit, unit);
    on.beginPath();
    for (const { from, bends } of ArenaRatFigure.about) {
      on.moveTo(...this.bent(facing, from));
      for (const [c, d, e] of bends) {
        on.bezierCurveTo(...this.bent(facing, c), ...this.bent(facing, d), ...this.bent(facing, e));
      }
    }
    for (const [strokeStyle, lineWidth] of [['rgba(10, 8, 8, .7)', 0.08], ['#f2dcc0', 0.04]] as const) {
      Object.assign(on, { strokeStyle, lineWidth, lineJoin: 'round' });
      on.stroke();
    }
    on.restore();
  }
  private static bent(facing: number, [ahead, aside]: Point): Point { return this.at(facing, ahead, aside, 0.08); }
  // Its line, about its body and along its tail: how far ahead of its middle, and aside, each bend of it is.
  private static readonly about = [
    { from: [0.37, 0], bends: [[[0.26, 0.09], [0.1, 0.13], [-0.08, 0.13]],
      [[-0.27, 0.13], [-0.27, -0.13], [-0.08, -0.13]], [[0.1, -0.13], [0.26, -0.09], [0.37, 0]]] },
    { from: [-0.22, 0], bends: [[[-0.34, 0.06], [-0.42, -0.06], [-0.54, 0]]] },
  ] as const;
  // Its feet: how far ahead, and aside, and which of them go together.
  private static readonly feet = [[0.12, 0.09, 1], [0.12, -0.09, -1], [-0.12, 0.1, -1], [-0.12, -0.1, 1]] as const;
  // So far ahead of its middle, and aside, and off the floor: what runs up and down the page is seen shortened.
  private static at(facing: number, ahead: number, aside: number, up: number): Point {
    const [c, s] = [Math.cos(facing), Math.sin(facing)];
    return [ahead * c - aside * s, (ahead * s + aside * c) * 0.72 - up];
  }
  private static round(on: CanvasRenderingContext2D, fill: string, [x, y]: Point,
    [wide, tall, turn]: readonly [number, number, number]): void {
    on.beginPath();
    on.ellipse(x, y, wide, tall, turn, 0, 7);
    on.fillStyle = fill;
    on.fill();
  }
  private static tail(on: CanvasRenderingContext2D, [from, by, to]: readonly [Point, Point, Point]): void {
    on.beginPath();
    on.moveTo(...from);
    on.quadraticCurveTo(...by, ...to);
    Object.assign(on, { strokeStyle: this.ink.tail, lineWidth: 0.032, lineCap: 'round' });
    on.stroke();
  }
}
