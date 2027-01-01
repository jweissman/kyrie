import type { Box, Point, Side, Structure } from 'kyr-cartographer';
import type { Flight, Laid } from '../arenas/arena-types';
import { Squares, type Rect } from './squares';

// A ward as it is seen from one of its floors: all its floors, and what is built there; and the ground itself, which is
// cut down to the lowest of them, and is a wall about that.
export class WardSeen {
  // kinds: the arena that each of its floors is. own: the one that it is seen from.
  static of({ size, rooms, ways, storeys = [], masses = [] }: Structure, kinds: ReadonlyMap<number, string>,
    own: number): NonNullable<Laid['storeyed']> {
    const [low, next] = storeys, under = [...rooms.filter(r => (r.floor ?? 0) === low!.floor).map(r => r.outline),
      // And what stands on the lowest of them is not in the ground.
      ...masses.filter(m => !m.form && m.from <= low!.up && m.to > low!.up).map(m => m.outline)];
    const ground = this.rects(size, under).map(([x, y, w, h], i) => ({ id: `ground_${i + 1}`, from: low!.up,
      to: next!.up,
      outline: [[x, y], [x + w, y], [x + w, y + h], [x, y + h]] as const, roof: 'flat' as const,
        stuff: 'stone' as const,
      ground: true as const }));
    const ups = new Map(storeys.map(s => [s.floor, s.up]));
    return { up: ups.get(own)!, masses: [...ground, ...masses], stairs: this.stairs({ rooms, ways }, ups),
      all: storeys.map(({ floor, up }) => ({ arena: kinds.get(floor)!, floor, up })) };
  }
  // Each is a way down from the one floor, on the same squares of the other.
  private static stairs({ rooms, ways }: Pick<Structure, 'rooms' | 'ways'>, ups: ReadonlyMap<number, number>): Flight[] {
    const on = new Map(rooms.map(r => [r.id, ups.get(r.floor ?? 0)!]));
    return ways.flatMap(({ id, a, b, down, mouth: [line] }) => {
      if (down === undefined || !b) { return []; }
      const [[x, y], , [right, foot]] = line as unknown as [Point, Point, Point], at: Box = [x, y, right - x, foot - y];
      return [{ id, at, up: (down + 2) % 4 as Side, from: on.get(b)!, to: on.get(a)! }];
    });
  }
  // All that is in none of some outlines, in oblongs: each as wide as it goes, and then as deep.
  private static rects([wide, tall]: Point, without: readonly (readonly Point[])[]): Rect[] {
    const left = new Squares([wide, tall], [[0, 0, wide, tall]]), out: Rect[] = [];
    for (let y = 0; y < tall; y++) {
      for (let x = 0; x < wide; x++) {
        if (without.some(line => this.holds(line, x + 0.5, y + 0.5))) { left.less([[x, y, 1, 1]]); }
      }
    }
    for (let y = 0; y < tall; y++) {
      for (let x = 0; x < wide; x++) {
        let [w, h] = [0, 1];
        while (left.has(x + w, y)) { w++; }
        if (!w) { continue; }
        while (this.row(left, [x, y + h], w)) { h++; }
        left.less([[x, y, w, h]]);
        out.push([x, y, w, h]);
      }
    }
    return out;
  }
  private static row(left: Squares, [x, y]: Point, wide: number): boolean {
    return Array.from({ length: wide }, (_, i) => x + i).every(i => left.has(i, y));
  }
  private static holds(line: readonly Point[], x: number, y: number): boolean {
    return line.reduce((inside, [ax, ay], i) => {
      const [bx, by] = line[(i + 1) % line.length]!;
      return ay > y !== by > y && x < (bx - ax) * (y - ay) / (by - ay) + ax ? !inside : inside;
    }, false);
  }
}
