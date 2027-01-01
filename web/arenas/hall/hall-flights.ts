import type { Point } from 'kyr-cartographer';
import type { Happening } from '../../../src/survival/hall-types';

// A stone in the air: where, which way it goes, how far it has come, and where it ends, once the rules have said so.
export interface Flying { at: Point; way: Point; gone: number; ends?: Point }

// The stones of the slings, flown by the frame from what the rules say of each (OR-14280).
export class HallFlights {
  readonly all = new Map<number, Flying>();
  private static readonly pace = 10;
  clear(): void { this.all.clear(); }
  told(r: Happening): void {
    if (r.kind === 'throws') { this.all.set(r.stone, { at: r.at, way: r.way, gone: 0 }); }
    const stone = r.kind === 'breaks' ? this.all.get(r.stone) : undefined;
    if (stone && r.kind === 'breaks') { stone.ends = r.at; }
  }
  on(ms: number): void {
    const by = HallFlights.pace * ms / 1000;
    for (const [id, stone] of this.all) {
      const { at: [x, y], way, ends } = stone;
      if (ends && (ends[0] - x) * way[0] + (ends[1] - y) * way[1] <= by) { this.all.delete(id); continue; }
      [stone.at, stone.gone] = [[x + way[0] * by, y + way[1] * by], stone.gone + by];
    }
  }
}
