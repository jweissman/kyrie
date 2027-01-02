import type { Point } from 'kyr-cartographer';
import type { Happening } from '../../../src/survival/hall-types';
import type { Box } from '../arena-types';
import type { Lying, Thing } from '../arena-painter';
import { HallFalls } from './hall-falls';
import { HallPiecesDrawn } from './hall-pieces-drawn';

// One that flies: where, and how high; how fast each way and up, in squares to a second; of which stuff and which of
// its shapes; how large; and for how long it has, in milliseconds,
// which is less than none for one that is yet to be thrown up; and how high what it comes down on is.
interface Piece { x: number; y: number; up: number; pace: [number, number, number]; of: Stuff; shape: number;
  size: number; since: number; floor: number }
export type Stuff = 'clay' | 'stone' | 'water';
// What is thrown up at once: where, of what and how many pieces, how fast, and which way, if not all about.
// down: how far under the floor it is, and after how many milliseconds.
interface Thrown { at: Point; of: Stuff; many: number; pace: number; way?: Point; up?: number;
  down?: { deep: number; after: number } }

// The jars that stand by the walls, and whatever breaks (DR-729, DR-733): a jar into its shards, and chips out of a
// wall that somebody is thrown against or a floor that a club or a fire comes down on. The rules say that it broke;
// how the pieces fly is the page's alone.
export class HallPieces {
  private readonly jars = new Map<number, Point>();
  private all: Piece[] = [];
  private many = 0;
  // No more of them at once; how fast they fall, how much of it they keep as they strike the floor; and when they begin
  // to go, and have, in milliseconds.
  private static readonly most = 140;
  private static readonly falls = 17;
  private static readonly keeps = 0.38;
  private static readonly lasts = { from: 900, to: 1500 } as const;
  clear(): void { this.jars.clear(); this.all = []; }
  told(r: Happening, still: boolean): void {
    if (r.kind === 'jars') { for (const { jar, at } of r.all) { this.jars.set(jar, at); } }
    if (r.kind === 'shatters') { this.jars.delete(r.jar); }
    if (still) { return; }
    if (r.kind === 'shatters') { this.throws({ at: r.at, of: 'clay', many: 13, pace: 3.4, way: r.way, up: 0.35 }); }
    if (r.kind === 'slams' && r.hard > 0.5) {
      const back: Point = [-r.way[0] * 0.6, -r.way[1] * 0.6];
      this.throws({ at: r.at, of: 'stone', many: Math.min(9, Math.round(r.hard * 3.5)), pace: 2.4, way: back, up: 0.4 });
    }
    if (r.kind === 'tumbles') { this.throws({ at: r.at, of: 'stone', many: 8, pace: 2.6, way: r.way }); }
    if (r.kind === 'sinks') {
      const after = HallFalls.sinks(r.deep), far = r.pace * after / 1000;
      this.throws({ at: [r.at[0] + r.way[0] * far, r.at[1] + r.way[1] * far], of: 'water', many: 26, pace: 4.2, up: 0.1,
        down: { deep: r.deep, after } });
    }
    if (r.kind === 'smites') { this.throws({ at: r.at, of: 'stone', many: 12, pace: 3.6 }); }
    if (r.kind === 'treads') { this.throws({ at: r.at, of: 'stone', many: 18, pace: 4.6 }); }
    if (r.kind === 'bursts') { this.throws({ at: r.at, of: 'stone', many: 22, pace: 6.5 }); }
  }
  private chance(n: number): number {
    const at = Math.sin(this.many * 12.9898 + n * 78.233) * 43758.5453;
    return at - Math.floor(at);
  }
  private throws({ at: [x, y], of, many, pace, way: [wx, wy] = [0, 0], up = 0.1,
    down: { deep, after } = { deep: 0, after: 0 } }: Thrown): void {
    for (let i = 0; i < many; i++) {
      this.many++;
      const turn = this.chance(1) * 2 * Math.PI, out = pace * (0.35 + 0.65 * this.chance(2));
      this.all.push({ x: x + Math.cos(turn) * 0.12, y: y + Math.sin(turn) * 0.12,
        up: up * (0.4 + this.chance(3)) - deep, of, floor: -deep,
        pace: [(Math.cos(turn) * 0.6 + wx) * out, (Math.sin(turn) * 0.6 + wy) * out,
          pace * (0.5 + 0.9 * this.chance(4)) * (of === 'water' ? 1.5 : 1)],
        shape: Math.floor(this.chance(5) * 4), size: (of === 'clay' ? 0.5 : 0.32) + (of === 'clay' ? 0.8 : 0.5) * this.chance(6) ** 2, since: -after });
    }
    this.all = this.all.slice(-HallPieces.most);
  }
  on(ms: number): void {
    const s = ms / 1000, { falls, keeps, lasts } = HallPieces;
    for (const one of this.all) {
      const { pace } = one;
      one.since += ms;
      if (one.since < 0) { continue; }
      pace[2] -= falls * s;
      one.x += pace[0] * s; one.y += pace[1] * s; one.up += pace[2] * s;
      if (one.up > one.floor) { continue; }
      // What falls in water is gone in it.
      if (one.of === 'water') { one.since = lasts.to; }
      one.up = one.floor;
      pace[2] = pace[2] < -1 ? -pace[2] * keeps : 0;
      pace[0] *= pace[2] ? 0.6 : 0.8; pace[1] *= pace[2] ? 0.6 : 0.8;
    }
    this.all = this.all.filter(one => one.since < lasts.to);
  }
  // The jars that stand yet, as what is loose lies, for a place that has such in the round.
  lying(kind: string): Lying[] { return [...this.jars.values()].map(at => ({ kind, at, up: 0, turn: 0 })); }
  // Those in view: from its left and upper edge to its right and lower. jars: whether they are drawn by pictures too.
  things([l, t, r, b]: Box, jars = true): Thing[] {
    const { from, to } = HallPieces.lasts, out: Thing[] = [];
    for (const at of jars ? this.jars.values() : []) {
      if (at[0] > l - 1 && at[0] < r + 1 && at[1] > t - 1 && at[1] < b + 2) { out.push(HallPiecesDrawn.jar(at)); }
    }
    for (const { x, y, up, of, shape, size, since, floor } of this.all) {
      if (since < 0 || x < l || x > r || y < t || y > b + 2) { continue; }
      // It turns over for as long as it flies.
      const turned = up > floor ? shape + Math.floor(since / 45) : shape;
      const left = Math.min(1, (to - since) / (to - from));
      out.push(HallPiecesDrawn.piece([x, y], { up, of, shape: turned % 4, size: size * left }));
    }
    return out;
  }
}
