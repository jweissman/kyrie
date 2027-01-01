import { court } from './court-measures';
import { Masonry } from './masonry';
import type { Solids } from './solids';

// The stair from a court of the palace to its terrace, of solid stone to the ground: each step a slab, on courses that
// end under it; and a stone rail on its open side.
export class CourtStair {
  private static readonly look = { stuff: 'wall', round: 0.03, rough: 0.01, shade: 1, whole: true } as const;
  constructor(private readonly of: Solids) {}
  put(): void { this.steps(); this.courses(); this.landing(); this.rail(); }
  private steps(): void {
    const { of, of: { chance: r } } = this, { stair: { foot, top, near, far, many }, up } = court;
    const run = (foot - top) / many, rise = up / (many + 1), middle = (near + far) / 2, half = (far - near) / 2;
    for (let i = 0; i < many; i++) {
      const x = foot - run * (i + 0.5), z = rise * (i + 1);
      of.piece({ at: [x + 0.02, middle, z - 0.07], half: [run / 2 + 0.03, half - 0.1, 0.07], round: 0.025, rough: 0.01,
        fine: 1, stuff: 'paving', fades: 0.45, whole: true, shade: r.of(1.15, 1.3) });
      of.piece({ at: [x, middle - 0.02, z / 2 - 0.07], half: [run / 2, half - 0.08, z / 2 - 0.07], round: 0,
        stuff: 'wall', shade: 0.7, whole: true });
    }
  }
  private courses(): void {
    const { stair: { foot, top, far, landing, many }, up } = court, tall = 0.42, masonry = new Masonry(this.of);
    for (let z = 0; z < up - 0.5; z += tall) {
      const end = foot - ((z + tall + 0.14) * (many + 1) / up - 1) * (foot - top) / many;
      masonry.wall([landing, Math.max(landing + 0.5, end + 0.12)], [far - 0.03, z], [tall], { long: [0.8, 1.3],
        out: [-0.008, 0.008], look: { stuff: 'wall', round: 0.03, rough: 0.014, fine: 0.9, shade: 0.9, whole: true } });
    }
  }
  private landing(): void {
    const { of } = this, { look } = CourtStair, { stair: { top, near, far, landing }, up, lip } = court, y = far - 0.14;
    const [x, middle, half] = [(landing + top) / 2, (near + far) / 2, (far - near) / 2];
    of.piece({ at: [x, middle, up - 0.1], half: [(top - landing) / 2, half + 0.02, 0.1], ...look, stuff: 'paving' });
    of.piece({ at: [x + 0.05, middle - 0.1, up / 2 - 0.1], half: [(top - landing) / 2 - 0.1, half - 0.14,
      up / 2 - 0.1], stuff: 'wall', round: 0, shade: 0.7, whole: true });
    for (const [z, wide, tall] of [[0.45, 0.11, 0.45], [0.95, 0.17, 0.05]] as const) {
      of.piece({ at: [x, y, up + z], half: [(top - landing) / 2, wide, tall], ...look });
      of.piece({ at: [landing + 0.12, (lip + far) / 2 - 0.1, up + z], half: [wide, (far - lip) / 2, tall], ...look });
    }
  }
  private rail(): void {
    const { of } = this, { look } = CourtStair, { stair: { foot, top, far, landing }, up } = court, y = far - 0.14;
    of.beam([foot, y, 0.42], [top - 0.1, y, up + 0.52], [0.24, 0.62], { ...look, fine: 1.2 });
    of.beam([foot + 0.05, y, 0.78], [top - 0.1, y, up + 0.88], [0.34, 0.1], { ...look, shade: 1.15, fine: 1.2 });
    for (const [x, z] of [[foot + 0.12, 0], [landing + 0.16, up]] as const) {
      of.piece({ at: [x, y, z + 0.55], half: [0.24, 0.24, 0.55], ...look });
      of.piece({ at: [x, y, z + 1.14], half: [0.3, 0.3, 0.06], ...look, shade: 1.15 });
    }
  }
}
