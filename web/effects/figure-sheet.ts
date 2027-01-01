import type { Stood } from '../arenas/arena-painter';
import type { Box } from './effect-types';
import type { GlCard } from './gl-card';

// Where somebody's picture is on the sheet, to a part of it; where it goes on the canvas, in points; where in it the
// middle of their feet is, in points; and how much of the sheet a square of the floor is, each way.
export interface Placed {
  one: Stood; from: Box; to: Box; feet: readonly [number, number]; square: readonly [number, number];
}

// Whoever stands there, each drawn by their own hand on one small sheet, which the card takes once a frame.
export class FigureSheet {
  private readonly on = document.createElement('canvas').getContext('2d', { willReadFrequently: true })!;
  private static readonly wide = 1024;
  private made?: WebGLTexture;
  constructor(private readonly card: GlCard) {}
  get picture(): WebGLTexture { return this.made!; }
  place(who: readonly Stood[]): Placed[] {
    const { on, on: { canvas } } = this, rooms = who.map(one => FigureSheet.room(one));
    let [x, y, row] = [0, 0, 0];
    const at = rooms.map(({ wide, tall }) => {
      if (x + wide > FigureSheet.wide) { [x, y, row] = [0, y + row, 0]; }
      const spot = [x, y] as const;
      x += wide; row = Math.max(row, tall);
      return spot;
    });
    // All of it is sent to the card on every frame: so it is no larger than it need be.
    const wide = Math.ceil(at.reduce((n, [l], i) => Math.max(n, l + rooms[i]!.wide), 1) / 64) * 64;
    const long = Math.ceil((y + row + 1) / 64) * 64;
    if (canvas.width !== wide || canvas.height !== long) { [canvas.width, canvas.height] = [wide, long]; }
    on.clearRect(0, 0, canvas.width, canvas.height);
    const out = who.map((one, i) => this.drawn(one, rooms[i]!, at[i]!));
    if (who.length) { this.made = this.card.picture(canvas, undefined, this.made); }
    return out;
  }
  // As much room as they may take up with what they hold, and where their feet are in it; all in whole points.
  private static room({ tall, wide, unit }: Stood): { wide: number; tall: number; feet: readonly [number, number] } {
    const aside = Math.ceil(Math.max(tall * 0.85, wide * 1.2) * unit), over = Math.ceil(tall * 1.35 * unit);
    const under = Math.ceil(Math.max(tall * 0.36, wide * 0.7) * unit);
    return { wide: aside * 2 + 2, tall: over + under + 2, feet: [aside + 1, over + 1] };
  }
  // So that they are as sharp as if drawn on the canvas itself, their corner is on a whole point of both.
  private drawn(one: Stood, { wide, tall, feet: [fx, fy] }: ReturnType<typeof FigureSheet.room>,
    [x, y]: readonly [number, number]): Placed {
    const { on, on: { canvas: { width, height } } } = this, { put: [px, py], unit } = one;
    const [left, top] = [Math.floor(px), Math.floor(py)];
    on.save();
    on.beginPath(); on.rect(x, y, wide, tall); on.clip();
    one.draw(on, [x + fx + px - left, y + fy + py - top], unit);
    on.restore();
    return { one, from: [x / width, y / height, (x + wide) / width, (y + tall) / height],
      to: [left - fx, top - fy, left - fx + wide, top - fy + tall], feet: [fx + px - left, fy + py - top],
      square: [unit / width, unit / height] };
  }
}
