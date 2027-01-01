import type { Blocks } from './blocks';
import type { Effect, View } from './effect-types';
import { Effects } from './effects';
import { type Drawn, LitFigure, type Stood } from './lit-figure';

// Whoever walks there: where they stand, how they are drawn, and what else is drawn with them, under them once their
// shadows lie, and over them.
export interface Walker extends Omit<Stood, 'seconds' | 'unit'> {
  draw: Drawn; under?: (on: CanvasRenderingContext2D) => void; over?: (on: CanvasRenderingContext2D) => void;
}
export interface PlaceSeen { view: View; seconds: number; effects: readonly Effect[]; walkers: readonly Walker[] }

// All that burns, drifts and walks in a place, drawn over its floor in one call (DR-690): the fires' light, the shadows
// of those who walk, the mist, and then the fires and the walkers, the furthest first.
export class LitPlace {
  // The one moment there is where less motion is asked for.
  static readonly moment = 7.3;
  private readonly effects: Effects;
  private readonly figure: LitFigure;
  constructor(blocks: Blocks, private readonly still = false) {
    this.effects = new Effects({ blocks });
    this.figure = new LitFigure(blocks);
  }
  // Whether another frame is wanted.
  get moving(): boolean { return !this.still && this.effects.moving; }
  draw(on: CanvasRenderingContext2D, { view, seconds, effects, walkers }: PlaceSeen): void {
    const now = this.still ? LitPlace.moment : seconds;
    const all = walkers.map(w => ({ ...w, unit: view.scale, seconds: now })).sort((a, b) => a.at[1] - b.at[1]);
    this.effects.see(view, now, effects, all.map(w => w.at));
    this.effects.light(on);
    for (const w of all) { this.figure.shadows(on, w, { draw: w.draw, fires: effects }); w.under?.(on); }
    this.effects.low(on);
    let last = -Infinity;
    for (const w of all) {
      this.between(on, last, last = w.at[1]);
      this.figure.figure(on, w, { draw: w.draw, fires: effects });
      w.over?.(on);
    }
    this.between(on, last, Infinity);
  }
  private between(on: CanvasRenderingContext2D, from: number, to: number): void {
    this.effects.draw(on, e => e.at[1] > from && e.at[1] <= to);
  }
}
