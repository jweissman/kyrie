import type { Colour } from './brush';
import { Solid } from './solid';
import type { Vertex } from './surface';

const coal: Colour = [48, 37, 36], iron: Colour = [65, 65, 67], rim: Colour = [133, 122, 109];
const brass: Colour = [239, 177, 95], copper: Colour = [171, 84, 44], brick: Colour = [133, 67, 44];

export class Forge extends Solid {
  paint(): void {
    this.align();
    this.block(iron, 0, 0, 0, 284, 174, 9, 3);
    this.block(brick, 0, 0, 9, 276, 166, 32);
    for (let j = 0; j < 2; j++) {
      const n = 8 + j;
      for (let i = 0; i < n; i++) {
        this.block(i % 2 ? copper : brick, -135 + (i + 0.5) * 270 / n, 82, 9 + 16 * j, 270 / n - 2, 10, 15, 2);
      }
    }
    this.block(rim, 0, 0, 41, 286, 175, 12, 4);
    this.block(coal, 0, 7, 53, 215, 110, 4, 3);
    for (const x of [-121, 121]) {
      this.block(iron, x, -29, 53, 22, 94, 66, 3);
      this.rod(iron, 5, [x, -74, 68], [x, 2, 134]);
      for (const z of [66, 99]) { this.block(rim, x, -29, z, 24, 98, 5); }
    }
    this.block(coal, 0, -68, 53, 222, 20, 74);
    this.hood();
    this.coals();
    this.finish();
    if (!this.by.cold) {
      this.by.burns([this.it.cx, this.it.cy], [1.65, 7], { wide: 0.48, high: 0.72, steady: true });
    }
  }
  private hood(): void {
    const foot: Vertex[] = [[-139, -89, 120], [139, -89, 120], [139, 4, 120], [-139, 4, 120]];
    const throat: Vertex[] = [[-37, -81, 177], [37, -81, 177], [37, -29, 177], [-37, -29, 177]];
    for (let i = 0; i < 4; i++) {
      const j = (i + 1) % 4, c = i % 2 ? brick : copper;
      const a = this.point(...foot[i]!), b = this.point(...throat[i]!);
      const r = this.point(...foot[j]!), t = this.point(...throat[j]!);
      this.surface.triangle(c, a, b, t);
      this.surface.triangle(c, t, r, a);
      this.rod(brass, 2, foot[i]!, throat[i]!);
    }
    this.block(iron, 0, -55, 176, 78, 55, 21, 2);
    this.block(brass, 0, -55, 195, 84, 60, 5);
    this.block(coal, 0, -55, 200, 71, 48, 1);
    this.block(iron, 0, -42, 114, 283, 96, 9, 2);
    for (let x = -126; x <= 126; x += 28) { this.orb(brass, x, 7, 119, 3); }
  }
  private coals(): void {
    const { dice } = this.it;
    for (let i = -5; i <= 5; i++) {
      this.rod(iron, 4, [i * 19, -36, 59], [i * 19, 68, 59]);
      for (let j = 0; j < 4; j++) {
        const x = i * 18 + dice.either(4), y = j * 21 - 24 + dice.either(4);
        const c = this.by.cold || dice.next() < 0.3 ? coal : dice.next() < 0.4 ? [214, 61, 22] as const : copper;
        this.orb(c, x, y, 65, 12, 13, dice.between(6, 12));
      }
    }
    if (this.by.cold) { return; }
    for (const x of [-70, -42, -12, 16, 49, 72]) {
      const z = dice.between(84, 112);
      this.rod([246, 94, 18], 13, [x, 29, 69], [x + 6, 27, z], 1);
      this.rod([255, 200, 70], 7, [x, 39, 69], [x - 3, 34, z - 7], 1);
    }
  }
}
