import type { Point } from 'kyr-cartographer';
import { HallShooters } from '../../../src/survival/hall-shooters';
import type { FoeKind, Happening, Missile } from '../../../src/survival/hall-types';

type Breaks = Extract<Happening, { kind: 'breaks' }>;
// A stone or an arrow in the air: where, which way it goes, how far it has come, and how far it goes if nothing stops
// it; how far that is in a second; and where it ends, once the rules have said so.
export interface Flying { what: Missile; at: Point; way: Point; gone: number; far: number; pace: number;
  ends?: Breaks }
// What has come down: where it is, over the floor and so high, and for how many milliseconds. turned: of what is in
// whoever plays, which way it went, as they face: it goes about with them.
export interface Down { what: Missile; at: Point; way: Point; up: number; in: Breaks['in']; since: number;
  turned?: number }

// What is shot from slings and bows, flown by the frame from what the rules say of each (OR-14280), on an arc, and left
// for a while where it comes down: an arrow in the floor, in a wall or in whoever it hit, and a stone on the floor
// (OR-14334).
export class HallFlights {
  readonly all = new Map<number, Flying>();
  down: Down[] = [];
  // How high off the floor one is let go; and how much higher its arc goes, for each square of its way.
  private static readonly high = { from: 0.62, by: 0.065 } as const;
  // For how long it is left there, in milliseconds, and how many there are at the most.
  static readonly lasts = { arrow: { floor: 9000, wall: 9000, body: 5000 },
    stone: { floor: 1600, wall: 900, body: 500 } } as const;
  private static readonly most = 48;
  clear(): void { this.all.clear(); this.down = []; }
  told(r: Happening, facing = 0): void {
    if (r.kind === 'throws') {
      const kind = r.who.split('-')[0] as FoeKind, { pace = 13 } = HallShooters.shoots(kind) ?? {};
      this.all.set(r.stone, { what: r.what, at: r.at, way: r.way, gone: 0, far: r.far, pace });
    }
    const shot = r.kind === 'breaks' ? this.all.get(r.stone) : undefined;
    if (shot && r.kind === 'breaks') { shot.ends = r; }
    this.facing = facing;
  }
  // Which way whoever plays faces, as they are hit.
  private facing = 0;
  // How high one is, and how steeply it goes up there, in squares to a square.
  static arc({ gone, far }: Pick<Flying, 'gone' | 'far'>): { up: number; climbs: number } {
    const { from, by } = HallFlights.high, part = Math.min(1, gone / far), top = 4 * by * far;
    return { up: from * (1 - part) + top * part * (1 - part), climbs: (top * (1 - 2 * part) - from) / far };
  }
  on(ms: number): void {
    for (const down of this.down) { down.since += ms; }
    this.down = this.down.filter(d => d.since < HallFlights.lasts[d.what][d.in]);
    for (const [id, shot] of this.all) {
      const { at: [x, y], way, ends, pace, gone, far } = shot, by = pace * ms / 1000;
      if (ends && (ends.at[0] - x) * way[0] + (ends.at[1] - y) * way[1] <= by) {
        this.all.delete(id);
        this.comes(shot, ends);
        continue;
      }
      // One whose end has not been told of yet waits for it over the floor.
      const goes = ends ? by : Math.min(by, Math.max(0, far - gone));
      [shot.at, shot.gone] = [[x + way[0] * goes, y + way[1] * goes], gone + goes];
    }
  }
  private comes(shot: Flying, { at: [x, y], in: where }: Breaks): void {
    const { what, way, far } = shot, gone = where === 'floor' ? far : shot.gone, deep = where === 'wall' ? 0.3 : 0;
    this.down.push({ what, way, in: where, since: 0, at: [x + way[0] * deep, y + way[1] * deep],
      up: where === 'floor' ? 0 : Math.max(0.35, HallFlights.arc({ gone, far }).up),
      ...where === 'body' && { turned: Math.atan2(way[1], way[0]) - this.facing } });
    if (this.down.length > HallFlights.most) { this.down.shift(); }
  }
}
