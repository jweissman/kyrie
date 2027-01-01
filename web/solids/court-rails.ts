import { court } from './court-measures';
import type { Line, U } from './solid-types';
import type { Solids } from './solids';

// The stone rails of the terrace over a court: posts, and between each two a row of small turned ones under a coping.
export class CourtRails {
  private static readonly baluster: Line = [[0.085, 0], [0.085, 0.05], [0.05, 0.09], [0.095, 0.26], [0.085, 0.34],
    [0.045, 0.5], [0.05, 0.56], [0.085, 0.6], [0.085, 0.66]];
  private static readonly look = { stuff: 'wall', rough: 0.01, round: 0.025, shade: 1.35 } as const;
  constructor(private readonly of: Solids) {}
  put([a, b]: U, y: number): void {
    const { of } = this, { look } = CourtRails, { up } = court, bays = Math.max(1, Math.round((b - a) / 2.9));
    const long = (b - a) / bays;
    for (let i = 0; i <= bays; i++) {
      of.piece({ at: [a + long * i, y, up + 0.48], half: [0.16, 0.16, 0.5], ...look });
      of.piece({ at: [a + long * i, y, up + 1.02], half: [0.21, 0.21, 0.05], ...look });
      if (i < bays) { this.bay([a + long * i, a + long * (i + 1)], y); }
    }
  }
  private bay([a, b]: U, y: number): void {
    const { of } = this, { look, baluster } = CourtRails, { up } = court, long = b - a;
    const many = Math.round((long - 0.4) / 0.36);
    for (let k = 0; k < many; k++) {
      of.turned([a + 0.2 + (long - 0.4) * (k + 0.5) / many, y, up + 0.1], baluster, 'wall', { sides: 8, shade: 1.25 });
    }
    for (const [z, thick] of [[0.06, 0.06], [0.83, 0.07]] as const) {
      of.piece({ at: [a + long / 2, y, up + z], half: [long / 2 - 0.17, 0.14, thick], ...look, fine: 1.4 });
    }
  }
}
