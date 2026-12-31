import type { Point } from './effect-types';

// The shader's own noise (effect-shader), for whatever must waver with a flame and is not drawn by the card.
export class Noise {
  private static part(n: number): number { return n - Math.floor(n); }
  private static eased(n: number): number { return n * n * n * (n * (n * 6 - 15) + 10); }
  private static mix(a: number, b: number, t: number): number { return a + (b - a) * t; }
  private static pick(x: number, y: number): Point {
    const { part } = Noise, [i, j] = [(x % 64 + 64) % 64, (y % 64 + 64) % 64];
    const [a, b, c] = [part(i * 0.1031), part(j * 0.103), part(i * 0.0973)];
    const more = a * (b + 33.33) + b * (c + 33.33) + c * (a + 33.33);
    return [part((a + b + 2 * more) * (c + more)), part((a + c + 2 * more) * (b + more))];
  }
  private static corner(i: number, j: number, [f, g]: Point): number {
    const [a, b] = Noise.pick(i, j);
    return (a - 0.5) * f + (b - 0.5) * g;
  }
  static at(x: number, y: number): number {
    const { corner, mix } = Noise, [i, j] = [Math.floor(x), Math.floor(y)], [f, g] = [x - i, y - j];
    const [u, v] = [Noise.eased(f), Noise.eased(g)];
    return 2.2 * mix(mix(corner(i, j, [f, g]), corner(i + 1, j, [f - 1, g]), u),
      mix(corner(i, j + 1, [f, g - 1]), corner(i + 1, j + 1, [f - 1, g - 1]), u), v);
  }
}
