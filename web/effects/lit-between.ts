import type { Effect } from './effect-types';
import { LitFigure, type Shadow, type There, type Warm } from './lit-figure';

// One storey's share of it: who tells its light, what burns there, and how near it is, from 0 to 1.
export interface Share { light: LitFigure; fires: readonly Effect[]; part: number }

// The light on somebody who is between two storeys, as on a stair: that of the one goes from them as that of the other
// comes, by how high they are.
export class LitBetween implements Pick<LitFigure, 'shadows' | 'lit'> {
  constructor(private readonly shares: readonly Share[]) {}
  private shaded({ at }: There): number { return this.shares.reduce((n, s) => n + s.part * s.light.shaded(at), 0); }
  private near(there: There): ReturnType<LitFigure['near']> {
    return this.shares.flatMap(({ light, fires, part }) =>
      light.near(there, fires).map(one => ({ ...one, strong: one.strong * part }))).sort((a, b) => b.strong - a.strong);
  }
  shadows(there: There): Shadow[] { return LitFigure.shadows(there, this.shaded(there), this.near(there)); }
  lit(there: There): { dim: number; warm: readonly Warm[] } {
    return LitFigure.lit(this.shaded(there), this.near(there));
  }
}
