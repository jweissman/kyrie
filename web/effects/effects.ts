import { EffectPainter } from './effect-painter';
import { type Cell, EffectPlan } from './effect-plan';
import { FireLight } from './fire-light';
import type { Surface } from './pool-painter';
import type { Blocks } from './blocks';
import type { Box, Effect, Point, View } from './effect-types';
import { substances } from './substances';

// Effects drawn on a canvas (DR-688). Once a frame it is told what is seen and when (see); the canvas then takes their
// light on its floor (light), and themselves, those behind somebody before those in front (draw). Each picture is a
// function of its key and the time. still: for whoever asks for less motion, one moment of each and no other.
// blocks: what stands in the way of their light.
export class Effects {
  private static readonly moment = 7.3;
  private painter?: EffectPainter;
  private view?: View;
  private places = new Map<Cell, Box>();
  private waters = new Map<Surface, Box>();
  private lit?: Box;
  constructor(private readonly how: { still?: boolean; blocks?: Blocks } = {}) {}
  static reach(effect: Effect): Box { return EffectPlan.reach(effect); }
  // walkers: where whoever walks there stands, in squares. surfaces: the still water there.
  see(view: View, seconds: number, effects: readonly Effect[],
    { walkers = [], surfaces = [] }: { walkers?: readonly Point[]; surfaces?: readonly Surface[] } = {}): void {
    const at = this.how.still ? Effects.moment : seconds;
    const cells = EffectPlan.cells(effects, view, at), lights = EffectPlan.lights(effects, view, at);
    [this.view, this.places, this.waters, this.lit] = [view, new Map(), new Map(), undefined];
    if (!cells.length && !lights.length && !surfaces.length) { return; }
    this.painter ??= new EffectPainter(new FireLight(this.how.blocks));
    if (!this.painter.able) { return; }
    const { places, lit } = this.painter.paint(cells, lights, { view, walkers, surfaces });
    // In the order they were given, and not in that of the sheet.
    this.places = new Map(cells.map(c => [c, places.get(c)!]));
    this.waters = new Map(surfaces.map(s => [s, places.get(s)!]));
    if (lights.length) { this.lit = lit; }
  }
  // Whether another frame is wanted.
  get moving(): boolean { return !this.how.still && (this.places.size > 0 || !!this.lit || this.waters.size > 0); }
  // The picture of a pool's surface, where it is to be laid.
  water(on: CanvasRenderingContext2D, surface: Surface, to: Box): void {
    const from = this.waters.get(surface);
    if (from) { on.drawImage(this.painter!.taken, ...from, ...to); }
  }
  light(on: CanvasRenderingContext2D): void {
    const { lit, view } = this;
    if (!lit || !view) { return; }
    this.laid(on, 'color-dodge', () => { on.drawImage(this.painter!.taken, ...lit, 0, 0, view.wide, view.tall); });
  }
  draw(on: CanvasRenderingContext2D, which: (effect: Effect) => boolean = () => true): void {
    this.laid(on, 'source-over', () => {
      for (const [{ of, on: [l, t, r, b] }, from] of this.places) {
        if (!which(of) || substances[of.substance]!.lies) { continue; }
        on.drawImage(this.painter!.taken, ...from, l, t, r - l, b - t);
      }
    });
  }
  // What lies on the floor, over the shadows there and under whoever walks: it laps the feet of what stands in it.
  low(on: CanvasRenderingContext2D): void {
    const { view, how: { blocks } } = this;
    const lie = [...this.places].filter(([{ of }]) => substances[of.substance]!.lies);
    if (!lie.length || !view) { return; }
    this.laid(on, 'source-over', () => {
      on.beginPath(); on.rect(0, 0, view.wide, view.tall);
      const { x, y, scale, wide, tall } = view, within = [-x, -y, wide - x, tall - y].map(n => n / scale);
      blocks?.traced(on, [x, y, scale], within as unknown as Box, 0.35);
      on.clip('evenodd');
      for (const [{ on: [l, t, r, b] }, from] of lie) {
        on.drawImage(this.painter!.taken, ...from, l, t, r - l, b - t);
      }
    });
  }
  private laid(on: CanvasRenderingContext2D, how: GlobalCompositeOperation, draw: () => void): void {
    on.save();
    on.setTransform(1, 0, 0, 1, 0, 0);
    [on.globalAlpha, on.globalCompositeOperation] = [1, how];
    draw();
    on.restore();
  }
}
