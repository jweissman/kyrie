import type { Point } from 'kyr-cartographer';
import type { Thing } from '../arena-painter';
import type { Box } from '../arena-types';
import type { Stuff } from './hall-pieces';

// The pictures of what breaks in a hall, made once: a tall jar of clay, and four shapes each of a shard, a chip and
// a drop.
export class HallPiecesDrawn {
  // How many points each is across, and how many there are to a square.
  private static readonly is = { jar: [64, 96], unit: 92, bit: 24, bits: 110 } as const;
  private static readonly rows: readonly Stuff[] = ['clay', 'stone', 'water'];
  private static jars?: HTMLCanvasElement;
  private static bits?: HTMLCanvasElement;
  private static canvas(wide: number, tall: number): readonly [HTMLCanvasElement, CanvasRenderingContext2D] {
    const canvas = Object.assign(document.createElement('canvas'), { width: wide, height: tall });
    return [canvas, canvas.getContext('2d', { willReadFrequently: true })!];
  }
  static jar(at: Point): Thing {
    const { jar: [w, h], unit } = this.is;
    return { key: 'hall/jar', picture: this.jars ??= this.jarred(), cut: [0, 0, w, h], shade: [w, 0, w, h],
      foot: [w / 2, h - 10], unit, at, up: 0, wide: 0.5 };
  }
  static piece(at: Point, { up, of, shape, size }: { up: number; of: Stuff; shape: number;
    size: number }): Thing {
    const { bit, bits } = this.is, cut: Box = [shape * bit, HallPiecesDrawn.rows.indexOf(of) * bit, bit, bit];
    return { key: 'hall/bits', picture: this.bits ??= this.broken(), cut, shade: [4 * bit, 0, bit, bit],
      foot: [bit / 2, bit / 2], unit: bits / Math.max(0.1, size), at, up: up + 0.03, wide: 0.15 };
  }
  // Lit from the upper left, as the floor's things are; its mouth is dark, and a band goes about its shoulder.
  private static jarred(): HTMLCanvasElement {
    const { jar: [w, h] } = this.is, [canvas, on] = this.canvas(w * 2, h);
    const body = new Path2D('M24 20 C8 30 4 50 12 70 C16 80 22 86 24 87 C28 90 36 90 40 87 C42 86 48 80 52 70 C60 50 56 30 40 20 Z');
    const light = on.createLinearGradient(6, 20, 58, 60);
    for (const [at, ink] of [[0, '#d09a6c'], [0.3, '#b87a4c'], [0.7, '#7c4a2c'], [1, '#4c2c1c']] as const) {
      light.addColorStop(at, ink);
    }
    Object.assign(on, { fillStyle: light, strokeStyle: '#24140c', lineWidth: 2.5, lineJoin: 'round' });
    on.fill(body);
    on.save();
    on.clip(body);
    Object.assign(on, { strokeStyle: 'rgba(58, 30, 18, .55)', lineWidth: 3 });
    for (const y of [36, 42]) { this.round(on, [32, y - 6, 27, 9], false); }
    on.restore();
    Object.assign(on, { strokeStyle: '#24140c', lineWidth: 2.5 });
    on.stroke(body);
    on.fillStyle = '#b87a4c';
    this.round(on, [32, 17, 12, 5.5], true);
    on.fillStyle = '#1c100a';
    this.round(on, [32, 16.5, 8, 3.2], true);
    const dark = on.createRadialGradient(0, 0, 4, 0, 0, 26);
    for (const [at, ink] of [[0, 'rgba(4, 4, 8, .62)'], [1, 'rgba(4, 4, 8, 0)']] as const) { dark.addColorStop(at, ink); }
    on.translate(w * 1.5 + 5, h - 11);
    on.scale(1, 0.42);
    on.fillStyle = dark;
    on.fillRect(-28, -28, 56, 56);
    return canvas;
  }
  private static round(on: CanvasRenderingContext2D, [x, y, wide, tall]: Box, full: boolean): void {
    on.beginPath();
    on.ellipse(x, y, wide, tall, 0, 0, 7);
    if (full) { on.fill(); }
    on.stroke();
  }
  private static broken(): HTMLCanvasElement {
    const { bit } = this.is, [canvas, on] = this.canvas(bit * 5, bit * 3);
    const shapes = ['M5 8 L16 4 L20 13 L10 19 Z', 'M4 12 L12 5 L19 10 L13 18 Z', 'M7 5 L18 8 L15 18 L6 15 Z', 'M4 10 L19 7 L17 14 L8 17 Z'];
    for (const [row, [of, edge]] of [['#b87a4c', '#5d341f'], ['#8d8a86', '#3c3a3a'], ['#c4dce4', '#6f97a8']].entries()) {
      for (const [n, path] of shapes.entries()) {
        on.save();
        on.translate(n * bit, row * bit);
        Object.assign(on, { fillStyle: of, strokeStyle: edge, lineWidth: 1.6, lineJoin: 'round' });
        on.fill(new Path2D(path));
        on.stroke(new Path2D(path));
        on.restore();
      }
    }
    on.fillStyle = 'rgba(4, 4, 8, .4)';
    on.beginPath();
    on.ellipse(bit * 4.5, bit / 2, 6, 3, 0, 0, 7);
    on.fill();
    return canvas;
  }
}
