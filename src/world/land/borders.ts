import { Roads, type Road } from './roads';
import { Terrain, type Land } from './terrain';
import type { Seat } from './settling';

export type Side = 'north' | 'east' | 'south' | 'west';
// Where the land goes on past a region's edge: on each side, the cell nearest that edge which the settlement nearest
// it can best reach, and the old road out to it.
export interface Border { side: Side; seat: number; cell: number; road: Road }

// The roads out of a region. Every side has one, so that whatever lies beyond can be reached from it and it from
// there: where the sea comes to the edge, the road goes to the last of the land on that side.
export class Borders {
  static readonly sides: Side[] = ['north', 'east', 'south', 'west'];
  static readonly steps: Record<Side, [number, number]> = { north: [0, -1], east: [1, 0], south: [0, 1],
    west: [-1, 0] };
  static readonly opposite: Record<Side, Side> = { north: 'south', east: 'west', south: 'north', west: 'east' };
  // From the settlement nearest the side to the cells nearest it; failing that, from the next settlement, and then to
  // cells a little further in. A wall of peaks between Loftymoor's one western town and its western edge left it no
  // road west, and the road across the march from thorn nowhere to come in (found by the autoplay laboratory).
  static make(land: Land, seats: Seat[], built: Set<number>): Border[] {
    return this.sides.flatMap(side => {
      const order = seats.map((s, i) => ({ i, d: this.depth(land, side, s.cell) })).sort((a, b) => a.d - b.d);
      for (const slack of [1, 3, 6]) {
        for (const { i } of order) {
          const from = seats[i]!.cell;
          for (const cell of this.edge(land, side, from, slack)) {
            const route = Roads.route(land, from, cell, built).cells;
            if (route.length) {
              const { cells } = Roads.begun(seats, i, route);
              return [{ side, seat: i, cell, road: Roads.road(land, cells[0]!, cell, cells) }];
            }
          }
        }
      }
      return [];
    });
  }
  // How far a cell lies from a side of the land.
  static depth(land: Land, side: Side, c: number): number {
    const x = Terrain.x(land, c), y = Terrain.y(land, c);
    return { north: y, south: land.height - 1 - y, west: x, east: land.width - 1 - x }[side];
  }
  // The dry cells nearest a side (within `slack` of the nearest), the one nearest the settlement first.
  private static edge(land: Land, side: Side, from: number, slack = 1): number[] {
    const dry = land.cover.map((cover, c) => ({ c, dry: cover !== 'sea' && cover !== 'lake' })).filter(x => x.dry)
      .map(x => x.c);
    const least = dry.reduce((a, c) => Math.min(a, this.depth(land, side, c)), Infinity);
    return dry.filter(c => this.depth(land, side, c) <= least + slack)
      .sort((a, b) => this.depth(land, side, a) - this.depth(land, side, b)
        || Terrain.distance(land, a, from) - Terrain.distance(land, b, from));
  }
}
