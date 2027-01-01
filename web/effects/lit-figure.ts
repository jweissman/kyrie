import { Blocks } from './blocks';
import type { Effect, Point } from './effect-types';
import { FireLight, type Lit } from './fire-light';

// Whoever stands there, drawn at a point of a canvas, so many of its points to a square.
export type Drawn = (on: CanvasRenderingContext2D, at: Point, unit: number) => void;
// Where they stand: at, in squares of the floor; put, on the canvas; unit, the canvas's points to a square; and when.
// sunk: how far down in water they are, in squares.
export interface Stood { at: Point; put: Point; unit: number; seconds: number; sunk?: number }
// How they are drawn, and what burns about them.
interface By { draw: Drawn; fires: readonly Effect[] }
interface Shadow { way: Point; long: number; dark: number }

// Somebody in the light of the place where they stand (DR-690): darker where the floor is in shade, warm on the side
// that a fire is; with the sun's shadow falling as the painted ones do, and one away from each near fire, wavering as
// it does. Their shadows are their own outline laid along the floor, dark at the feet and fainter and softer further.
export class LitFigure {
  // How the sun's shadows go, for each square that a thing is high, and how dark they are, as the floors are painted
  // (kyr-cartographer's relief, shade.ts).
  static readonly sun: Point = [0.62, 1];
  private static readonly dark = 0.42;
  // How far from their feet a shadow may go, in squares.
  static readonly reach = 3.8;
  // The square they are drawn in, in squares of the floor, and where their feet are in it; and how tall they are.
  private static readonly wide = 2.4;
  private static readonly feet: Point = [1.2, 1.9];
  private static readonly tall = 1.42;
  // How finely a soft shadow is kept, in points to a square.
  private static readonly soft = 9;
  private readonly picture = LitFigure.canvas();
  private readonly sharp = LitFigure.canvas();
  private readonly blurred = LitFigure.canvas();
  private readonly light: FireLight;
  constructor(private readonly blocks: Blocks) { this.light = new FireLight(blocks); }
  private static canvas(): CanvasRenderingContext2D { return document.createElement('canvas').getContext('2d')!; }
  // How far they are in the shade of something between them and the sun, from 0 to 1, by a few points about their feet.
  shaded([x, y]: Point): number {
    const spots: Point[] = [[0, 0], [0.25, 0], [-0.25, 0], [0, 0.18], [0, -0.18]], { sun: [sx, sy] } = LitFigure;
    const dark = spots.filter(([a, b]) => !this.blocks.clear([x + a, y + b], [x + a - sx * 1.6, y + b - sy * 1.6]));
    return dark.length / spots.length;
  }
  shadows(on: CanvasRenderingContext2D, stood: Stood, { draw, fires }: By): void {
    const { sun: [sx, sy], dark, tall, reach } = LitFigure, long = Math.hypot(sx, sy);
    const light = 1 - this.shaded(stood.at);
    const all: Shadow[] = [{ way: [sx / long, sy / long], long: tall * long, dark: dark * (0.15 + 0.85 * light) }];
    // The nearest three fires: more shadows than that are none.
    for (const { from: [x, y], far, strong } of this.near(stood, fires).slice(0, 3)) {
      all.push({ way: [-x, -y], long: Math.min(reach, 1.3 + 0.42 * far), dark: 0.55 * Math.min(1, 1.4 * strong) });
    }
    this.outline(stood.unit, draw);
    on.save();
    for (const s of all) { this.shadow(on, stood, s); }
    on.restore();
  }
  figure(on: CanvasRenderingContext2D, stood: Stood, { draw, fires }: By): void {
    const { wide, feet } = LitFigure, { put: [x, y], unit, at } = stood;
    const side = Math.ceil(wide * unit), p = this.picture;
    // Its corner on a whole point of the canvas, so that they are as sharp as if drawn there.
    const [fx, fy] = [Math.round(feet[0] * unit), Math.round(feet[1] * unit)];
    const [left, top] = [Math.floor(x), Math.floor(y)];
    LitFigure.cleared(p, side);
    draw(p, [fx + x - left, fy + y - top], unit);
    p.globalCompositeOperation = 'source-atop';
    const near = this.near(stood, fires), lit = Math.min(1, near.reduce((n, l) => n + l.strong, 0));
    p.fillStyle = `rgba(16, 17, 30, ${Math.max(0, 0.16 + 0.24 * this.shaded(at) - 0.3 * lit)})`;
    p.fillRect(0, 0, side, side);
    for (const l of near) { LitFigure.warmed(p, l, unit); }
    this.stood(on, [left - fx, top - fy], { line: fy, down: Math.round((stood.sunk ?? 0) * unit) });
  }
  // Their picture on the floor; or so far down in water, where what is under it is seen but dimly. line: their feet's.
  private stood(on: CanvasRenderingContext2D, [x, y]: Point, { line, down }: { line: number; down: number }): void {
    const { canvas } = this.picture, { width } = canvas, over = line - down;
    if (!down) { on.drawImage(canvas, x, y); return; }
    on.drawImage(canvas, 0, 0, width, over, x, y + down, width, over);
    on.save();
    on.globalAlpha = 0.3;
    on.drawImage(canvas, 0, over, width, canvas.height - over, x, y + down + over, width, canvas.height - over);
    on.restore();
  }
  private near({ at, seconds }: Stood, fires: readonly Effect[]): Lit[] {
    return this.light.at(at, fires, seconds).sort((a, b) => b.strong - a.strong);
  }
  private static cleared(p: CanvasRenderingContext2D, side: number): void {
    if (p.canvas.width !== side) { [p.canvas.width, p.canvas.height] = [side, side]; }
    p.globalCompositeOperation = 'source-over';
    p.clearRect(0, 0, side, side);
  }
  // Warm from the side that a fire is, over the breast and shoulder, and gone by the other.
  private static warmed(p: CanvasRenderingContext2D, { from: [x, y], strong, colour }: Lit, unit: number): void {
    const { feet, wide } = LitFigure, [cx, cy] = [feet[0] * unit, (feet[1] - 0.75) * unit], r = 0.5 * unit;
    const across = p.createLinearGradient(cx + x * r, cy + y * r, cx - x * r, cy - y * r), side = wide * unit;
    for (const [i, a] of [0.55, 0.18, 0].entries()) {
      across.addColorStop(i / 2, `rgba(${colour.join()}, ${a * strong})`);
    }
    p.fillStyle = across;
    p.fillRect(0, 0, side, side);
  }
  // Their outline in black, twice: as sharp as they are, for what is near their feet; and coarse, which when it is
  // drawn large is soft, for the rest.
  private outline(unit: number, draw: Drawn): void {
    LitFigure.black(this.sharp, unit, [0.9, 0.35, 0], draw);
    LitFigure.black(this.blurred, Math.min(LitFigure.soft, unit), [0.1, 0.6, 0.22], draw);
  }
  // stops: how dark it is at the feet, at the middle and at the head.
  private static black(p: CanvasRenderingContext2D, unit: number, stops: readonly number[], draw: Drawn): void {
    const { wide, feet, tall } = LitFigure, side = Math.ceil(wide * unit);
    LitFigure.cleared(p, side);
    draw(p, [feet[0] * unit, feet[1] * unit], unit);
    const up = p.createLinearGradient(0, feet[1] * unit, 0, (feet[1] - tall) * unit);
    for (const [i, a] of stops.entries()) { up.addColorStop(i / 2, `rgba(8, 7, 14, ${a})`); }
    p.globalCompositeOperation = 'source-in';
    p.fillStyle = up;
    p.fillRect(0, 0, side, side);
  }
  // The outline laid along the floor: what is up in it goes the shadow's way, and what is across, across that.
  private shadow(on: CanvasRenderingContext2D, { put: [x, y], unit }: Stood, shadow: Shadow): void {
    const { way: [wx, wy], long, dark } = shadow, { feet, tall } = LitFigure, far = long / tall;
    on.globalAlpha = Math.max(0, Math.min(1, dark));
    on.setTransform(-wy * unit, wx * unit, -wx * far * unit, -wy * far * unit, x, y);
    for (const [p, at] of [[this.sharp, unit], [this.blurred, Math.min(LitFigure.soft, unit)]] as const) {
      on.drawImage(p.canvas, -feet[0], -feet[1], p.canvas.width / at, p.canvas.height / at);
    }
  }
}
