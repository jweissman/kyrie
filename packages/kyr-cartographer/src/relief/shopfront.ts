import type { Colour } from './brush';
import { Solid } from './solid';

const iron: Colour = [45, 44, 46], brass: Colour = [206, 139, 59], gilt: Colour = [255, 213, 113];
const enamel: Colour = [30, 79, 107], red: Colour = [153, 55, 51], milk: Colour = [251, 239, 202];

export class Shopfront extends Solid {
  paint(kind: 'bracketlamp' | 'fishsign' | 'anchorsign' | 'innsign'): void {
    this.align('either');
    this.block(iron, 0, -47, 124, 14, 6, 58);
    this.rod(iron, 4, [0, -46, 178], [0, 29, 178]);
    this.rod(iron, 3, [0, -45, 130], [0, -3, 177]);
    this.orb(brass, 0, 29, 178, 6);
    if (kind === 'bracketlamp') { this.lamp(); }
    else {
      // The anchor hangs across the stair. Swivel the crossbar about the end of the bracket.
      if (kind === 'anchorsign') {
        const t = this.angle + 0.65;
        this.centre = [this.it.cx + 0.14 * (Math.sin(t) - Math.sin(this.angle)),
          this.it.cy + 0.14 * (Math.cos(this.angle) - Math.cos(t))];
        this.angle = t;
      }
      this.rod(iron, 3, [-28, 14, 175], [28, 14, 175]);
      for (const x of [-23, 23]) { this.rod(brass, 2, [x, 14, 175], [x, 14, 152]); }
      this.block(brass, 0, 14, 91, 84, 8, 65, 4);
      this.block(kind === 'innsign' ? red : enamel, 0, 14, 96, 75, 10, 55, 2);
      for (const y of [8, 20]) { this[kind](y); }
    }
    this.finish();
  }
  private lamp(): void {
    this.rod(brass, 3, [0, 14, 155], [0, 14, 178]);
    this.turn(iron, 0, 14, 96, 11, 105, 21, 108, 21, 108, 0);
    this.turn(brass, 0, 14, 138, 23, 144, 23, 158, 6, 158, 0);
    this.surface.glows = true;
    this.turn([255, 192, 75], 0, 14, 107, 15, 124, 19, 139, 15);
    this.surface.glows = false;
    for (const x of [-13, 13]) {
      for (const y of [1, 27]) { this.block(iron, x, y, 106, 3, 3, 34); }
    }
    const { cx, cy } = this.it;
    this.by.burns([cx - 0.14 * Math.sin(this.angle), cy + 0.14 * Math.cos(this.angle)],
      [1.05, 6], { high: 1.24, wide: 0.11, steady: true });
  }
  private fishsign(y: number): void {
    this.orb(milk, 6, y, 123, 23, 3, 12);
    this.carve(gilt, [[-11, 123, 0], [-29, 110, 0], [-26, 123, 0], [-29, 136, 0]], y, true);
    this.orb(iron, 18, y, 126, 3, 4, 3);
  }
  private anchorsign(y: number): void {
    this.rod(gilt, 3, [0, y, 106], [0, y, 141]);
    this.rod(milk, 2.5, [-14, y, 130], [14, y, 130]);
    for (const side of [-1, 1]) {
      this.rod(gilt, 3, [0, y, 106], [17 * side, y, 113]);
      this.rod(gilt, 3, [17 * side, y, 113], [22 * side, y, 125]);
    }
    this.orb(gilt, 0, y, 141, 6, 3, 6);
  }
  private innsign(y: number): void {
    this.block(gilt, -5, y, 106, 29, 5, 32);
    this.rod(milk, 3, [-19, y, 138], [10, y, 138]);
    for (const z of [112, 131]) { this.rod(gilt, 3, [8, y, z], [22, y, z]); }
    this.rod(gilt, 3, [22, y, 112], [22, y, 131]);
  }
}
