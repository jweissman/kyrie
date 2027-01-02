import { ArenaCanvas } from '../arena-canvas';

// The pictures of a film, side by side on one canvas: each is drawn there once, and shown from there as often as is
// wanted, which costs next to nothing (OR-14442).
export class HallStrip {
  private readonly all = document.createElement('canvas');
  private on?: CanvasRenderingContext2D | undefined;
  private size: readonly [number, number] = [1, 1];
  // How wide the canvas may be, in points: every card has one that is as wide as this.
  private static readonly widest = 4096;
  private get across(): number { return Math.max(1, Math.floor(HallStrip.widest / this.size[0])); }
  // Room for so many, each of so many points.
  lays(many: number, size: readonly [number, number]): void {
    this.size = size;
    const wide = Math.min(many, this.across) * size[0], tall = Math.ceil(many / this.across) * size[1];
    ArenaCanvas.sized(this.all, [wide, tall]);
    this.on = this.all.getContext('2d', { alpha: false })!;
  }
  private where(n: number): [number, number] {
    const { size: [wide, tall], across } = this;
    return [n % across * wide, Math.floor(n / across) * tall];
  }
  // What was drawn on the lower left of another canvas, which may be larger, is kept as one of them.
  keeps(from: HTMLCanvasElement, n: number): void {
    const { size: [wide, tall] } = this;
    this.on!.drawImage(from, 0, from.height - tall, wide, tall, ...this.where(n), wide, tall);
  }
  shows(n: number, on: HTMLCanvasElement): void {
    const { size: [wide, tall] } = this;
    ArenaCanvas.sized(on, this.size);
    on.getContext('2d', { alpha: false })!.drawImage(this.all, ...this.where(n), wide, tall, 0, 0, wide, tall);
  }
  // How much they weigh, in millions of bytes.
  get weighs(): number { return this.on ? this.all.width * this.all.height * 4 / 1e6 : 0; }
  drops(): void {
    [this.all.width, this.all.height, this.on] = [0, 0, undefined];
  }
}
