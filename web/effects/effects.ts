import { EffectPainter } from './effect-painter';
import { type Cell, EffectPlan } from './effect-plan';
import type { Box, Effect, View } from './effect-types';

// Effects drawn on a canvas (DR-688). Once a frame it is told what is seen and when (see); the canvas then takes their
// light on its floor (light), and themselves, those behind somebody before those in front (draw). Each picture is a
// function of its key and the time. still: for whoever asks for less motion, one moment of each and no other.
export class Effects {
  private static readonly moment = 7.3;
  private painter?: EffectPainter;
  private cells: Cell[] = [];
  private places = new Map<Cell, Box>();
  constructor(private readonly how: { still?: boolean } = {}) {}
  static reach(effect: Effect): Box { return EffectPlan.reach(effect); }
  see(view: View, seconds: number, effects: readonly Effect[]): void {
    const at = this.how.still ? Effects.moment : seconds;
    this.cells = [...EffectPlan.cells(effects, view, at, true), ...EffectPlan.cells(effects, view, at)];
    if (!this.cells.length) { return; }
    this.painter ??= new EffectPainter();
    if (!this.painter.able) { this.cells = []; return; }
    this.places = this.painter.paint(this.cells);
  }
  // Whether another frame is wanted.
  get moving(): boolean { return !this.how.still && this.cells.length > 0; }
  light(on: CanvasRenderingContext2D): void { this.laid(on, 'overlay', c => c.lights); }
  draw(on: CanvasRenderingContext2D, which: (effect: Effect) => boolean = () => true): void {
    this.laid(on, 'source-over', c => !c.lights && which(c.of));
  }
  private laid(on: CanvasRenderingContext2D, how: GlobalCompositeOperation, which: (c: Cell) => boolean): void {
    on.save();
    on.setTransform(1, 0, 0, 1, 0, 0);
    [on.globalAlpha, on.globalCompositeOperation] = [1, how];
    for (const c of this.cells) {
      const from = this.places.get(c);
      if (!from || !which(c)) { continue; }
      const [l, t, r, b] = c.on;
      on.drawImage(this.painter!.taken, ...from, l, t, r - l, b - t);
    }
    on.restore();
  }
}
