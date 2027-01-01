import type { Colour } from './brush';
import { Solid } from './solid';
import type { Vertex } from './surface';

const coal: Colour = [48, 37, 36], iron: Colour = [65, 65, 67], rim: Colour = [133, 122, 109];
const brass: Colour = [239, 177, 95], copper: Colour = [171, 84, 44], brick: Colour = [133, 67, 44];

// The copper skirts meet the outer edge of a frame one beam deep. Its four corners
// bear on the caps of the posts. All heights are measured from the foot of the hearth.
const slab = 53, lintel = 137, beam = 13, eave = lintel + beam;
const post = 121, rear = -65, front = 4, lip = 16, shoe = 9, cap = 10;
const steel: Colour = [98, 106, 112], edge: Colour = [165, 164, 151];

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
    this.block(rim, 0, 0, 41, 286, 175, slab - 41, 4);
    this.block(coal, 0, 7, slab, 211, 110, 4, 3);
    this.frame();
    this.hood();
    this.coals();
    this.finish();
    if (!this.by.cold) {
      this.by.burns([this.it.cx, this.it.cy], [1.65, 7], { wide: 0.48, high: 0.72, steady: true });
    }
  }
  private frame(): void {
    // Firebrick closes the back. Leave daylight between the posts at either end.
    this.block(coal, 0, rear, slab, 220, 19, lintel - slab);
    for (let row = 0; row < 6; row++) {
      const n = 5 + row % 2, w = 214 / n;
      for (let i = 0; i < n; i++) {
        this.block(row % 2 ? brick : [108, 55, 41], (i + 0.5) * w - 107, rear - 10,
          slab + row * 14, w - 1, 8, 13, 1);
      }
    }
    for (const x of [-post, post]) {
      this.upright(x, rear);
      this.upright(x, front);
      this.block(iron, x, (front + rear) / 2, lintel, lip * 2, front - rear - 2 * lip, beam);
      this.rod(steel, 4, [x, rear, lintel - 36], [x, rear + 37, lintel]);
    }
    for (const y of [rear, front]) {
      this.block(iron, 0, y, lintel, 2 * (post + lip), 2 * lip, beam);
      const face = y === front ? y + lip : y - lip;
      for (const x of [-post, -74, -25, 25, 74, post]) { this.orb(brass, x, face, lintel + beam / 2, 3); }
    }
  }
  private upright(x: number, y: number): void {
    const bottom = slab + shoe, top = lintel - cap;
    this.block(iron, x, y, slab, 32, 32, shoe, 2);
    this.block(steel, x, y, bottom, 21, 21, top - bottom, 2);
    this.block(iron, x, y, top, 32, 32, cap);
    for (const z of [bottom, top - 5]) { this.block(edge, x, y, z, 25, 25, 5); }
    if (y === front) {
      // The knee runs from the inside face of the post to the underside of the lintel.
      const side = Math.sign(x);
      this.rod(steel, 6, [x - 8 * side, y, lintel - 48], [x - 54 * side, y, lintel]);
      this.orb(brass, x, y + 11, lintel - 48, 3.5);
    }
  }
  private hood(): void {
    const x = post + lip, back = rear - lip, face = front + lip;
    const foot: Vertex[] = [[-x, back, eave], [x, back, eave], [x, face, eave], [-x, face, eave]];
    const throat: Vertex[] = [[-37, -77, 181], [37, -77, 181], [37, -25, 181], [-37, -25, 181]];
    for (let i = 0; i < 4; i++) {
      const j = (i + 1) % 4, c = i % 2 ? brick : copper;
      const a = this.point(...foot[i]!), b = this.point(...throat[i]!);
      const r = this.point(...foot[j]!), t = this.point(...throat[j]!);
      this.surface.triangle(c, a, b, t);
      this.surface.triangle(c, t, r, a);
      this.rod(brass, 2, foot[i]!, throat[i]!);
    }
    this.block(iron, 0, -51, 181, 78, 55, 16, 2);
    this.block(brass, 0, -51, 195, 84, 60, 5);
    this.block(coal, 0, -51, 200, 71, 48, 1);
  }
  private coals(): void {
    const { dice } = this.it;
    for (let i = -5; i <= 5; i++) {
      this.rod(iron, 4, [i * 19, -36, 59], [i * 19, 68, 59]);
      for (let j = 0; j < 4; j++) {
        const x = i * 18 + dice.either(4), y = j * 21 - 24 + dice.either(4);
        const hot = !this.by.cold && j > 0 && dice.next() > 0.36;
        const c = hot ? dice.next() < 0.4 ? [214, 61, 22] as const : copper : coal;
        this.orb(c, x, y, 65, 12, 13, dice.between(5, 9));
      }
    }
    if (this.by.cold) { return; }
    for (const x of [-70, -42, -12, 16, 49, 72]) {
      const z = dice.between(83, 107);
      this.rod([246, 94, 18], 13, [x, 29, 69], [x + 6, 27, z], 1);
      this.rod([255, 200, 70], 7, [x, 39, 69], [x - 3, 34, z - 7], 1);
    }
  }
}
