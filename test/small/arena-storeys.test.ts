import { describe, expect, test } from 'bun:test';
import type { Point, StructureMass } from 'kyr-cartographer';
import { ArenaEye } from '../../web/arenas/arena-eye';
import { ArenaHidden } from '../../web/arenas/arena-hidden';
import { ArenaLens } from '../../web/arenas/arena-lens';
import { ArenaRoute } from '../../web/arenas/arena-route';
import { ArenaStoreys } from '../../web/arenas/arena-storeys';
import type { ArenaFloors } from '../../web/arenas/arena-floors';
import type { Arena, Way } from '../../web/arenas/arena-types';
import { BuiltMesh } from '../../web/built/built-mesh';
import { PlainFaces } from '../../web/built/plain-faces';
import { WardBuilt } from '../../web/built/ward-built';

// A place built up in storeys, as it is seen from each of them (OR-14321): a yard with a well in the middle of it, a
// bridge over that, and a cellar under it, four squares apart; and a house on the yard as high as the bridge.
class Storeyed {
  static readonly size = [1600, 1100] as const;
  static box(l: number, t: number, r: number, b: number): Point[] { return [[l, t], [r, t], [r, b], [l, b]]; }
  static readonly house: StructureMass = { id: 'house', from: 0, to: 4, outline: this.box(20, 20, 26, 26), roof: 'flat',
    stuff: 'stone' };
  private static readonly all = [['cellar', -4], ['yard', 0], ['bridge', 4]].map(([arena, up], floor) =>
    ({ arena: arena as string, up: up as number, floor }));
  // A stair goes from the south of it to the north.
  private static way(id: string, arena: string, [x, y]: Point): Way {
    return { id, at: [x, y + 3], facing: 3, through: [x - 1, y - 2, 2, 4], to: { arena, way: id } };
  }
  static readonly arenas = new Map<string, Arena>(this.all.map(({ arena: kind, up }) => {
    const deck = { cellar: this.box(10, 10, 30, 30), yard: this.box(0, 0, 40, 40),
      bridge: this.box(0, 12, 40, 16) }[kind]!;
    const spawns = { cellar: [this.way('down', 'yard', [12, 20])], yard: [this.way('down', 'cellar', [12, 20]),
      this.way('up', 'bridge', [5, 20]), this.way('far', 'bridge', [38, 20])],
    bridge: [this.way('up', 'yard', [5, 13]), this.way('far', 'yard', [38, 13])] }[kind]!;
    return [kind, { kind, spawns, box: [0, 0, 40, 40], storeyed: { up, all: this.all, masses: [this.house] },
      pointed: [{ name: kind, what: 'room', kind: 'yard', at: [0, 0, 40, 40], outline: deck,
        ...kind === 'yard' && { holes: [this.box(10, 10, 18, 18)] } }] } as unknown as Arena] as const;
  }));
  static lens(at: Point, scale = 60): ArenaLens {
    const lens = new ArenaLens(true);
    lens.of([0, 0, 40, 40], [...this.size]);
    lens.stands(at, scale);
    return lens;
  }
  static seen(kind: string): ArenaStoreys {
    const none = { laid: () => ({ tiles: [], more: false }) };
    const all = this.all.map(({ arena, up }) => ({ arena: this.arenas.get(arena)!, up, tiles: none, pieces: [] }));
    return ArenaStoreys.of(this.arenas.get(kind)!, { all } as unknown as ArenaFloors)!;
  }
  static press(kind: string, by: Point, on: { arena: string; at: Point }): ReturnType<ArenaStoreys['pressed']> {
    const lens = this.lens(by);
    const up = this.all.find(s => s.arena === on.arena)!.up - this.all.find(s => s.arena === kind)!.up;
    return this.seen(kind).pressed({ lens, size: [...this.size] },
      ArenaEye.storey(lens, this.size, up).view(on.at), by);
  }
}

