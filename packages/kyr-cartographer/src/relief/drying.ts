import type { Colour } from './brush';
import { Solid } from './solid';
import type { Vertex } from './surface';

const oak: Colour = [143, 85, 46], rope: Colour = [217, 163, 90], net: Colour = [55, 98, 93];
const sail: Colour = [242, 229, 189], blue: Colour = [54, 128, 172], rust: Colour = [187, 76, 47];

export class Drying extends Solid {
  paint(kind: 'washingline' | 'netrack'): void {
    const [w] = this.align();
    this.scale = w / 400;
    for (const x of [-182, 182]) {
      this.block(oak, x, 0, 0, 13, 13, 179);
      this.block(oak, x, 0, 0, 20, 61, 9, 2);
      this.turn(rope, x, 0, 153, 10, 166, 10, 166, 0);
    }
    for (let x = -180; x < 180; x += 20) { this.rod(rope, 2, this.line(x), this.line(x + 20)); }
    if (kind === 'netrack') { this.mesh(); }
    else {
      this.towel(-127, 71, 77, blue);
      this.towel(-27, 104, 102, sail);
      this.towel(61, 51, 56, rust);
      this.towel(132, 61, 85, sail);
    }
    this.finish();
  }
  private line(x: number): Vertex { return [x, 0, 138 + x * x / 1500]; }
  private towel(at: number, width: number, length: number, dye: Colour): void {
    const n = 12;
    const edge = this.edge.bind(this, [at, width, length]);
    const hem = dye === sail ? blue : sail;
    for (const [a, b, c] of [[0, 0.83, dye], [0.83, 0.89, hem], [0.89, 1, dye]] as const) {
      for (let i = 0; i < n; i++) {
        const p = this.point(...edge(i, a)), q = this.point(...edge(i + 1, b));
        this.surface.triangle(c, p, this.point(...edge(i, b)), q);
        this.surface.triangle(c, p, q, this.point(...edge(i + 1, a)));
      }
    }
    for (const i of [1, n - 1]) {
      const [x, , z] = edge(i, 0);
      this.block(oak, x, 2, z - 10, 5, 7, 16);
    }
  }
  private edge([at, width, length]: [number, number, number], i: number, v: number): Vertex {
    const x = at + (i / 12 - 0.5) * width, wave = Math.sin(i * 1.6 + at);
    return [x + v * 5, v * (14 + 6 * wave), this.line(x)[2] - length * v + v * 3 * wave];
  }
  private knot(i: number, row: number): Vertex {
    const x = -160 + (i + (row % 2) / 2) * 32;
    return [x, row * 2, this.line(x)[2] - row * 14];
  }
  private mesh(): void {
    for (let i = 0; i <= 10; i++) {
      this.orb(i % 2 ? sail : rust, ...this.knot(i, 0), 7);
      this.orb(oak, ...this.knot(i, 6), 4);
    }
    for (let i = 0; i < 10; i++) {
      for (let row = 1; row <= 5; row += 2) {
        for (const j of [i, i + 1]) {
          this.rod(net, 2, this.knot(i, row), this.knot(j, row - 1));
          this.rod(net, 2, this.knot(i, row), this.knot(j, row + 1));
        }
      }
    }
  }
}
