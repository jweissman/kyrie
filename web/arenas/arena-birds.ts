import type { Point } from 'kyr-cartographer';
import type { ArenaDraws } from './arena-draws';
import type { ArenaGround } from './arena-ground';
import type { Roost } from './arena-types';

// sleeps: its head under its wing. looks: awake, where it stands. hops: a step or two aside. flies: off the floor.
type Doing = 'sleeps' | 'looks' | 'hops' | 'flies';
// up: how high off the floor; rose: how high it was a tick ago. beats: how far through the beats of its wings, or that
// it has them spread. wait: how many ticks it does what it does yet; alarm: how many until it goes up after another.
export interface Bird { id: number; at: Point; was: Point; up: number; rose: number; facing: number; doing: Doing;
  wait: number; beats: number; alarm: number; roost: number; pace: number; to?: Point | undefined; high: number }
// Whoever they keep from: where they are, how much of their full pace they go at, and whether they strike now.
export interface Comes { at: Point; pace: number; strikes: boolean }

// Birds asleep on a floor. They shift for somebody who walks by, and go up before one who runs, or strikes, and each
// takes up those beside it; they go round over the roofs for a while, and come down together at another place. They go
// by ticks and by draws, as the rats do (ArenaRats).
export class ArenaBirds {
  // In squares: how near one who runs, or strikes, may come; how near one who walks; and how far from the next a bird
  // is that goes up with it.
  private static readonly near = { runs: 3.6, strikes: 4.5, walks: 1.3, next: 5, lands: 7 } as const;
  // More than this much of a full pace is a run.
  private static readonly runs = 0.55;
  // In squares: how far they go in a tick, how far they rise in one, how high they go, and how far about their own
  // place they go round.
  private static readonly flight = { goes: 0.3, rises: 0.15, high: 9, round: 17 } as const;
  // Of the wide turn they make there, how much of it they look ahead.
  private static readonly ahead = 0.7;
  readonly all: Bird[];
  private tick = 0;
  constructor(private readonly roosts: readonly Roost[], private readonly ground: ArenaGround,
    private readonly draws: ArenaDraws) {
    this.all = roosts.flatMap((r, roost) => Array.from({ length: r.many }, (_, i) => ({ roost, i })))
      .map(({ roost }, id) => this.born(id, roost));
  }
  private born(id: number, roost: number): Bird {
    const at = this.place(id, roost);
    return { id, roost, at, was: at, up: 0, rose: 0, facing: this.draws.of('faces', id) * 2 * Math.PI,
      doing: 'sleeps', wait: 0, beats: 0, alarm: 0, pace: 0, high: 0 };
  }
  // Its own place in a roost, none of them on another's.
  private place(id: number, roost: number): Point {
    const { at: [x, y], reach } = this.roosts[roost]!, part = (id * 0.618 + 0.3) % 1;
    const turn = id * 2.4 + roost, far = reach * (0.25 + 0.75 * Math.sqrt(part));
    return this.ground.off([x + far * Math.cos(turn), y + far * Math.sin(turn)], 0.25);
  }
  // Whether any of them is awake, and so may move.
  get astir(): boolean { return this.all.some(b => b.doing !== 'sleeps' || b.alarm > 0); }
  private static far(a: Point, b: Point): number { return Math.hypot(a[0] - b[0], a[1] - b[1]); }
  on(him: Comes): void {
    if (!this.all.length) { return; }
    this.tick++;
    for (const b of this.all) { this.one(b, him); }
  }
  private one(b: Bird, him: Comes): void {
    [b.was, b.rose] = [b.at, b.up];
    if (b.doing === 'flies') { this.flies(b, him); return; }
    const { near, runs } = ArenaBirds, far = ArenaBirds.far(b.at, him.at);
    if (b.alarm ? !--b.alarm : him.pace > runs && far < near.runs || him.strikes && far < near.strikes) {
      this.goes(b, him);
      return;
    }
    if (him.pace > 0.02 && far < near.walks && b.doing !== 'hops') { this.shifts(b, him); }
    if (b.doing === 'hops') { this.hops(b); } else if (b.doing === 'looks' && !--b.wait) { b.doing = 'sleeps'; }
  }
  // Out of the way of one who walks, by about a square.
  private shifts(b: Bird, { at: [x, y] }: Comes): void {
    const away = Math.atan2(b.at[1] - y, b.at[0] - x) + (this.draws.of('aside', b.id, this.tick) - 0.5) * 1.2;
    const to = this.ground.off([b.at[0] + Math.cos(away), b.at[1] + Math.sin(away)], 0.25);
    Object.assign(b, { doing: 'hops', facing: away, to, wait: 12 });
  }
  private hops(b: Bird): void {
    const [x, y] = b.at, [tx, ty] = b.to!;
    b.at = [x + (tx - x) * 0.22, y + (ty - y) * 0.22];
    b.up = 0.1 * Math.abs(Math.sin(b.wait * Math.PI / 4));
    if (!--b.wait) { this.stands(b, b.at); }
  }
  private stands(b: Bird, at: Point): void {
    Object.assign(b, { at, up: 0, doing: 'looks', to: undefined, wait: 90 + this.draws.die(120, 'looks', b.id, this.tick) });
  }
  // Up, and away from whoever comes; and those beside it a moment after.
  private goes(b: Bird, { at: [x, y] }: Comes): void {
    const { near, flight } = ArenaBirds, { draws, tick } = this;
    const away = Math.atan2(b.at[1] - y, b.at[0] - x) + (draws.of('away', b.id, tick) - 0.5) * 1.4;
    Object.assign(b, { doing: 'flies', facing: away, pace: 0.1, alarm: 0, beats: 0, to: undefined,
      high: flight.high + 3 * draws.of('high', b.id, tick), wait: 480 + draws.die(120, 'aloft', b.id, tick) });
    for (const o of this.all) {
      const far = ArenaBirds.far(o.at, b.at);
      if (o.doing !== 'flies' && !o.alarm && far < near.next) {
        o.alarm = Math.ceil(far * 2) + draws.die(5, 'after', o.id, tick);
      }
    }
  }
  private flies(b: Bird, him: Comes): void {
    const { flight, near } = ArenaBirds;
    if (b.wait) { b.wait--; } else { b.to ??= this.down(b, him); }
    // Somebody is there: once more round.
    if (b.to && ArenaBirds.far(b.to, him.at) < near.runs) { [b.to, b.wait] = [undefined, 60]; }
    const { to } = b, far = to ? ArenaBirds.far(b.at, to) : Infinity;
    if (to && far < 0.3 && b.up < 0.3) { this.stands(b, to); return; }
    const [tx, ty] = to ?? this.round(b), turn = Math.atan2(ty - b.at[1], tx - b.at[0]) - b.facing;
    const most = to ? 0.1 + 0.9 / (far + 0.5) : 0.1, by = Math.atan2(Math.sin(turn), Math.cos(turn));
    b.facing += Math.max(-most, Math.min(most, by * 0.3));
    b.pace += (Math.min(flight.goes, 0.05 + far * 0.07) - b.pace) * 0.08;
    b.at = [b.at[0] + Math.cos(b.facing) * b.pace, b.at[1] + Math.sin(b.facing) * b.pace];
    const high = Math.min(b.high, far * 0.55 - 0.1);
    const rises = Math.max(-0.13, Math.min(flight.rises, (high - b.up) * 0.2));
    b.up = Math.max(0, b.up + rises);
    // It beats them as it rises and as it comes to the floor, and now and then between.
    b.beats = rises > 0.02 || far < 2.5 || (this.tick + b.id * 13) % 70 < 24 ? b.beats + 0.6 : 0;
  }
  // The next of the wide turn that they all make about the place that they sleep at first, the one way round.
  private round(b: Bird): Point {
    const { at: [x, y] } = this.roosts[0]!, { ahead, flight } = ArenaBirds;
    const turn = Math.atan2(b.at[1] - y, b.at[0] - x) + ahead, far = flight.round + b.id % 4;
    return [x + far * Math.cos(turn), y + far * Math.sin(turn)];
  }
  // Where they come down: all at one place, which is not the one they left, nor near anybody.
  private down(b: Bird, him: Comes): Point {
    const with_ = this.all.find(o => o.doing === 'flies' && o.to && o.roost !== b.roost)?.roost;
    const free = this.roosts.map((_, i) => i)
      .filter(i => i !== b.roost && ArenaBirds.far(this.roosts[i]!.at, him.at) > ArenaBirds.near.lands);
    b.roost = with_ ?? free[Math.floor(this.draws.of('down', this.tick) * free.length)] ?? b.roost;
    return this.place(b.id, b.roost);
  }
}
