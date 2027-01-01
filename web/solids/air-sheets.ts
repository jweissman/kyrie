import type { U, V } from './solid-types';
import { Ways } from './solid-ways';

// The sheets that mist and falling water are seen on (air-shader.ts), from the furthest to the nearest.
export class AirSheets {
  static readonly wide = 13;
  private static readonly eye: V = [0, 0.7546, 0.6562];
  private readonly all: number[] = [];
  // sun: the way to it.
  constructor(private readonly sun: V) {}
  get sheets(): Float32Array { return new Float32Array(this.all); }
  private put(middle: V, aside: V, over: V, look: readonly number[]): void {
    for (const n of [...middle, ...aside, ...over, ...look]) { this.all.push(n); }
  }
  // A bank of mist, so far along the sun's way and so far across that, as the eye has it.
  mist(at: V, [along, across]: U, thick: number): void {
    const { sun } = this, over = Ways.unit(Ways.cross(AirSheets.eye, sun));
    this.put(at, [sun[0] * along, sun[1] * along, sun[2] * along], [over[0] * across, over[1] * across,
      over[2] * across],
      [0, thick, 0, at[0] * 1.7 + at[1]]);
  }
  // Water that goes down from one height to another, a little forward as it goes.
  fall([x, y]: U, [top, foot]: U, half: number, [thick, fast, lean]: V): void {
    this.put([x, y + lean / 2, (top + foot) / 2], [half, 0, 0], [0, -lean / 2, (top - foot) / 2],
      [1, thick, fast, Math.round(x) * 3.1 + Math.round(y) * 2.3 + lean]);
  }
  // Water that parts about a stone, as it goes to the south.
  wake([x, y, z]: V, size: number): void {
    this.put([x, y + size * 0.5, z], [size * 1.9, 0, 0], [0, -size * 1.9, 0], [2, 1, 1, x * 5.1 + y * 3.3]);
  }
}
