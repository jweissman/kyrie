import type { LandChart } from 'kyr-lang';

// The hexes a way goes over between two that are not beside each other, a step at a time, each the neighbour nearest
// the end (neither end among them). The engine's one answer (DR-005): what the map lights of a track walked
// (LandModel.known) is what it draws walked (JourneyCourse). The land is set out in hexes, every other row half a hex
// to the east.
export class LandWalk {
  private static readonly row = Math.sqrt(3) / 2;
  private static readonly steps = [[[1, 0], [-1, 0], [0, -1], [-1, -1], [0, 1], [-1, 1]],
    [[1, 0], [-1, 0], [1, -1], [0, -1], [1, 1], [0, 1]]] as const;
  static between(land: Pick<LandChart, 'width' | 'height'>, from: number, to: number): number[] {
    const out: number[] = [];
    for (let at = from; at !== to;) {
      const left = LandWalk.beside(land, at).map(cell => ({ cell, far: LandWalk.apart(land.width, cell, to) }));
      const step = left.reduce((x, y) => y.far < x.far ? y : x);
      if (step.cell === to || step.far >= LandWalk.apart(land.width, at, to)) { break; }
      out.push(step.cell); at = step.cell;
    }
    return out;
  }
  private static beside({ width, height }: Pick<LandChart, 'width' | 'height'>, cell: number): number[] {
    const x = cell % width, y = Math.floor(cell / width);
    return LandWalk.steps[y % 2 ? 1 : 0].map(([dx, dy]) => [x + dx, y + dy] as const)
      .filter(([a, b]) => a >= 0 && b >= 0 && a < width && b < height).map(([a, b]) => b * width + a);
  }
  // How far apart two hexes' middles stand.
  private static apart(width: number, a: number, b: number): number {
    const [ax, ay] = LandWalk.middle(width, a), [bx, by] = LandWalk.middle(width, b);
    return Math.hypot(ax - bx, ay - by);
  }
  private static middle(width: number, cell: number): [number, number] {
    const y = Math.floor(cell / width);
    return [cell % width + y % 2 / 2, y * LandWalk.row];
  }
}
