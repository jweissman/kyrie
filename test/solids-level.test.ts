import { describe, expect, it } from 'bun:test';
import { SolidPlaces } from '../web/solids/solid-places';
import { type SolidPlace, stuffs, type V } from '../web/solids/solid-types';
import { Solids } from '../web/solids/solids';

interface Face { stuff: string; level: boolean; corners: readonly [V, V, V] }
interface Met { stuff: string; level: boolean; up: number }

// A place of solids, sounded from over it: what is met under a point of its ground, the highest first.
class Sounded {
  // How far apart the points are that are asked.
  private static readonly each = 0.47;
  private readonly cells = new Map<string, Face[]>();
  constructor(private readonly place: SolidPlace) {
    const { solids: { floats, order } } = place, { wide } = Solids;
    for (let i = 0; i < order.length; i += 3) {
      const [a, b, c] = [0, 1, 2].map((k): V => {
        const at = order[i + k]! * wide;
        return [floats[at]!, floats[at + 1]!, floats[at + 2]!];
      }) as [V, V, V];
      // What stands upright is over no point.
      if (Math.abs((b[1] - c[1]) * (a[0] - c[0]) + (c[0] - b[0]) * (a[1] - c[1])) < 1e-6) { continue; }
      const level = Math.max(a[2], b[2], c[2]) - Math.min(a[2], b[2], c[2]) < 0.001;
      this.keep({ stuff: stuffs[Math.round(floats[order[i]! * wide + 9]!)]!, level, corners: [a, b, c] });
    }
  }
  private keep(face: Face): void {
    const [xs, ys] = [0, 1].map(i => face.corners.map(c => c[i]!)) as [number[], number[]];
    for (let x = Math.floor(Math.min(...xs)); x <= Math.max(...xs); x++) {
      for (let y = Math.floor(Math.min(...ys)); y <= Math.max(...ys); y++) {
        const cell = `${x} ${y}`, had = this.cells.get(cell);
        if (had) { had.push(face); } else { this.cells.set(cell, [face]); }
      }
    }
  }
  // How high a face is over a point, where it is over it at all.
  private static up([a, b, c]: Face['corners'], x: number, y: number): number | undefined {
    const whole = (b[1] - c[1]) * (a[0] - c[0]) + (c[0] - b[0]) * (a[1] - c[1]);
    const u = ((b[1] - c[1]) * (x - c[0]) + (c[0] - b[0]) * (y - c[1])) / whole;
    const v = ((c[1] - a[1]) * (x - c[0]) + (a[0] - c[0]) * (y - c[1])) / whole;
    return u < 0 || v < 0 || u + v > 1 ? undefined : u * a[2] + v * b[2] + (1 - u - v) * c[2];
  }
  // The two highest at each point where there are two.
  tops(): { at: string; top: Met; next: Met }[] {
    const { place: { lo, hi }, cells } = this, { each } = Sounded, all: { at: string; top: Met; next: Met }[] = [];
    for (let x = lo[0] + 0.21; x < hi[0]; x += each) {
      for (let y = lo[1] + 0.17; y < hi[1]; y += each) {
        let [top, next]: [Met | undefined, Met | undefined] = [undefined, undefined];
        for (const { corners, stuff, level } of cells.get(`${Math.floor(x)} ${Math.floor(y)}`) ?? []) {
          const up = Sounded.up(corners, x, y);
          if (up === undefined || next && up <= next.up) { continue; }
          const met = { stuff, level, up };
          [top, next] = !top || up > top.up ? [met, top] : [top, met];
        }
        if (top && next) { all.push({ at: `${x.toFixed(1)} ${y.toFixed(1)}`, top, next }); }
      }
    }
    return all;
  }
}

// Of two surfaces that lie nearly as high, the card shows now the one and now the other as the view goes over them: the
// owner saw it on the middle pool of the grove, whose water was as high to the last hair as the rock under it.
describe('the surfaces of a place made of solids', () => {
  const places = SolidPlaces.names.map(name => ({ name, tops: new Sounded(SolidPlaces.of(name)!).tops() }));
  it('lie far enough apart to be told from one another', () => {
    const close = places.flatMap(({ name, tops }) => tops.filter(({ top, next }) => top.level && next.level
      && top.up - next.up < 0.02).map(({ at, top, next }) => `${name} ${at} ${top.stuff} over ${next.stuff}`));
    expect(close).toEqual([]);
  });
  it('leave the bed clear under water, but where a bank comes up through it', () => {
    const shoals = places.flatMap(({ name, tops }) => {
      const water = tops.filter(({ top, next }) => top.stuff === 'pool' && next.stuff !== 'pool');
      const shoal = water.filter(({ top, next }) => top.up - next.up < 0.05).map(({ at, top, next }) =>
        `${name} ${at} ${(top.up - next.up).toFixed(3)} over ${next.stuff}`);
      return shoal.length <= 2 + water.length * 0.1 ? [] : shoal;
    });
    expect(shoals).toEqual([]);
  });
});
