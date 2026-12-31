import { EffectPainter } from './effect-painter';
import { type Cell, EffectPlan } from './effect-plan';
import { FireLight } from './fire-light';
import type { Blocks } from './blocks';
import type { Box, Effect, View } from './effect-types';

// Effects drawn on a canvas (DR-688). Once a frame it is told what is seen and when (see); the canvas then takes their
// light on its floor (light), and themselves, those behind somebody before those in front (draw). Each picture is a
// function of its key and the time. still: for whoever asks for less motion, one moment of each and no other.
// blocks: what stands in the way of their light.
export class Effects {
  private static readonly moment = 7.3;
  private painter?: EffectPainter;
  private view?: View;
  private places = new Map<Cell, Box>();
  private lit?: Box;
  constructor(private readonly how: { still?: boolean; blocks?: Blocks } = {}) {}
  static reach(effect: Effect): Box { return EffectPlan.reach(effect); }
  see(view: View, seconds: number, effects: readonly Effect[]): void {
    const at = this.how.still ? Effects.moment : seconds;
    const cells = EffectPlan.cells(effects, view, at), lights = EffectPlan.lights(effects, view, at);
    [this.view, this.places, this.lit] = [view, new Map(), undefined];
    if (!cells.length && !lights.length) { return; }
    this.painter ??= new EffectPainter(new FireLight(this.how.blocks));
    if (!this.painter.able) { return; }
    const { places, lit } = this.painter.paint(cells, lights, view);
    // In the order they were given, and not in that of the sheet.
    this.places = new Map(cells.map(c => [c, places.get(c)!]));
    if (lights.length) { this.lit = lit; }
  }
  // Whether another frame is wanted.
  get moving(): boolean { return !this.how.still && (this.places.size > 0 || !!this.lit); }
  light(on: CanvasRenderingContext2D): void {
    const { lit, view } = this;
    if (!lit || !view) { return; }
    this.laid(on, 'overlay', () => { on.drawImage(this.painter!.taken, ...lit, 0, 0, view.wide, view.tall); });
  }
  draw(on: CanvasRenderingContext2D, which: (effect: Effect) => boolean = () => true): void {
    this.laid(on, 'source-over', () => {
      for (const [{ of, on: [l, t, r, b] }, from] of this.places) {
        if (which(of)) { on.drawImage(this.painter!.taken, ...from, l, t, r - l, b - t); }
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
