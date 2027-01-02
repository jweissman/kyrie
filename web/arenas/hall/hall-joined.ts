import { GroundHeights, Runs, type GroundTold, type Point, type Pointed } from 'kyr-cartographer';
import type { Arena, Flight, Storeyed } from '../arena-types';

// What is asked of each of the storeys to have them as one floor. lies: of that, whatever stands on any of them.
export type Joins = Pick<Arena, 'kind' | 'wide' | 'tall' | 'fine' | 'step' | 'start' | 'spawns' | 'loose' | 'fires'
  | 'stands' | 'people'> & { storeyed?: Storeyed; pointed?: readonly Pointed[]; lies?: readonly Pointed[] };
type Level = Readonly<{ up: number; grid: Uint8Array }>;

// Storeys that lie beside one another, and none over another (Storeyed.beside), as the one floor that a fight is had on
// (DR-772): their stairs are open, and the ground of it is as high as each of them is.
export class HallJoined {
  // How many corners of the ground there are to a square, so that an edge of it is sheer.
  private static readonly fine = 4;
  static of<A extends Joins>(arena: A, find: (kind: string) => Joins | undefined): A {
    const { storeyed } = arena;
    if (!storeyed?.beside) { return arena; }
    const all = storeyed.all.flatMap(({ arena: kind, up }) => {
      const floor = kind === arena.kind ? arena : find(kind);
      return floor ? [{ floor, up }] : [];
    });
    if (all.length < storeyed.all.length) { return arena; }
    const floors = all.map(a => a.floor), { wide, tall, fine, start } = arena;
    const grids = floors.map(f => Runs.laid(f.step, wide * tall * fine ** 2));
    const spawns = floors.flatMap(f => f.spawns ?? []), foot = spawns.find(s => s.steps)?.at;
    return { ...arena, step: Runs.of(Uint8Array.from(grids[0]!, (_, i) => grids.every(g => g[i]) ? 1 : 0)),
      // It is begun at the foot of the stairs, or up in the other storey where that is the one they come from.
      start: storeyed.up || !foot ? start : { at: foot },
      spawns: spawns.filter(s => !s.steps), loose: floors.flatMap(f => f.loose ?? []),
      fires: floors.flatMap(f => f.fires ?? []), stands: floors.flatMap(f => f.stands ?? []),
      people: floors.flatMap(f => f.people ?? []), lies: floors.flatMap(f => f.pointed ?? []),
      storeyed: { ...storeyed, stairs: [], ground: this.ground(all.map(({ up }, i) => ({ up, grid: grids[i]! })),
        arena, storeyed.stairs ?? []) } };
  }
  private static ground(floors: readonly Level[], { wide, tall, fine }: Joins, stairs: readonly Flight[]): GroundTold {
    const given = { floors: floors.slice().sort((a, b) => b.up - a.up), stairs, fine, size: [wide, tall] as const };
    return GroundHeights.told([wide, tall], this.high.bind(this, given), this.fine);
  }
  // How high it is at a corner. An edge is the higher storey's, and it is sheer past it.
  private static high({ floors, stairs, fine, size: [wide, tall] }: { floors: readonly Level[]; fine: number;
    stairs: readonly Flight[]; size: readonly [number, number] }, x: number, y: number): number {
    const flight = stairs.find(({ at: [l, t, w, h] }) => x >= l && y >= t && x <= l + w && y <= t + h);
    if (flight) { return HallJoined.step(flight, [x, y]); }
    const across = wide * fine;
    // Under what stands on a floor it is as high as that floor is about it.
    for (let out = 0; out <= 2 * fine; out += fine / 4) {
      const about = [-1 - out, 0, out].flatMap(a => [-1 - out, 0, out].map(b => [a, b] as const));
      const on = floors.find(({ grid }) => about.some(([a, b]) => {
        const i = Math.round(x * fine) + a, j = Math.round(y * fine) + b;
        return i >= 0 && j >= 0 && i < across && j < tall * fine && !grid[j * across + i];
      }));
      if (on) { return on.up; }
    }
    return 0;
  }
  private static step({ at: [l, t, w, h], up, from, to }: Flight, [x, y]: Point): number {
    return from + (to - from) * [(x - l) / w, (y - t) / h, (l + w - x) / w, (t + h - y) / h][up]!;
  }
}
