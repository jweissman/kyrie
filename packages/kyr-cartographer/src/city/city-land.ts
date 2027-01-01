import type { Chance } from '../chance';
import type { Point } from '../plan-types';
import type { CityGround, Line } from './city-types';

// A rise in the ground: where, how high, and how far it goes before it is half as high.
interface Rise { at: Point; high: number; far: number }
interface Wave { high: number; k: number; from: number }

// The land that a city is laid on. The city is cut with straight lines on a sheet where its river runs straight, from
// west to east with its middle at 0, and the sheet is then laid along the river as it lies: near it every street bends
// as it does, and further off less and less. The sheet is never torn nor folded, so that what was apart on it is apart
// here.
export class CityLand {
  private readonly waves: readonly Wave[];
  readonly rises: Rise[] = [];
  // size: how many squares across and down. still: where along the river it lies straight, and the sheet as it was.
  constructor(chance: Chance, readonly size: readonly [number, number], readonly still: number,
    private readonly river: number) {
    const [wide] = size, turn = chance.of('bend') < 0.5 ? -1 : 1;
    this.waves = [{ high: 0.052, k: 2.1 }, { high: 0.02, k: 4.3 }, { high: 0.006, k: 9.1 }].map(({ high, k }, i) => ({
      high: high * wide * (i ? 0.7 + 0.6 * chance.of(`wave ${i}`) : turn), k: k * Math.PI / wide,
      // At the still place each is at its crest, or its trough, and goes neither up nor down.
      from: i && chance.of(`crest ${i}`) < 0.5 ? Math.PI : 0 }));
  }
  // The middle of the river, and which way it goes, as it is so far off: a broad bend is felt further than a small one.
  private bent(s: number, off: number): { y: number; slope: number } {
    const far = 90 + Math.abs(off) * 0.55;
    let [y, slope] = [0, 0];
    for (const { high, k, from } of this.waves) {
      const is = high * Math.exp(-((k * far) ** 2) / 2), at = k * (s - this.still) + from;
      y += is * Math.cos(at); slope -= is * k * Math.sin(at);
    }
    return { y, slope };
  }
  // Where a place of the sheet is on the land.
  at([s, d]: Point): [number, number] {
    const { y, slope } = this.bent(s, d), by = Math.hypot(1, slope), [, tall] = this.size;
    // At the still place nothing is drawn together nor apart, however far off the river it is.
    const held = this.bent(this.still, 0).y - this.bent(this.still, d).y;
    return [s - d * slope / by, tall * this.river + y + held + d / by];
  }
  // A line of the sheet, with corners enough that it bends.
  line(of: Line, each = 24): Line {
    return of.flatMap((p, i) => {
      const q = of[i + 1];
      if (!q) { return [this.at(p)]; }
      const many = Math.max(1, Math.ceil(Math.hypot(q[0] - p[0], q[1] - p[1]) / each));
      return Array.from({ length: many }, (_, n) =>
        this.at([p[0] + (q[0] - p[0]) * n / many, p[1] + (q[1] - p[1]) * n / many]));
    });
  }
  round(of: Line, each = 24): Line { return this.line([...of, of[0]!], each).slice(0, -1); }
  // How high a place of the sheet is over the river.
  high([s, d]: Point): number {
    const bank = Math.max(0, Math.abs(d) - 30), slope = Math.min(9, bank * 0.016);
    return slope + this.rises.reduce((sum, { at: [x, y], high, far }) => {
      const off = Math.max(0, Math.hypot(s - x, d - y) - far * 0.6) / far;
      return sum + high * Math.exp(-off * off * 2.2);
    }, 0);
  }
  // The sheet's own place of one on the land, found by going back and forth.
  back([x, y]: Point): [number, number] {
    let at: [number, number] = [x, y - this.size[1] * this.river];
    for (let i = 0; i < 12; i++) {
      const [u, v] = this.at(at);
      at = [at[0] + x - u, at[1] + y - v];
    }
    return at;
  }
  ground(step: number): CityGround {
    const [wide, tall] = this.size, across = Math.ceil(wide / step) + 1, down = Math.ceil(tall / step) + 1;
    const heights = Array.from({ length: across * down }, (_, i) =>
      Math.round(this.high(this.back([i % across * step, Math.floor(i / across) * step])) * 10) / 10);
    return { step, across, heights };
  }
}
