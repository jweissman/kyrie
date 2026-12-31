import { Expressions } from '../rules/expressions';
import { FloorPlans } from './floor-plans';
import type { Cell } from './graph-solver';
import type { GraphPlace, PlaceGraph } from './place-graph';

// How large each room of a large floor is (DR-664), where its author has not said: most are rooms; one to three are
// vast, the heart of it, the hall come to by many ways, the cavern; some are great, and what is kept shut is small. By
// what each is for, by how many ways it has, and by the key: the same for the same key.
export class PlaceSizes {
  // One vast room to so many, three at the most; and of the others that may be, how many are great.
  static readonly vast = { of: 25, most: 3 };
  static readonly great = 0.2;
  private static readonly small: readonly string[] = ['cell', 'cache', 'store'];
  private static readonly large: readonly string[] = ['hall', 'gallery', 'leader', 'den', 'pool', 'books', 'chapel'];

  static of(floor: PlaceGraph, key: string): GraphPlace[] {
    const may = floor.places.filter(p => !p.size && this.large.includes(FloorPlans.use(p.role)))
      .map(p => ({ id: p.id, rank: this.ways(floor, p.id) + this.chance(key, p.id) * 2 }))
      .sort((a, b) => b.rank - a.rank);
    const said = floor.places.filter(p => p.size === 'vast').length, rooms = floor.places.length;
    const vast = said ? 0 : Math.min(this.vast.most, Math.max(1, Math.round(rooms / this.vast.of)));
    const great = vast + Math.round(Math.max(0, may.length - vast) * this.great);
    const at = new Map(may.map((p, i) => [p.id, i]));
    return floor.places.map(p => {
      const n = at.get(p.id) ?? Infinity, small = this.small.includes(FloorPlans.use(p.role));
      return { ...p, size: p.size ?? (n < vast ? 'vast' : n < great ? 'great' : small ? 'closet' : 'room') };
    });
  }
  // The cells a room takes across and down, before it is turned, where it takes more than one.
  static cells(places: readonly GraphPlace[]): Map<string, Cell> {
    return new Map(places.flatMap(({ id, role, size }): [string, Cell][] => size === 'vast' ? [[id, [3, 2]]]
      : size === 'great' ? [[id, FloorPlans.use(role) === 'gallery' ? [2, 1] : [2, 2]]] : []));
  }
  private static ways(floor: PlaceGraph, id: string): number {
    return floor.ways.filter(w => w.a === id || w.b === id).length;
  }
  private static chance(key: string, id: string): number {
    return Math.imul(Expressions.seed(`${key}:size:${id}`), 0x9e3779b1) / 2 ** 32 + 0.5;
  }
}
