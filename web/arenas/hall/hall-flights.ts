import type { Point } from 'kyr-cartographer';
import { HallShooters } from '../../../src/survival/hall-shooters';
import { OverGround, type High } from '../../effects/spells/over-ground';
import type { FoeKind, Happening, Missile } from '../../../src/survival/hall-types';
import { HallHung } from './hall-hung';

// What is shot and lies there afterwards: a spell does not, and is flown by HallHex.
type Thing = Exclude<Missile, 'spell'>;
type Breaks = Extract<Happening, { kind: 'breaks' }>;
// A stone or an arrow in the air: where, which way it goes, how far it has come, and how far it goes if nothing stops
// it; how far that is in a second; and where it ends, once the rules have said so. off: which way it goes from there,
// turned aside by a shield. hangs: it is stopped in the air there.
export interface Flying { by: string; what: Thing; at: Point; way: Point; gone: number; far: number; pace: number;
  ends?: Breaks; off?: Point; hangs?: boolean;
  // from, over: where it was let go, and how much higher over the floor it is than on a level one.
  from?: Point; over?: number }
// What has come down: where it is, over the floor and so high, and for how many milliseconds, which is less than
// nothing until it is there. turned: of what is in whoever plays, which way it went, as they face: it goes about with
// them. lies: of what lies flat, which way, in turns of a circle.
export interface Down { what: Thing; at: Point; way: Point; up: number; in: Breaks['in']; since: number;
  turned?: number; lies?: number }

// What is shot from slings and bows, flown by the frame from what the rules say of each (OR-14280), on an arc, and left
// for a while where it comes down: an arrow in the floor, in a wall or in whoever it hit, and a stone on the floor
// (OR-14334).
export class HallFlights {
  readonly all = new Map<number, Flying>();
  down: Down[] = [];
  readonly hung = new HallHung();
  // How high off the floor one is let go; and how much higher its arc goes, for each square of its way.
  private static readonly high = { from: 0.62, by: 0.065 } as const;
  // For how long it is left there, in milliseconds, and how many there are at the most.
  static readonly lasts = { arrow: { floor: 9000, wall: 9000, body: 5000 },
    stone: { floor: 1600, wall: 900, body: 500 } } as const;
  private static readonly most = 48;
  // How high the floor is, where it is not all of one height.
  high?: High | undefined;
  clear(): void { this.all.clear(); this.hung.clear(); this.down = []; }
  told(r: Happening, facing = 0): void {
    if (r.kind === 'throws' && r.what !== 'spell') {
      const kind = r.who.split('-')[0] as FoeKind, { pace = 13 } = HallShooters.shoots(kind) ?? {};
      this.all.set(r.stone, { by: r.who, what: r.what, at: r.at, way: r.way, gone: 0, far: r.far, pace,
        from: r.at });
    }
    const stops = r.kind === 'hangs' ? this.all.get(r.stone) : undefined;
    if (stops && r.kind === 'hangs') {
      Object.assign(stops, { hangs: true, ends: { kind: 'breaks', stone: r.stone, at: r.at, in: 'floor' } });
    }
    const shot = r.kind === 'breaks' ? this.all.get(r.stone) : undefined;
    if (shot && r.kind === 'breaks') {
      shot.ends = r;
      if (shot.by === this.turned) { HallFlights.glances(shot, r); }
    }
    this.turned = r.kind === 'turned' ? r.who : undefined;
    this.facing = facing;
  }
  // One that would have met whoever plays goes off to a side instead, and lies on the floor there. Each goes to the
  // other side from the last.
  private static glances(shot: Flying, ends: Breaks): void {
    const { way: [x, y] } = shot, { at: [ex, ey], stone } = ends, { off } = HallFlights.glanced;
    const side = stone % 2 ? 0.9 : -0.9;
    shot.off = [-x * 0.44 - y * side, -y * 0.44 + x * side];
    shot.ends = { ...ends, in: 'floor', at: [ex - x * off, ey - y * off] };
  }
  // Whose blow a shield has just taken: what the rules say next is how that ended.
  private turned?: string | undefined;
  // How far before whoever plays that is, and how far off it comes down, in squares; and how long that takes.
  private static readonly glanced = { off: 0.56, far: 1.1, long: 380 } as const;
  // Which way whoever plays faces, as they are hit.
  private facing = 0;
  // How high one is, and how steeply it goes up there, in squares to a square.
  static arc({ gone, far, over = 0 }: Pick<Flying, 'gone' | 'far' | 'over'>): { up: number; climbs: number } {
    const { from, by } = HallFlights.high, part = Math.min(1, gone / far), top = 4 * by * far;
    return { up: over + from * (1 - part) + top * part * (1 - part), climbs: (top * (1 - 2 * part) - from) / far };
  }
  on(ms: number): void {
    for (const down of this.down) { down.since += ms; }
    for (const one of this.hung.on(ms)) { this.down.push(one); }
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
      const { from } = shot, part = shot.gone / far;
      if (from) { shot.over = OverGround.more(this.high, [from, HallFlights.goal(from, way, far)], part, shot.at); }
    }
  }
  private static goal([x, y]: Point, [a, b]: Point, far: number): Point { return [x + a * far, y + b * far]; }
  private comes(shot: Flying, { at: [x, y], in: where, stone }: Breaks): void {
    if (shot.hangs) {
      this.hung.adds(stone, { ...shot, at: [x, y] }, Math.max(0.5, HallFlights.arc(shot).up));
      return;
    }
    const { off, what, way, far } = shot, { far: goes, long } = HallFlights.glanced;
    if (off) {
      this.down.push({ what, way: off, in: 'floor', since: -long, at: [x + off[0] * goes, y + off[1] * goes], up: 0 });
      return;
    }
    const gone = where === 'floor' ? far : shot.gone, deep = where === 'wall' ? 0.3 : 0;
    this.down.push({ what, way, in: where, since: 0, at: [x + way[0] * deep, y + way[1] * deep],
      up: where === 'floor' ? 0 : Math.max(0.35, HallFlights.arc({ gone, far }).up),
      ...where === 'body' && { turned: Math.atan2(way[1], way[0]) - this.facing } });
    if (this.down.length > HallFlights.most) { this.down.shift(); }
  }
}
