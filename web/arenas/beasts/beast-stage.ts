import { FigureCrowd, type Sight } from '../figure/figure-crowd';
import { FigureGround } from '../figure/figure-ground';
import type { Model } from './beast-list';
import { BeastCast, type Does } from './beast-cast';

// A part of the page, in its own points, and which of the cast is to be seen there.
export interface Place { n: number; left: number; top: number; wide: number; tall: number }
// What they do, and how often they have; which way they face; how much nearer they are than they fit.
export interface Doing { does: Does; rounds: number; facing: number; near: number; wires: boolean; black: boolean }

// The floor behind the page, and whoever is seen on it, each in a place of their own and as large as that has room for.
export class BeastStage {
  readonly canvas = Object.assign(document.createElement('canvas'), { className: 'beasts-floor' });
  private readonly gl: WebGL2RenderingContext;
  private readonly program: WebGLProgram;
  private readonly ground: FigureGround;
  private kept?: BeastCast;
  constructor() {
    const gl = this.canvas.getContext('webgl2', { antialias: true, alpha: false });
    if (!gl) { throw new Error('This browser has no WebGL'); }
    this.gl = gl;
    this.program = FigureCrowd.asked(gl);
    this.ground = new FigureGround(gl);
  }
  get cast(): BeastCast { return this.kept!; }
  seat(models: readonly Model[]): void {
    this.kept?.free();
    this.kept = new BeastCast(this.gl, this.program, models);
  }
  private fit(points: number): void {
    const { canvas } = this, wide = Math.round(canvas.clientWidth * points),
      tall = Math.round(canvas.clientHeight * points);
    if (canvas.width !== wide || canvas.height !== tall) { Object.assign(canvas, { width: wide, height: tall }); }
  }
  draw(places: readonly Place[], how: Doing): void {
    const { gl, canvas } = this, points = Math.min(2, devicePixelRatio || 1);
    this.fit(points);
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.disable(gl.SCISSOR_TEST);
    gl.depthMask(true);
    gl.clearDepth(1);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    const alone = places.length === 1 && places[0]!;
    this.ground.lay(alone ? this.sight(alone, how, points) : { left: 0, top: 0, unit: 130 * points,
      canvas: [canvas.width, canvas.height], rows: [0, 1] });
    for (const place of places) { this.seen(place, how, [points, !!alone]); }
    gl.disable(gl.SCISSOR_TEST);
  }
  // They go on over the floor, which is looked at where they are, and so stay in the middle of their place.
  private at({ n }: Place, { does, rounds, facing }: Doing): readonly [number, number] {
    const gone = this.cast.gone(n, does, rounds);
    return [Math.cos(facing) * gone, Math.sin(facing) * gone];
  }
  private sight(place: Place, how: Doing, points: number): Sight {
    const { canvas } = this, { tall, wide } = this.cast.room(place.n), [x, y] = this.at(place, how);
    const unit = Math.min(place.wide / (2.1 * wide + 0.1), place.tall / (1.05 * tall + 0.6 * wide + 0.1)) * how.near
      * points;
    const left = x - (place.left + place.wide / 2) * points / unit,
      top = y - tall * 0.5 - this.cast.up(place.n, how.does) - (place.top + place.tall / 2) * points / unit;
    return { left, top, unit, time: performance.now() / 1000, canvas: [canvas.width, canvas.height],
      rows: [y - 12, y + 12] };
  }
  // In a cell of their own nothing of them is seen outside it; one alone has the whole page.
  private seen(place: Place, how: Doing, [points, alone]: readonly [number, boolean]): void {
    const { gl, canvas, cast } = this, { n, left, top, wide, tall } = place;
    if (!alone) { gl.enable(gl.SCISSOR_TEST); }
    gl.scissor(Math.round(left * points), Math.round(canvas.height - (top + tall) * points), Math.round(wide * points),
      Math.round(tall * points));
    cast.draw(this.sight(place, how, points), cast.one(n, [how.does, how.rounds],
      { at: this.at(place, how), facing: how.facing }), how);
  }
}
