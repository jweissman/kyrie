import { ForestPlan } from '../../src/topology/road/forest-plan';
import { ForestBridge } from './forest-bridge';
import { ForestHedge } from './forest-hedge';
import type { Solids } from './solids';

// What stands on the forest road, at its true size (DR-757): the bridge over the ravine, the stones through the brook,
// and the hedges of the fields.
export class ForestThings {
  constructor(private readonly of: Solids) {}
  put(): void {
    new ForestBridge(this.of).put(); this.stones();
    for (const line of ForestPlan.hedges) { new ForestHedge(line).put(this.of); }
  }
  // Two rows of them, broad and flat, a step apart.
  private stones(): void {
    const { chance: r } = this.of;
    for (let i = 0; i < 9; i++) {
      for (const side of [-1, 1]) {
        const x = 219.3 + i * 1.15 + side * 0.28, size = r.of(0.56, 0.68);
        this.of.turned([x, 54.35 + side * 0.62, -3.4], [[size * 1.1, 0], [size, 1], [size * 0.9, 1.12], [0, 1.15]],
          'rock', { sides: 9, shade: r.of(1, 1.3) });
      }
    }
  }
}
