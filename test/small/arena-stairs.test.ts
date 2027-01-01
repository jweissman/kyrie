import { describe, expect, test } from 'bun:test';
import type { Point } from 'kyr-cartographer';
import { ArenaEye } from '../../web/arenas/arena-eye';
import { ArenaLens } from '../../web/arenas/arena-lens';
import { ArenaLevel } from '../../web/arenas/arena-level';
import { ArenaPlay } from '../../web/arenas/arena-play';
import { ArenaStairs } from '../../web/arenas/arena-stairs';
import type { Arena, Flight } from '../../web/arenas/arena-types';

// A street, and a walk four squares over it; a stair from the one to the other that rises to the north, and another
// that rises to the east (OR-14325).
class Stairs {
  static readonly size: [number, number] = [1622, 1138];
  static readonly box = [0, 0, 60, 60] as const;
  static readonly north: Flight = { id: 'north', at: [29, 30, 2, 5], up: 3, from: 0, to: 4 };
  static readonly east: Flight = { id: 'east', at: [10, 30, 5, 2], up: 0, from: 0, to: 4 };
  static arena(up: number): Arena {
    const [, , wide, tall] = this.box;
    return { kind: up ? 'walk' : 'street', box: this.box, picture: { units: [64] }, start: { at: [30, 45] }, wide, tall,
      fine: 2, step: [wide * tall * 4], pointed: [{ name: 'north', what: 'stair', kind: 'stair', of: 'north',
        at: this.north.at, outline: [] }], storeyed: { up, stairs: [this.north, this.east],
        all: [{ arena: 'street', floor: 0, up: 0 }, { arena: 'walk', floor: 1, up: 4 }] } } as unknown as Arena;
  }
  // Where a handful of places of both floors about somebody are on the page, as they go so for so many frames: how far
  // each has gone in every frame.
  static went(up: number, from: Point, way: Point, frames: number): { far: number[]; ups: number[]; turned: number[] } {
    const lens = new ArenaLens(true), { size } = this;
    const all = new Map([0, 4].map(u => [u, new ArenaPlay(this.arena(u))]));
    let play = all.get(up)!, was: Point[] = [], on = up;
    lens.of(this.box, [...size], up);
    play.walk.set(from);
    lens.stands(from, 67);
    play.head(way);
    const out = { far: [] as number[], ups: [] as number[], turned: [] as number[] };
    for (let i = 0; i < frames; i++) {
      play.on(1000 / 60);
      const high = on + play.stairs.lift(play.bearing.at);
      lens.lifts(high);
      lens.follow = play.bearing.at;
      lens.step(1000 / 60);
      const { past } = play;
      if (past) {
        on = play.stairs.other(past);
        const next = all.get(on)!;
        next.steps(play);
        play = next;
        out.turned.push(i);
      }
      const now = [lens.view(play.bearing.at), ...[0, 4].flatMap(u => {
        const seen = ArenaEye.storey(lens, size, u - (on + play.stairs.lift(play.bearing.at)));
        return ([[0, 0], [5, 0], [-5, 0], [0, 4], [0, -4]] as const).map(([a, b]) =>
          seen.view([Math.round(from[0]) + a, Math.round(from[1]) + b]));
      })];
      if (was.length) { out.far.push(...now.map(([x, y], k) => Math.hypot(x - was[k]![0], y - was[k]![1]))); }
      was = now;
      out.ups.push(high);
    }
    return out;
  }
}

describe('a stair of a town', () => {
  test('has whoever is on it as high as the step they stand on, evenly from its foot to its head', () => {
    const [street, walk] = [0, 4].map(up => new ArenaStairs(Stairs.arena(up)));
    expect([34.5, 34, 32.5, 30.5].map(y => street!.lift([30, y])))
      .toEqual([0.4, 0.8, 2, 3.6].map(n => expect.closeTo(n, 5)));
    expect([35 - 1e-9, 32.5, 30.5].map(y => walk!.lift([30, y])))
      .toEqual([-4, -2, -0.4].map(n => expect.closeTo(n, 5)));
    expect([street!.lift([11, 31]), street!.lift([30, 40])]).toEqual([expect.closeTo(0.8, 5), 0]);
  });
  test('moves the picture in no frame more than a walk on the flat does, up or down, and not as the floor is changed', () => {
    const flats = ([[0, -1], [0, 1], [1, 0], [-1, 0]] as const).map(way => Stairs.went(0, [45, 45], way, 100));
    const most = flats.reduce((n, { far }) => far.reduce((a, b) => Math.max(a, b), n), 0);
    const goes = [Stairs.went(0, [30, 38], [0, -1], 160), Stairs.went(4, [30, 27], [0, 1], 160),
      Stairs.went(0, [7, 31], [1, 0], 160), Stairs.went(4, [18, 31], [-1, 0], 160)];
    for (const { far, ups, turned } of goes) {
      expect(turned).toHaveLength(1);
      expect(Math.abs(ups.at(-1)! - ups[0]!)).toBe(4);
      expect(far.reduce((a, b) => Math.max(a, b), 0)).toBeLessThan(most * 1.01);
      // As high as where they stand, and never by a leap.
      for (const [i, up] of ups.slice(1).entries()) { expect(Math.abs(up - ups[i]!)).toBeLessThan(0.2); }
    }
  });
  test('is the one floor and then the other by half way and a little more, and not to and fro for who turns about there', () => {
    const [street, walk] = [0, 4].map(up => new ArenaStairs(Stairs.arena(up)));
    const past = (y: number): boolean[] => [!!street!.past([30, y]), !!walk!.past([30, y])];
    expect([past(34.5), past(32.5), past(30.5)]).toEqual([[false, true], [false, false], [true, false]]);
  });
  test('leaves what stands on the page where it is, whichever floor is told as theirs', () => {
    const lens = new ArenaLens(true), at: Point = [30, 32.6];
    lens.of(Stairs.box, [...Stairs.size], 0);
    lens.stands(at, 67);
    const seen = [0, 4].map(up => {
      const lift = new ArenaStairs(Stairs.arena(up)).lift(at), level = new ArenaLevel(lens);
      lens.lifts(up + lift);
      level.at(lift, Stairs.size);
      // The walk, from the street by the stair, or as the floor they are on.
      const walk = up ? level : ArenaEye.storey(lens, Stairs.size, 4 - (up + lift));
      return [...lens.view(at), ...walk.view([33, 28]), ...level.view(level.on(at))];
    });
    for (const [i, n] of seen[0]!.entries()) { expect(seen[1]![i]!).toBeCloseTo(n, 6); }
  });
  test('is walked on and is no thing to be pressed, and a press on it takes one to its other end', () => {
    expect(new ArenaPlay(Stairs.arena(0)).pointed).toEqual([]);
    const lens = new ArenaLens(true), stairs = new ArenaStairs(Stairs.arena(0));
    lens.of(Stairs.box, [...Stairs.size], 0);
    lens.stands([30, 36], 67);
    const on = (at: Point, up: number): ReturnType<ArenaStairs['seen']> => {
      const point = ArenaEye.storey(lens, Stairs.size, up).view(at);
      return stairs.seen(z => ArenaEye.storey(lens, Stairs.size, z).square(point));
    };
    expect(on([30, 32.5], 2)).toEqual({ up: 4, at: [30, 29] });
    expect(on([12.5, 31], 2)).toEqual({ up: 4, at: [16, 31] });
    expect(on([40, 40], 0)).toBeUndefined();
  });
});