describe('a place of several storeys', () => {
  const { size } = Storeyed;
  test('has each of them at its own height: what is higher is further up the page and larger, and slides over the rest', () => {
    const lens = Storeyed.lens([20, 20]), ups = [-8, -4, 0, 4, 8].map(up => ArenaEye.storey(lens, size, up));
    const scales = ups.map(s => s.scale), rows = ups.map(s => s.view([20, 20])[1]);
    expect(scales).toEqual([...scales].sort((a, b) => a - b));
    expect(rows).toEqual([...rows].sort((a, b) => b - a));
    expect([ups[2]!.scale, ups[2]!.view([7, 9])]).toEqual([lens.scale, lens.view([7, 9])]);
    for (const s of ups) { expect(s.square(s.view([11, 23])).map(n => Math.round(n * 1e6) / 1e6)).toEqual([11, 23]); }
    // A square to the east, and the bridge has gone further over the page than the yard, and the cellar less.
    const on = Storeyed.lens([21, 20]), went = [-4, 0, 4].map(up =>
      ArenaEye.storey(lens, size, up).view([20, 20])[0] - ArenaEye.storey(on, size, up).view([20, 20])[0]);
    expect(went).toEqual([...went].sort((a, b) => a - b));
  });
  test('is where it was as somebody goes from one to the next, every floor of it', () => {
    const lens = Storeyed.lens([20, 20]), was = [-4, 0, 4].map(up => ArenaEye.storey(lens, size, up).view([13, 17]));
    lens.climbs(4, [0, 0, 40, 40], [20, 20]);
    const now = [-8, -4, 0].map(up => ArenaEye.storey(lens, size, up).view([13, 17]));
    for (const [i, [x, y]] of now.entries()) {
      expect([x - was[i]![0], y - was[i]![1]].map(n => Math.abs(n) < 1e-6)).toEqual([true, true]);
    }
  });
  test('thins what stands before somebody, and that alone, and it comes back in a while and by even steps', () => {
    const hidden = new ArenaHidden([Storeyed.house], 0);
    const left = (at: Point): number => hidden.left([at], 16).get(0) ?? 1;
    // South of it nobody is hidden, nor far to the north.
    expect([left([23, 27]), left([23, 10])]).toEqual([1, 1]);
    const parts = Array.from({ length: 30 }, () => left([23, 18]));
    expect([parts[0]! > 0.8, parts.at(-1)]).toEqual([true, 0]);
    // For a third of a second nothing changes, whatever they step over.
    expect(Array.from({ length: 20 }, () => left([30, 18]))).toEqual(Array<number>(20).fill(0));
    const back = Array.from({ length: 90 }, () => left([30, 18]));
    expect(back.at(-1)).toBe(1);
    expect(Math.max(...back.slice(1).map((n, i) => Math.abs(n - back[i]!)))).toBeLessThan(0.03);
  });
  // Nothing flashes (test/small/no-flash): in and out of its cover ten times in two seconds,
  // a house is thin throughout.
  test('does not flicker by somebody who goes in and out of it', () => {
    const hidden = new ArenaHidden([Storeyed.house], 0), all = Array.from({ length: 150 }, (_, i) =>
      hidden.left([i % 12 < 6 ? [23, 18] : [30, 18]], 16).get(0) ?? 1);
    expect(all.slice(40).every(n => n === 0)).toBe(true);
  });
  test('thins what is over somebody about them, and not where there is only sky', () => {
    const over = (at: Point): number => {
      const seen = Storeyed.seen('yard'), lens = Storeyed.lens(at);
      let hole: readonly number[] | undefined;
      for (let i = 0; i < 40; i++) { ({ hole } = seen.laid({ lens, size, points: 1 }, [at], 16).storeys.over[0]!); }
      return hole?.[3] ?? 0;
    };
    // The bridge is drawn four squares and a half up the page.
    expect([over([5, 10]) > 0.8, over([5, 30])]).toEqual([true, 0]);
  });
  test('takes a press for the floor that is seen there, one storey down or any up, and never for a house or the fog', () => {
    const press = Storeyed.press.bind(Storeyed);
    const at = (p: ReturnType<typeof press>): unknown => p && [p.kind, ...p.at.map(Math.round)];
    expect(at(press('yard', [14, 25], { arena: 'cellar', at: [14, 12] }))).toEqual(['cellar', 14, 12]);
    expect(at(press('yard', [30, 30], { arena: 'bridge', at: [30, 14] }))).toEqual(['bridge', 30, 14]);
    expect(at(press('yard', [30, 30], { arena: 'yard', at: [33, 33] }))).toBeUndefined();
    expect(at(press('bridge', [14, 14], { arena: 'cellar', at: [14, 12] }))).toBeUndefined();
    expect(at(press('yard', [30, 30], { arena: 'yard', at: [23, 24] }))).toBeUndefined();
  });
  test('is gone through by the stairs between, the nearer of two, to wherever was pressed', () => {
    const { arenas } = Storeyed, route = new ArenaRoute(kind => arenas.get(kind), () => true);
    const first = (from: string, at: Point, to: { kind: string; at: Point }): string | undefined =>
      route.first(arenas.get(from)!, at, to)?.id;
    expect([first('yard', [30, 30], { kind: 'bridge', at: [36, 14] }), first('yard', [3, 30], { kind: 'bridge', at: [4, 14] }),
      first('bridge', [6, 14], { kind: 'cellar', at: [20, 20] }), first('yard', [3, 3], { kind: 'moon', at: [1, 1] })])
      .toEqual(['far', 'up', 'up', undefined]);
    // To the end of it, past where it takes whoever is on it.
    expect(ArenaRoute.end(arenas.get('yard')!.spawns![0]!)).toEqual([12, 21.2]);
  });
  test('has the same buildings for the card and for a plain canvas, each between the storeys it goes through', () => {
    const tall: StructureMass = { ...Storeyed.house, id: 'tower', from: -4, to: 9, roof: 'spire' };
    const storeys = [-4, 0, 4].map((up, floor) => ({ up, floor })), masses = [Storeyed.house, tall];
    const card = new WardBuilt(masses, storeys, new BuiltMesh());
    const plain = new WardBuilt(masses, storeys, new PlainFaces());
    const told = ({ parts }: Pick<typeof card, 'parts'>): unknown => parts.map(p => [p.storey, p.mass]);
    expect(told(card)).toEqual([[0, 1], [1, 0], [1, 1], [2, 1]]);
    expect(told(plain)).toEqual(told(card));
  });
});
