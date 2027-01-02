import { describe, expect, it } from 'bun:test';
import { SolidPlaces } from '../web/solids/solid-places';
import { SolidStair } from '../web/solids/solid-stair';
import { type SolidPlace, type Steps, stuffs, type V } from '../web/solids/solid-types';
import { Solids } from '../web/solids/solids';

// What the eye comes to first at a place on the page, by so much as what is a square higher is drawn further up it: in
// squares across, and down the page.
class Looked {
  private readonly cells = new Map<string, { stuff: string; corners: readonly V[] }[]>();
  constructor({ floats, order, stairs }: SolidPlace['solids'], private readonly rise: number) {
    for (let i = 0; i < order.length; i += 3) {
      const corners = [0, 1, 2].map((k): V => {
        const at = order[i + k]! * Solids.wide, [x, y, z] = [floats[at]!, floats[at + 1]!, floats[at + 2]!];
        return [x, y - z * rise, z];
      });
      const face = { stuff: stuffs[Math.round(floats[order[i]! * Solids.wide + 9]!)]!, corners };
      const [xs, ys] = [0, 1].map(k => corners.map(c => c[k]!)) as [number[], number[]];
      if (!stairs.some(({ at: [l, , w] }) => Math.max(...xs) > l && Math.min(...xs) < l + w)) { continue; }
      for (let x = Math.floor(Math.min(...xs)); x <= Math.max(...xs); x++) {
        for (let y = Math.floor(Math.min(...ys)); y <= Math.max(...ys); y++) {
          const cell = `${x} ${y}`, had = this.cells.get(cell);
          if (had) { had.push(face); } else { this.cells.set(cell, [face]); }
        }
      }
    }
  }
  private static up([a, b, c]: readonly V[], x: number, y: number): number | undefined {
    const whole = (b![1] - c![1]) * (a![0] - c![0]) + (c![0] - b![0]) * (a![1] - c![1]);
    if (Math.abs(whole) < 1e-9) { return undefined; }
    const u = ((b![1] - c![1]) * (x - c![0]) + (c![0] - b![0]) * (y - c![1])) / whole;
    const v = ((c![1] - a![1]) * (x - c![0]) + (a![0] - c![0]) * (y - c![1])) / whole;
    return u < 0 || v < 0 || u + v > 1 ? undefined : u * a![2] + v * b![2] + (1 - u - v) * c![2];
  }
  first([x, y, z]: V): { stuff: string; high: number } {
    const row = y - z * this.rise;
    let [found, high] = ['nothing', -Infinity];
    for (const { corners, stuff } of this.cells.get(`${Math.floor(x)} ${Math.floor(row)}`) ?? []) {
      const up = Looked.up(corners, x, row);
      if (up !== undefined && up > high) { [found, high] = [stuff, up]; }
    }
    return { stuff: found, high };
  }
}

// The owner saw strips of the lawn between the steps of the timber stair in the grove (OR-14417).
describe('every stair of a place of solids', () => {
  const ground = new Set(['nothing', 'grass', 'dirt', 'rock', 'pool', 'wet', 'fall']);
  // From high over it and from lower, since the eye is over the middle of the view; and from right above (0).
  const looks = [0, 0.95, 1.15, 1.35];
  // Where on it, on the step there: which is as high as its back, and a little lower.
  const places = (stair: Steps): { place: V; part: number }[] => {
    const on = new SolidStair(new Solids(), stair), all: { place: V; part: number }[] = [];
    for (let part = 0.02; part < 0.99; part += 0.0137) {
      const high = stair.from + stair.rise * (Math.floor(part * stair.many) + 1) / stair.many - 0.05;
      for (const across of [-0.93, -0.6, -0.2, 0.31, 0.7, 0.93]) {
        const [x, y] = on.on(part, across, 0);
        all.push({ part, place: [x, y, high] });
      }
    }
    return all;
  };
  it('is closed: no ground, rock or water is seen between its steps, and none of it lies over them', () => {
    const seen: string[] = [];
    for (const name of SolidPlaces.names) {
      const { solids } = SolidPlaces.of(name)!;
      for (const look of looks) {
        const looked = new Looked(solids, look);
        for (const stair of solids.stairs) {
          for (const { place, part } of places(stair)) {
            const { stuff, high } = looked.first(place);
            // What is higher than the step may be the near edge of a floor that the stair goes down under, or the joint
            // of a wall beside it.
            if (!ground.has(stuff) || high > place[2] && (look || stuff === 'dirt')) { continue; }
            seen.push(`${name}, the stair at ${stair.at.slice(0, 2).map(n => n.toFixed(1)).join()}, ${part.toFixed(2)} of `
              + `the way up, by ${look}: ${stuff}`);
          }
        }
      }
    }
    expect(seen).toEqual([]);
  }, 20_000);
  it('is told of by its place, those of the grove and of the king\'s court among them', () => {
    const many = Object.fromEntries(SolidPlaces.names.map(n => [n, SolidPlaces.of(n)!.solids.stairs.length]));
    expect(many).toMatchObject({ 'palace-court': 1, 'kings-court': 3, 'grove-corner': 4 });
  });
});
