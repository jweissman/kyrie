import type { Hung, V } from './solid-types';

// Water that falls all round from the rim of a bowl: its middle, how far out it starts, from how high, and to where.
export class RoundFall {
  constructor(private readonly at: readonly [number, number], private readonly out: number,
    private readonly from: number, private readonly to: number) {}
  private down(d: number): number { return this.from - (this.from - this.to) * d; }
  about(d: number): V { return [this.at[0], this.at[1], this.down(d)]; }
  on(u: number, d: number): V {
    const far = this.out + d * 0.5, turn = u * 2 * Math.PI;
    return [this.at[0] + Math.cos(turn) * far, this.at[1] + Math.sin(turn) * far, this.down(d)];
  }
  sheet(): Hung {
    return { many: [24, 4], stuff: 'fall', whole: true, about: this.about.bind(this), at: this.on.bind(this) };
  }
}
