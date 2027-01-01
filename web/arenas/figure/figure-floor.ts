import type { Both, Laid } from './figure-cells';

type Spot = readonly [number, number];

// The floor a figure is looked at on: flags of stone that go by under them as they go, and the figure on it, or their
// outline alone.
export class FigureFloor {
  private readonly on: CanvasRenderingContext2D;
  private stone?: HTMLCanvasElement;
  private static readonly flags = 6;
  constructor(readonly canvas: HTMLCanvasElement) { this.on = canvas.getContext('2d', { alpha: false })!; }
  // A few flags, drawn once, which the floor is laid with over and over.
  private flags(): HTMLCanvasElement {
    const { flags } = FigureFloor, one = 128, out = document.createElement('canvas'), on = out.getContext('2d')!;
    out.width = out.height = flags * one;
    let seed = 7;
    const chance = (): number => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
    for (let n = 0; n < flags * flags; n++) {
      const x = n % flags * one, y = Math.floor(n / flags) * one, v = chance() * 12 - 6;
      on.fillStyle = `rgb(${96 + v}, ${91 + v}, ${86 + v})`;
      on.fillRect(x, y, one, one);
      for (let k = 0; k < 160; k++) {
        on.fillStyle = chance() > 0.5 ? 'rgba(255, 248, 235, .035)' : 'rgba(0, 0, 0, .05)';
        on.fillRect(x + chance() * one, y + chance() * one, 1 + chance() * 9, 1 + chance() * 4);
      }
      on.fillStyle = 'rgba(255, 246, 228, .08)';
      on.fillRect(x + 1, y + 1, one - 2, 2); on.fillRect(x + 1, y + 1, 2, one - 2);
      on.fillStyle = 'rgba(18, 16, 15, .55)';
      on.fillRect(x, y + one - 2, one, 2); on.fillRect(x + one - 2, y, 2, one);
    }
    return out;
  }
  // gone: how far over the floor they have come, in squares. A flag is half a square.
  lay([x, y]: Spot, unit: number, [east, south]: Spot): void {
    const { on, canvas: { width, height } } = this, stone = this.stone ??= this.flags(), { flags } = FigureFloor;
    const by = unit / 256, wide = unit * flags / 2, put = (at: number, gone: number): number => (((at - gone * unit) % wide) + wide) % wide - wide;
    on.imageSmoothingEnabled = true;
    on.imageSmoothingQuality = 'high';
    for (let b = put(y, south); b < height; b += wide) {
      for (let a = put(x, east); a < width; a += wide) { on.drawImage(stone, a, b, 768 * by + 1, 768 * by + 1); }
    }
    const dim = on.createRadialGradient(x, y - unit * 0.6, unit * 0.6, x, y - unit * 0.6, Math.max(width, height) * 0.62);
    dim.addColorStop(0, 'rgba(8, 9, 12, .12)');
    dim.addColorStop(1, 'rgba(8, 9, 12, .78)');
    on.fillStyle = dim;
    on.fillRect(0, 0, width, height);
  }
  // black: their outline alone.
  stand({ figure, shade }: Both, at: Spot, unit: number, black: boolean): void {
    if (!black) { this.put(shade, at, unit); this.put(figure, at, unit); return; }
    const { on } = this;
    on.save();
    on.filter = 'brightness(0)';
    this.put(figure, at, unit);
    on.restore();
  }
  private put({ picture, cut: [a, b, w, h], foot, unit }: Laid, [x, y]: Spot, to: number): void {
    const by = to / unit;
    this.on.drawImage(picture, a, b, w, h, x - foot[0] * by, y - foot[1] * by, w * by, h * by);
  }
}
