import { court } from './court-measures';
import type { Line, V } from './solid-types';
import type { Solids } from './solids';

// The King's Tower door, which is the greatest thing in his court: four tall columns before the arch, and on them what
// stands out of the terrace and over it, with the sun of his house; and a banner at either side.
export class CourtPortal {
  private static readonly look = { stuff: 'wall', rough: 0.012, round: 0.035, shade: 1.45 } as const;
  private static readonly column: Line = [[0.3, 0], [0.34, 0.05], [0.34, 0.12], [0.27, 0.18], [0.29, 0.23],
    [0.25, 0.32], [0.262, 1.3], [0.222, 2.86], [0.25, 2.9], [0.235, 2.96], [0.33, 3.14], [0.33, 3.2]];
  constructor(private readonly of: Solids) {}
  put(): void { this.columns(); this.over(); this.sun(); this.banners(); }
  private columns(): void {
    const { of } = this, { look, column } = CourtPortal, { mouth: { x }, portal: { front, out } } = court;
    for (const side of [-1, 1]) {
      for (const y of [front - 0.62, front]) {
        const at = x + side * (out - (y === front ? 0 : 0.02));
        of.piece({ at: [at, y, 0.1], half: [0.36, 0.3, 0.12], ...look });
        of.turned([at, y, 0.2], column, 'wall', { sides: 20, shade: 1.45 });
        of.piece({ at: [at, y, 3.47], half: [0.38, 0.31, 0.085], ...look });
      }
    }
  }
  // The beam that lies on them, its two mouldings, and the wall over that, which hides the terrace's rail.
  private over(): void {
    const { of } = this, { look } = CourtPortal, { mouth: { x }, portal: { front, out }, up, lip } = court;
    const back = lip - 0.5, middle = (front + 0.3 + back) / 2, deep = (front + 0.3 - back) / 2, half = out + 0.36;
    for (const [z, tall, past, shade] of [[3.72, 0.17, 0, 1.35], [3.94, 0.06, 0.07, 1.5], [4.06, 0.07, 0.16, 1.6],
      [5.02, 0.06, 0.1, 1.6]] as const) {
      of.piece({ at: [x, middle, z], half: [half + past, deep + past, tall], ...look, shade, fine: 1.2 });
    }
    of.piece({ at: [x, middle + 0.05, up + 0.55], half: [half - 0.12, deep - 0.1, 0.44], ...look, shade: 1.35,
      fine: 1.2 });
    // A low gable of stone steps to the middle.
    for (const [z, wide] of [[5.17, 2.2], [5.33, 1.5], [5.49, 0.8]] as const) {
      of.piece({ at: [x, middle + 0.05, z], half: [wide, deep - 0.16, 0.085], ...look });
    }
  }
  private sun(): void {
    const { of } = this, { mouth: { x }, portal: { front }, up } = court, y = front + 0.24, z = up + 0.56;
    for (let i = 0; i < 16; i++) {
      const turn = i / 16 * 2 * Math.PI, long = i % 2 ? 0.34 : 0.4, [c, s] = [Math.cos(turn), Math.sin(turn)];
      of.beam([x + c * 0.16, y, z + s * 0.16], [x + c * long, y, z + s * long], [0.06, 0.05], { stuff: 'gold',
        round: 0, cast: false });
    }
    of.piece({ at: [x, y, z], half: [0.17, 0.07, 0.17], stuff: 'gold', round: 0.16, rough: 0, fine: 0.1,
      cast: false });
  }
  // One is on the wall, and one on the side of the stair's landing, which stands before it.
  private banners(): void {
    const { of } = this, { mouth: { x }, portal: { out }, wall, stair: { far } } = court, wide = 1.05;
    for (const side of [-1, 1]) {
      const y = side < 0 ? wall + 0.34 : far + 0.1;
      const from = x + side * (out + 1.08) - wide / 2;
      of.beam([from - 0.12, y, 3.42], [from + wide + 0.12, y, 3.42], [0.06, 0.06], { stuff: 'gold', round: 0 });
      of.hung({ many: [14, 16], out: [0, 1, 0], stuff: 'cloth', shade: 1.25,
        at: CourtPortal.banner.bind(undefined, [from, y, side]) });
    }
  }
  private static banner(this: void, [x, y, side]: V, across: number, down: number): V {
    return [x + across * 1.05, y + 0.05 + 0.05 * Math.sin(across * 13 + side) * (0.3 + down), 3.4 - down * 2.5];
  }
}
