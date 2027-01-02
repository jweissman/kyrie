import type { Point } from 'kyr-cartographer';
import { ArenaBlows, type Figures } from './arena-blows';
import type { ArenaDraws } from './arena-draws';
import type { ArenaGround } from './arena-ground';

// home: in its hole. still, goes, flees: by the walls. bites: making for whoever is there. fallen: dead.
type Doing = 'home' | 'still' | 'goes' | 'flees' | 'bites' | 'fallen';
export interface Rat { id: number; left: number; hole: Point; at: [number, number]; was: [number, number];
  facing: number; doing: Doing; pace: number; gone: number; before: number; wait: number; bit: number;
  to?: Point; pushed: [number, number] }
// Whoever they keep from: where they are, whether they run, and for how many ticks they have stood still.
export interface Feared { at: Point; runs: boolean; stood: number; figures: Figures }

// The rats of a floor (OR-14145). They keep to the walls, and go in bursts from one place by a wall to another. They
// scatter from whoever runs near them and from a blow, creep nearer to one who stands still, and bite when they have
// nowhere to go, or when three of them are near. Each comes out of a hole and goes back to it. They go by ticks, and by
// draws named for the rat and the tick, so that the same key and the same presses make the same rats.
export class ArenaRats {
  // How far they go in a tick, in squares; how near is near, for each thing they mind; and how wide one is.
  private static readonly pace = { creeps: 0.07, goes: 0.2, flees: 0.27 } as const;
  private static readonly near = { fear: 3.4, band: 3.5, bite: 0.8, sight: 12, hop: 7 } as const;
  static readonly round = 0.2;
  readonly all: Rat[];
  readonly holes: readonly Point[];
  private tick = 0;
  private readonly walls: readonly Point[];
  constructor(private readonly ground: ArenaGround, private readonly draws: ArenaDraws,
    readonly figures: Figures, { many, from }: { many: number; from: Point }) {
    // Where there are none there are no holes, and no wall is gone along to look for them, which was the most of the
    // great hall's being come into (OR-14392).
    this.walls = many ? ground.walls(from) : [];
    // A hole is in the face of a wall, where there is one to be seen.
    const faced = this.walls.filter(w => ground.faced(w));
    this.holes = this.walls.length ? this.apart(from, faced.length > 3 ? faced : this.walls) : [];
    this.all = this.holes.length ? Array.from({ length: many }, (_, id) => this.born(id)) : [];
  }
  // Four holes: the first some way from where one comes in, and each of the others as far as can be from those before.
  private apart(from: Point, walls: readonly Point[]): Point[] {
    const off = walls.filter(w => ArenaRats.far(w, from) > 8 && ArenaRats.far(w, from) < 20);
    const out = [off[Math.floor(this.draws.of('hole') * off.length)] ?? walls[0]!];
    while (out.length < 4) {
      const [next] = walls.map(w => [w, out.reduce((n, h) => Math.min(n, ArenaRats.far(w, h)), 30)] as const)
        .reduce((best, one) => one[1] > best[1] ? one : best);
      out.push(next);
    }
    return out;
  }
  // The first hole has the most of them.
  private born(id: number): Rat {
    const hole = this.holes[id % 2 ? 0 : id / 2 % this.holes.length]!, at: [number, number] = [hole[0], hole[1]];
    return { id, hole, at, was: at, left: this.figures.hp, facing: 0, doing: 'home', pace: 0, gone: 0, before: 0,
      wait: this.draws.die(120, 'out', id, this.tick), bit: 0, pushed: [0, 0] };
  }
  static far(a: Point, b: Point): number { return Math.hypot(a[0] - b[0], a[1] - b[1]); }
  get about(): Rat[] { return this.all.filter(r => r.doing !== 'home'); }
  // A tick of them all; and what harm was done by their bites.
  on(him: Feared): number {
    this.tick++;
    const near = this.all.filter(r => this.up(r) && ArenaRats.far(r.at, him.at) < ArenaRats.near.band).length;
    return this.all.reduce((harm, r) => harm + this.one(r, him, near), 0);
  }
  private up(r: Rat): boolean { return r.doing !== 'home' && r.doing !== 'fallen'; }
  private one(r: Rat, him: Feared, near: number): number {
    [r.was, r.before, r.pace] = [r.at, r.gone, 0];
    this.slid(r);
    if (r.wait > 0) { r.wait--; }
    if (r.doing === 'fallen' || r.doing === 'home') { this.out(r, him); return 0; }
    const far = ArenaRats.far(r.at, him.at);
    if (him.runs && far < ArenaRats.near.fear && r.doing !== 'flees' && r.doing !== 'bites') { this.flees(r, him); }
    if (r.doing === 'bites') { return this.bites(r, him, far); }
    if (r.to) { this.goes(r); } else if (!r.wait) { this.turns(r, him, { far, near }); }
    return 0;
  }
  // Out of its hole again in a while, where nobody stands over it; a dead one's place is taken by another.
  private out(r: Rat, him: Feared): void {
    if (r.wait || ArenaRats.far(r.hole, him.at) < 5) { return; }
    if (r.doing === 'fallen') { Object.assign(r, this.born(r.id)); return; }
    r.doing = 'still';
  }
  // Knocked back, and slowing.
  private slid(r: Rat): void {
    const [x, y] = r.pushed;
    if (Math.hypot(x, y) < 0.02) { return; }
    r.at = this.ground.stood([r.at[0] + x, r.at[1] + y], ArenaRats.round);
    r.pushed = [x * 0.72, y * 0.72];
  }
  private step(r: Rat, to: Point, pace: number): number {
    const [dx, dy] = [to[0] - r.at[0], to[1] - r.at[1]], far = Math.hypot(dx, dy), by = Math.min(pace, far);
    if (far < 1e-3) { return 0; }
    const at = this.ground.stood([r.at[0] + dx / far * by, r.at[1] + dy / far * by], ArenaRats.round);
    const went = ArenaRats.far(at, r.at), turn = Math.atan2(dy, dx) - r.facing;
    r.facing += Math.atan2(Math.sin(turn), Math.cos(turn)) * 0.6;
    [r.at, r.gone, r.pace] = [at, r.gone + went, went];
    return went;
  }
  private goes(r: Rat): void {
    const pace = r.doing === 'flees' ? ArenaRats.pace.flees : r.doing === 'goes' ? ArenaRats.pace.goes : ArenaRats.pace.creeps;
    const went = this.step(r, r.to!, pace), home = r.doing === 'flees' && ArenaRats.far(r.at, r.hole) < 0.4;
    if (went > pace * 0.3 && ArenaRats.far(r.at, r.to!) > 0.15) { return; }
    // There, or stopped: still a while, and longer in its hole.
    [r.to, r.doing] = [undefined, home ? 'home' : 'still'];
    r.wait = home ? 60 + this.draws.die(120, 'home', r.id, this.tick) : 4 + this.draws.die(40, 'still', r.id, this.tick);
  }
  // Places by a wall that it could run straight to, a few of them drawn.
  private places(r: Rat): Point[] {
    const near = this.walls.filter(w => {
      const far = ArenaRats.far(w, r.at);
      return far > 1 && far < ArenaRats.near.hop;
    });
    return near.map(w => [w, this.draws.of('place', r.id, this.tick, w[0], w[1])] as const).sort((a, b) => a[1] - b[1])
      .slice(0, 14).map(([w]) => w).filter(w => this.ground.clear(r.at, w));
  }
  // Away from whoever is there, to its hole if that is off from them; with nowhere further off to go, it turns.
  private flees(r: Rat, him: Feared): void {
    const far = ArenaRats.far(r.at, him.at), home = this.ground.clear(r.at, r.hole) ? [r.hole] : [];
    const places = [...home, ...this.places(r)].filter(w => ArenaRats.far(w, him.at) > far + 0.8);
    const to = places.reduce<Point | undefined>((best, w) =>
      !best || ArenaRats.far(w, him.at) > ArenaRats.far(best, him.at) ? w : best, undefined);
    if (to) { [r.to, r.doing, r.wait] = [to, 'flees', 0]; return; }
    if (far < 1.8 && this.tick > r.bit) { [r.to, r.doing] = [undefined, 'bites']; }
  }
  // What it does next, having stood a while.
  private turns(r: Rat, him: Feared, { far, near }: { far: number; near: number }): void {
    if (near >= 3 && far < ArenaRats.near.band && this.tick > r.bit) { r.doing = 'bites'; return; }
    const still = him.stood > 45 && far < ArenaRats.near.sight, places = this.places(r);
    if (!still) { [r.to, r.doing] = [places[0], 'goes']; return; }
    // Nearer to one who stands, but not yet to their feet.
    const closer = places.map(w => [w, ArenaRats.far(w, him.at)] as const).filter(([, d]) => d < far && d > 1.6);
    const to = closer.reduce<readonly [Point, number] | undefined>((a, b) => !a || b[1] < a[1] ? b : a, undefined)?.[0];
    [r.to, r.doing] = [to ?? this.toward(r, him, far), 'still'];
  }
  // Out from the wall toward them, a little, where there is no wall nearer.
  private toward(r: Rat, { at }: Feared, far: number): Point | undefined {
    const part = Math.min(2, far - 2.2) / far;
    return part > 0.1 ? [r.at[0] + (at[0] - r.at[0]) * part, r.at[1] + (at[1] - r.at[1]) * part] : undefined;
  }
  private bites(r: Rat, him: Feared, far: number): number {
    if (far > ArenaRats.near.band + 1) { r.doing = 'still'; return 0; }
    if (far > ArenaRats.near.bite) { this.step(r, him.at, ArenaRats.pace.flees); return 0; }
    r.bit = this.tick + 50 + this.draws.die(40, 'again', r.id, this.tick);
    this.flees(r, him);
    if (r.doing === 'bites') { r.doing = 'still'; r.wait = 10; }
    return ArenaBlows.harm(this.draws, this.figures, him.figures, 'rat', r.id, this.tick);
  }
  // A blow struck at a place, facing so: each before it is rolled for, and all of them are driven back from it, as are
  // any others near. Whether it met any, and how many it killed.
  struck(at: Point, facing: number, by: Figures): { met: boolean; dead: number } {
    let dead = 0, met = false;
    for (const r of this.all.filter(one => this.up(one) && ArenaBlows.before(at, facing, one.at, ArenaRats.round))) {
      if (this.hit(r, at, { harm: ArenaBlows.harm(this.draws, by, this.figures, 'him', r.id, this.tick), push: 0.42 })) { dead++; }
      met = true;
    }
    this.scared(at, 4.5);
    return { met, dead };
  }
  // Something flying that goes by or into them: how wide it is, and its harm to any it meets. How many it killed.
  flown(at: Point, wide: number, harm: number): number {
    let dead = 0;
    for (const r of this.all) {
      if (!this.up(r) || ArenaRats.far(r.at, at) > wide + ArenaRats.round) { continue; }
      if (this.hit(r, at, { harm, push: 0.3 })) { dead++; }
    }
    this.scared(at, 2.6);
    return dead;
  }
  // Driven from a place, and hurt; whether it died.
  private hit(r: Rat, at: Point, { harm, push }: { harm: number; push: number }): boolean {
    const far = Math.max(0.1, ArenaRats.far(r.at, at));
    r.pushed = [(r.at[0] - at[0]) / far * push, (r.at[1] - at[1]) / far * push];
    r.left -= harm;
    if (r.left > 0) { return false; }
    [r.doing, r.to, r.wait] = ['fallen', undefined, 600];
    return true;
  }
  // Those near a place run from it, but for any already running.
  private scared(at: Point, reach: number): void {
    const from = { at, runs: true, stood: 0, figures: this.figures };
    for (const r of this.all) {
      if (this.up(r) && r.doing !== 'flees' && ArenaRats.far(r.at, at) < reach) { this.flees(r, from); }
    }
  }
}
