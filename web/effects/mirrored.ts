import type { Point } from './effect-types';
import type { Drawn } from './lit-figure';
import { Pools } from './pools';

// Somebody by the water: where they stand, on the floor and on the canvas; its points to a square; how far down in it
// they are, in squares; when; and their own drawing.
interface By { at: Point; put: Point; unit: number; sunk: number; seconds: number; draw: Drawn }

// Somebody turned over in still water (DR-692): from the line where they meet it, head down, darker, and wavering more
// the further from that line. They are laid a narrow row at a time, each as far aside as the surface leans there.
export class Mirrored {
  // The square they are drawn in, in squares of the floor; where their feet are in it; and how tall they are.
  private static readonly room = { wide: 2.4, feet: [1.2, 1.9], tall: 1.6 } as const;
  private readonly picture = document.createElement('canvas').getContext('2d')!;
  draw(on: CanvasRenderingContext2D, { at, put: [x, y], unit, sunk, seconds, draw }: By): void {
    const { picture: p } = this, { wide, feet: [fx, fy], tall } = Mirrored.room, side = Math.ceil(wide * unit);
    [p.canvas.width, p.canvas.height] = [side, side];
    draw(p, [fx * unit, fy * unit], unit);
    p.globalCompositeOperation = 'source-atop';
    p.fillStyle = 'rgba(10, 14, 28, 0.42)';
    p.fillRect(0, 0, side, side);
    const row = Math.max(1, Math.round(unit / 24)), line = Math.round((fy - sunk) * unit);
    for (let i = 0; i * row < (tall - sunk) * unit; i++) {
      const down = i * row / unit, from = line - (i + 1) * row;
      const aside = Pools.leans([at[0], at[1] + down], seconds) * unit * (0.03 + 0.11 * down);
      on.globalAlpha = 0.72 - 0.3 * down / tall;
      on.drawImage(p.canvas, 0, from, side, row, x - fx * unit + aside, y + i * row, side, row);
    }
    on.globalAlpha = 1;
  }
}
