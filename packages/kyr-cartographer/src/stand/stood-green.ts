import { landscapes } from '../landscapes';
import { Chance } from '../chance';
import type { FloorPlan, Point } from '../plan-types';
import { PlanWalls } from '../plan-walls';
import type { StructureFixture, StructureLand } from '../structure-types';

// What grows about a place and in its yards.
export class StoodGreen {
  private readonly out: StructureFixture[] = [];
  private constructor(private readonly chance: Chance) {}
  // In a yard: a tree or two where it is broad enough, and plants and flowers by its walls.
  static yard(squares: readonly Point[], seed: string, land: StructureLand): StructureFixture[] {
    const green = new StoodGreen(new Chance(`${seed} ${squares[0]!.join(' ')}`)), own = new Set(squares.map(p => p.join()));
    const broad = squares.filter(([x, y]) => [-1, 0, 1, 2].every(i => [-1, 0, 1, 2].every(j => own.has(`${x + i},${y + j}`))));
    const edge = squares.filter(([x, y]) => [[1, 0], [0, 1], [-1, 0], [0, -1]].some(([i, j]) => !own.has(`${x + i!},${y + j!}`)));
    const { tall, low, rock } = landscapes[land];
    green.some(broad, Math.min(5, Math.ceil(squares.length / 34)), { kinds: tall.length ? tall : [rock], size: 2 });
    green.some(edge, Math.ceil(edge.length / 4), { kinds: [low, 'flowers', low], size: 1 });
    return green.out;
  }
  private some(from: readonly Point[], n: number, { kinds, size }: { kinds: readonly StructureFixture['kind'][]; size: number }): void {
    for (let i = 0; i < n && from.length; i++) {
      const [x, y] = this.chance.pick(`${size} ${i}`, from);
      this.put(this.chance.pick(`${size} ${i} kind`, kinds), x, y, size);
    }
  }
  private put(kind: StructureFixture['kind'], x: number, y: number, size: number): void {
    if (this.out.some(({ at: [u, v, w] }) => u < x + size && x < u + w && v < y + size && y < v + w)) { return; }
    this.out.push({ kind, at: [x, y, size, size], facing: 1 });
  }
  // The land about a building. Keep its ditch and its approach clear.
  static land(plan: FloorPlan, seed: string, [gx, gy]: Point): StructureFixture[] {
    const green = new StoodGreen(new Chance(`${seed} land`)), { width, height, floor, shapes } = plan;
    if (shapes!.land === 'under') { return []; }
    const { tall, rock } = landscapes[shapes!.land];
    const water = shapes!.marks.filter(m => m.lies === 'water');
    for (let i = 0; i < 260; i++) {
      const x = green.chance.whole(`x ${i}`, 0, width - 3), y = green.chance.whole(`y ${i}`, 0, height - 3);
      if (Math.abs(x + 1 - gx) < 4 && y > gy) { continue; }
      let near = Infinity;
      for (let v = Math.max(0, y - 7); v < Math.min(height, y + 10); v++) {
        for (let u = Math.max(0, x - 7); u < Math.min(width, x + 9); u++) {
          if (floor[v * width + u]) { near = Math.min(near, Math.max(Math.abs(u - x - 0.5), Math.abs(v - y - 1.5))); }
        }
      }
      const by = green.out.some(({ at: [u, v] }) => Math.abs(u - x) < 3 && Math.abs(v - y) < 3);
      if (near < 4 || near > 7 || by) { continue; }
      const corners = [[x, y], [x + 2, y], [x, y + 2], [x + 2, y + 2]] as const;
      if (water.some(m => corners.some(([u, v]) => PlanWalls.holds(m.at, u, v)))) { continue; }
      const stone = shapes!.land === 'shore'
        || green.chance.of(`kind ${i}`) < (shapes!.land === 'forest' ? 0.22 : 0.54);
      green.put(stone ? rock : green.chance.pick(`tree ${i}`, tall), x, y, 2);
    }
    return green.out;
  }
}
