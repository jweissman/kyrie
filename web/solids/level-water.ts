import type { Rect } from '../../src/topology/city/squares';
import type { Hung, V } from './solid-types';

// Water that lies in an oblong, or in the round that fits in it; and how deep it looks. As one hung sheet.
export class LevelWater {
  constructor(private readonly rect: Rect, private readonly up: number, private readonly deep: number,
    private readonly round = false) {}
  at(u: number, v: number): V {
    const { rect: [x, y, w, h], round, up } = this;
    if (!round) { return [x + w * u, y + h * v, up]; }
    const turn = u * 2 * Math.PI, far = (0.02 + v * 0.98) / 2;
    return [x + w / 2 + Math.cos(turn) * w * far, y + h / 2 + Math.sin(turn) * h * far, up];
  }
  worn(): number { return this.deep; }
  sheet({ many, shade }: Required<Pick<Hung, 'many' | 'shade'>>): Hung {
    return { many, shade, out: [0, 0, 1], stuff: 'pool', whole: true, at: this.at.bind(this),
      worn: this.worn.bind(this) };
  }
}
