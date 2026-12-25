import { Drainage, type Water } from './drainage';
import { Heights, type Side } from './heights';
import { LandCover, type Cover } from './land-cover';
import { Geology, type Ground } from './geology';

// A region's country as cells: how high each stands, what covers it, and where its water runs. A cell is about three
// miles across, an hour's walk by road.
export interface Land {
  width: number; height: number; heights: number[]; cover: Cover[]; water: Water; coast?: Side;
  // What the ground is made of under its cover, and what is deposited in it (see Geology): a generated country's.
  ground?: Ground;
}

export class Terrain {
  static readonly size = { width: 20, height: 14 };
  // shore: the side the world's shape gives to the sea, if it gives one (see Heights).
  static make(key: string, terrain: string, size = this.size, shore?: Side): Land {
    const relief = Heights.make(key, terrain, size, shore), water = Drainage.make(relief, terrain);
    const cover = LandCover.make(key, terrain, relief, water);
    return { width: relief.width, height: relief.height, heights: relief.heights, cover, water,
      ground: Geology.make(key, terrain, { width: relief.width, cover }),
      ...relief.coast ? { coast: relief.coast } : {} };
  }
  static x(land: Pick<Land, 'width'>, c: number): number { return c % land.width; }
  static y(land: Pick<Land, 'width'>, c: number): number { return Math.floor(c / land.width); }
  static cell(land: Land, x: number, y: number): number { return y * land.width + x; }
  static neighbours(land: Land, c: number): number[] { return Drainage.neighbours(c, land.width, land.height); }
  static distance(land: Land, a: number, b: number): number {
    return Math.abs(this.x(land, a) - this.x(land, b)) + Math.abs(this.y(land, a) - this.y(land, b));
  }
  // Hexes between two cells, the land set out in hexes with every other row half a cell to the east, as the page's
  // map draws it (LandModel.round): what "within two hexes" of a town means.
  static hexes(land: Pick<Land, 'width'>, a: number, b: number): number {
    const [q1, r1] = this.cube(land, a), [q2, r2] = this.cube(land, b), dq = q1 - q2, dr = r1 - r2;
    return (Math.abs(dq) + Math.abs(dr) + Math.abs(dq + dr)) / 2;
  }
  private static cube(land: Pick<Land, 'width'>, c: number): [number, number] {
    const y = this.y(land, c);
    return [this.x(land, c) - (y - (y & 1)) / 2, y];
  }
  static river(land: Land, c: number): number | undefined {
    const i = land.water.rivers.findIndex(r => r.cells.includes(c));
    return i < 0 ? undefined : i;
  }
}
