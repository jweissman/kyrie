import { court } from './court-measures';
import { CourtRails } from './court-rails';
import { type Laying, Masonry } from './masonry';
import type { Line } from './solid-types';
import type { Solids } from './solids';

// The stone that stands about a court of the palace: its north wall with the arch of the arcade, and columns before it;
// the terrace over that, with the wall behind it; and the low wall and the piers of the way out at its south.
export class CourtWalls {
  // Dressed stone, close laid: paler and smoother than a storehouse's.
  static readonly dressed: Laying = { long: [0.9, 1.5], out: [-0.012, 0.012],
    look: { stuff: 'wall', round: 0.035, rough: 0.016, fine: 0.9, shade: 1.22 } };
  private static readonly column: Line = [[0.3, 0], [0.34, 0.04], [0.34, 0.1], [0.27, 0.16], [0.285, 0.2],
    [0.25, 0.28], [0.258, 1.2], [0.222, 2.72], [0.25, 2.76], [0.235, 2.82], [0.33, 3], [0.33, 3.06]];
  private static readonly ball: Line = [[0.2, 0], [0.14, 0.04], [0.13, 0.08], [0.24, 0.13], [0.31, 0.22], [0.33, 0.32],
    [0.3, 0.42], [0.21, 0.51], [0.08, 0.565], [0, 0.57]];
  private readonly masonry: Masonry;
  constructor(private readonly of: Solids) { this.masonry = new Masonry(of); }
  put(): void { this.north(); this.columns(); this.passage(); this.terrace(); this.south(); this.piers(); }
  private north(): void {
    const { masonry } = this, { dressed } = CourtWalls, { from, to, wall, loft, up, mouth } = court;
    const arch = { ...mouth, over: mouth.half + 0.44 };
    masonry.wall([from, to], [wall, 0], [0.62, 0.5, 0.5, 0.5, 0.5, 0.5, 0.5], { ...dressed, arch });
    masonry.cores([from, to], arch, 3.6, wall);
    masonry.arch(arch, wall, 15, 1.16);
    masonry.wall([from, to], [loft, up], [0.6, 0.5, 0.5, 0.5, 0.5], dressed);
    masonry.core([from, to], [up, up + 2.6], loft);
  }
  private columns(): void {
    const { of } = this, { column } = CourtWalls, { wall, loft, up, columns } = court;
    for (const x of columns) {
      for (const [y, z] of [[wall + 0.3, 0], [loft + 0.28, up]] as const) {
        of.piece({ at: [x, y, z + 0.08], half: [0.37, 0.37, 0.1], stuff: 'wall', round: 0.03, rough: 0.012,
          shade: 1.25 });
        of.turned([x, y, z + 0.17], column, 'wall', { sides: 20, shade: z ? 1.2 : 1.3 });
        of.piece({ at: [x, y, z + 3.31], half: [0.38, 0.38, 0.085], stuff: 'wall', round: 0.025, rough: 0.01,
          shade: 1.3 });
      }
    }
  }
  // What is seen of the arcade through its arch.
  private passage(): void {
    const { of } = this, { wall, mouth: { x, half } } = court, back = -1, middle = (wall + back) / 2 - 0.3;
    const deep = (wall - back) / 2 - 0.25, look = { round: 0, shade: 0.9 } as const;
    for (const side of [-1, 1]) {
      of.piece({ at: [x + side * (half + 0.55), middle, 1.8], half: [0.5, deep, 1.8], stuff: 'wall', ...look });
    }
    of.piece({ at: [x, middle, 3.5], half: [half + 1, deep, 0.2], stuff: 'wall', ...look });
  }
  // The floor of the terrace; its edge, which stands out over the wall on a second course; and the rail along it.
  private terrace(): void {
    const { of, of: { chance: r }, masonry } = this, { from, to, lip, loft, up, stair: { landing, top } } = court;
    for (const [a, b] of [[loft - 0.2, 3.5], [3.5, lip - 0.5]] as const) {
      masonry.row(from, to, [1.3, 2], (c, d) => {
        of.piece({ at: [(c + d) / 2, (a + b) / 2, up - 0.1 + r.of(-0.008, 0.008)],
          half: [(d - c) / 2 - 0.014, (b - a) / 2 - 0.014, 0.1], round: 0.03, rough: 0.014, fine: 1,
          stuff: 'paving', shade: r.of(1.15, 1.35) });
      });
    }
    masonry.row(from, to, [1.6, 2.4], (c, d) => {
      of.piece({ at: [(c + d) / 2, lip - 0.27, up - 0.12], half: [(d - c) / 2 - 0.008, 0.3, 0.13], round: 0.045,
        rough: 0.014, fine: 1, stuff: 'wall', shade: r.of(1.3, 1.45) });
      of.piece({ at: [(c + d) / 2, lip - 0.36, up - 0.34], half: [(d - c) / 2 - 0.008, 0.28, 0.1], round: 0.05,
        rough: 0.014, fine: 1, stuff: 'wall', shade: r.of(1.1, 1.25) });
    });
    const rails = new CourtRails(of);
    rails.put([from, landing], lip - 0.25); rails.put([top, to], lip - 0.25);
  }
  // Low, so that the court is seen over it.
  private south(): void {
    const { of, masonry } = this, { dressed } = CourtWalls, { from, to, mouth: { x }, gate } = court;
    const { at, half, high } = gate;
    for (const [a, b] of [[from, x - half], [x + half + 0.42, to]] as const) {
      masonry.wall([a, b], [at, 0], [high / 2, high / 2], dressed);
      masonry.core([a, b], [0, high], at - 0.2);
      masonry.row(a, b, [1.3, 2], (c, d) => {
        of.piece({ at: [(c + d) / 2, at - 0.28, high + 0.06], half: [(d - c) / 2 - 0.008, 0.34, 0.07], fine: 1,
          stuff: 'wall', rough: 0.014, round: 0.04, shade: 1.3 });
      });
    }
  }
  // Where one goes out, each with a ball of stone on it.
  private piers(): void {
    const { of } = this, { mouth: { x }, gate: { at, half } } = court, y = at - 0.28;
    const look = { stuff: 'wall', rough: 0.014, round: 0.04, shade: 1.3 } as const;
    for (const c of [x - half - 0.36, x + half + 0.36]) {
      of.piece({ at: [c, y, 0.15], half: [0.46, 0.46, 0.17], ...look });
      of.piece({ at: [c, y, 0.95], half: [0.37, 0.37, 0.68], ...look, shade: 1.2 });
      of.piece({ at: [c, y, 1.7], half: [0.47, 0.47, 0.09], ...look });
      of.turned([c, y, 1.78], CourtWalls.ball, 'wall', { sides: 20, shade: 1.3 });
    }
  }
}
