import type { Point } from 'kyr-cartographer';
import { ArenaBlows, type Figures } from './arena-blows';
import type { ArenaDraws } from './arena-draws';
import type { ArenaGround, Round } from './arena-ground';
import { ArenaThings, type Thing } from './arena-things';
import type { Arena } from './arena-types';

// Two bodies one in the other: which way is out for the first, how deep it is, and from the middle of each to where
// they meet.
interface Met { n: Point; deep: number; arms: readonly [Point, Point] }

// What is loose on a floor and may be struck (OR-14145): each a body of its own weight that flies, slides, turns,
// knocks against walls and against others, is broken by harm, and comes to rest. Only what moves is gone through in a
// tick, so that a hall full of barrels at rest costs nothing. Nothing of it is drawn here, and nothing is left to
// chance but by the key's own draws, so that the same blows leave the same hall.
export class ArenaLoose {
  // How fast a blow sends one pound, in squares a tick, falling with the root of its weight; the fastest anything goes;
  // what is left of its pace after a tick on the floor, and of that into a wall when it comes off it; and how fast it
  // falls.
  private static readonly sends = 2.6;
  private static readonly most = 0.55;
  private static readonly drag = 0.85;
  private static readonly springs = 0.4;
  private static readonly falls = 0.022;
  // The heaviest that is shoved, in pounds.
  private static readonly light = 45;
  // How hard a knock is before it does harm, in squares a tick.
  private static readonly knock = 0.16;
  all: Thing[];
  private tick = 0;
  // How many ticks there have been in which anything moved: while this stands, each lies where it did.
  stirred = 0;
  constructor(private readonly arena: Pick<Arena, 'loose' | 'kinds'>,
    private readonly ground: ArenaGround, private readonly draws: ArenaDraws) {
    this.all = (arena.loose ?? []).map(l => ArenaThings.of(l));
    ground.else = this.out.bind(this);
    ground.heavy = this.heavy.bind(this);
  }
  get awake(): Thing[] { return this.all.filter(t => t.awake); }
  // Where a body that would be at a place is put by what stands there; broken pieces are walked over.
  private out(at: [number, number], wide: number): [number, number] {
    let [x, y] = at;
    for (const t of this.all) {
      if (t.piece !== undefined || t.up > 0.5) { continue; }
      if (Math.abs(t.at[0] - x) > 3.5 || Math.abs(t.at[1] - y) > 3.5) { continue; }
      for (const [fx, fy] of ArenaThings.feet(t)) {
        const far = Math.hypot(x - fx, y - fy), want = wide + t.round;
        if (far >= want) { continue; }
        const [dx, dy] = far > 1e-6 ? [(x - fx) / far, (y - fy) / far] : [0, 1];
        [x, y] = [fx + dx * want, fy + dy * want];
      }
    }
    return [x, y];
  }
  // Whatever is no piece and is not shoved along by whoever walks against it.
  private heavy(): readonly Round[] {
    const { all, stirred, lay } = this;
    if (lay?.all === all && lay.stirred === stirred) { return lay.rounds; }
    const rounds = all.filter(t => t.weight > ArenaLoose.light && t.piece === undefined)
      .flatMap(t => ArenaThings.feet(t).map(([x, y]): Round => [x, y, t.round]));
    this.lay = { all, stirred, rounds };
    return rounds;
  }
  // The same rounds for as long as nothing has moved or been broken.
  private lay?: { all: readonly Thing[]; stirred: number; rounds: readonly Round[] };
  // Whoever walks against something light shoves it along.
  shoved(at: Point, [dx, dy]: Point): void {
    const pace = Math.hypot(dx, dy);
    if (pace < 0.03) { return; }
    for (const t of this.all) {
      if (t.weight > ArenaLoose.light || t.piece !== undefined || this.gap(t, at) > 0.5) { continue; }
      if ((t.at[0] - at[0]) * dx + (t.at[1] - at[1]) * dy <= 0) { continue; }
      const by = 0.5 / (1 + t.weight / 20);
      this.sent(t, [dx * by, dy * by], (this.draws.of('shove', t.name, this.tick) - 0.5) * 0.05);
    }
  }
  private gap(t: Thing, [x, y]: Point): number {
    return ArenaThings.feet(t).reduce((n, [fx, fy]) => Math.min(n, Math.hypot(fx - x, fy - y)), 99) - t.round;
  }
  // What stands hard against a place, if anything does that is whole and on the floor.
  against(at: Point): Thing | undefined {
    return this.all.find(t => t.piece === undefined && t.up <= 0 && this.gap(t, at) < 0.3);
  }
  private sent(t: Thing, [dx, dy]: Point, spin: number): void {
    const x = t.going[0] + dx, y = t.going[1] + dy, part = Math.min(1, ArenaLoose.most / (Math.hypot(x, y) || 1));
    [t.going, t.spin, t.awake, t.moved] = [[x * part, y * part], t.spin + spin, true, true];
  }
  // A blow struck from a place, facing so: whatever is before it is sent off, and may be broken. Whether it met any.
  struck(at: Point, facing: number, by: Figures): boolean {
    let met = false;
    for (const t of [...this.all]) {
      if (!ArenaThings.feet(t).some(f => ArenaBlows.before(at, facing, f, t.round))) { continue; }
      const [dx, dy] = [t.at[0] - at[0], t.at[1] - at[1]], far = Math.hypot(dx, dy) || 1;
      const way = Math.atan2(Math.sin(facing) * 0.6 + dy / far * 0.4, Math.cos(facing) * 0.6 + dx / far * 0.4);
      const pace = Math.min(ArenaLoose.most, ArenaLoose.sends / Math.sqrt(t.weight));
      this.sent(t, [Math.cos(way) * pace, Math.sin(way) * pace], (this.draws.of('spin', t.name, this.tick) - 0.5) * pace);
      // Driven a little way at once, before it goes, so that the blow is seen to land.
      t.at = [t.at[0] + Math.cos(way) * 0.07, t.at[1] + Math.sin(way) * 0.07];
      if (t.weight < 200) { t.rises = pace * 0.4; }
      if (t.piece === undefined) { this.harmed(t, ArenaBlows.harm(this.draws, by, t, 'thing', t.name, this.tick)); }
      met = true;
    }
    return met;
  }
  // The first hit can shake the contents free even if the frame withstands the blow.
  // Later hits break only the frame. A second collision in the same tick cannot break it twice.
  private harmed(t: Thing, harm: number): void {
    if (harm <= 0 || t.left <= 0) { return; }
    t.left -= Math.max(0, harm - t.hard);
    const look = this.arena.kinds?.[t.kind];
    if (t.left > 0 && (t.spilled || !look?.spilled)) { return; }
    const pieces = ArenaThings.pieces(t, look?.broken ?? []);
    if (look?.spilled) { t.spilled = true; }
    for (const p of pieces) {
      const part = look!.broken![p.piece!]!, roll = this.draws.of('way', p.name);
      const way = part.spill ? t.turn + Math.PI * (0.12 + 0.76 * roll) : roll * 2 * Math.PI;
      const pace = (part.from ? 0.55 : 1) * (0.06 + 0.12 * this.draws.of('pace', p.name));
      if (part.from) { p.going = [t.going[0] * 0.12, t.going[1] * 0.12]; }
      this.sent(p, [Math.cos(way) * pace, Math.sin(way) * pace], (this.draws.of('spin', p.name) - 0.5) * 0.5);
      p.rises = (part.from ? 0.6 : 1) * (0.05 + 0.1 * this.draws.of('rise', p.name));
    }
    this.all = [...this.all.filter(o => o !== t || t.left > 0), ...pieces];
    this.stirred++;
  }
  // A tick of all that moves. flown: told of each that flies fast enough to hurt.
  on(flown: (t: Thing, pace: number) => void): void {
    this.tick++;
    const { awake } = this;
    if (awake.length) { this.stirred++; }
    for (const t of awake) {
      [t.was, t.before] = [[t.at[0], t.at[1]], t.turn];
      const pace = Math.hypot(...t.going), steps = Math.max(1, Math.ceil(pace / Math.max(0.08, t.round)));
      for (let i = 0; i < steps; i++) {
        t.at = [t.at[0] + t.going[0] / steps, t.at[1] + t.going[1] / steps];
        if (!t.fixed) { t.turn += t.spin / steps; }
        this.walled(t);
        this.knocks(t);
      }
      this.slowed(t);
      if (pace > 0.1 && t.piece === undefined && t.left > 0) { flown(t, pace); }
    }
  }
  private slowed(t: Thing): void {
    const { drag, falls } = ArenaLoose;
    if (t.up > 0 || t.rises > 0) {
      t.up += t.rises;
      t.rises -= falls;
      if (t.up <= 0) { [t.up, t.rises] = [0, t.rises < -0.08 ? -t.rises * 0.35 : 0]; }
      return;
    }
    [t.going, t.spin] = [[t.going[0] * drag, t.going[1] * drag], t.spin * drag];
    if (Math.hypot(...t.going) < 0.004 && Math.abs(t.spin) < 0.006) {
      [t.going, t.spin, t.awake, t.was, t.before] = [[0, 0], 0, false, t.at, t.turn];
    }
  }
  // Put out of the wall by whichever of its circles is deepest in it, turned by that, and sent off again.
  private walled(t: Thing): void {
    let push: Point = [0, 0], deep = 1e-3, arm: Point = [0, 0];
    for (const f of ArenaThings.feet(t)) {
      const at = this.ground.off(f, t.round), by: Point = [at[0] - f[0], at[1] - f[1]], far = Math.hypot(...by);
      if (far > deep) { [push, deep, arm] = [by, far, [f[0] - t.at[0], f[1] - t.at[1]]]; }
    }
    if (!push[0] && !push[1]) { return; }
    t.at = [t.at[0] + push[0], t.at[1] + push[1]];
    const [nx, ny] = [push[0] / deep, push[1] / deep], into = t.going[0] * nx + t.going[1] * ny;
    if (into >= 0) { return; }
    const back = -into * (1 + ArenaLoose.springs);
    t.going = [t.going[0] + nx * back, t.going[1] + ny * back];
    t.spin += (arm[0] * ny - arm[1] * nx) * back * 0.5;
    this.crashed(t, -into);
  }
  private crashed(t: Thing, pace: number): void {
    if (pace < ArenaLoose.knock || t.piece !== undefined) { return; }
    this.harmed(t, this.draws.die(6, 'crash', t.name, this.tick) + Math.floor(pace * 8));
  }
  // Against the others: both put apart, and the pace between them shared by their weights.
  private knocks(t: Thing): void {
    if (t.piece !== undefined) { return; }
    for (const o of this.all) {
      if (o === t || o.piece !== undefined || Math.abs(o.up - t.up) > Math.max(o.high, t.high)) { continue; }
      if (Math.abs(o.at[0] - t.at[0]) > 6 || Math.abs(o.at[1] - t.at[1]) > 6) { continue; }
      const met = this.met(t, o);
      if (met) { this.shared(t, o, met); }
    }
  }
  // How deep one lies in another, and which way is out.
  private met(t: Thing, o: Thing): Met | undefined {
    let out: Met | undefined;
    const theirs = ArenaThings.feet(o), want = t.round + o.round;
    for (const [x, y] of ArenaThings.feet(t)) {
      for (const [ox, oy] of theirs) {
        const far = Math.hypot(x - ox, y - oy), deep = want - far;
        if (deep <= (out?.deep ?? 1e-3)) { continue; }
        out = { deep, n: far > 1e-6 ? [(x - ox) / far, (y - oy) / far] : [1, 0],
          arms: [[x - t.at[0], y - t.at[1]], [ox - o.at[0], oy - o.at[1]]] };
      }
    }
    return out;
  }
  private shared(t: Thing, o: Thing, { n: [nx, ny], deep, arms }: Met): void {
    const mine = o.weight / (t.weight + o.weight);
    const into = (t.going[0] - o.going[0]) * nx + (t.going[1] - o.going[1]) * ny;
    t.at = [t.at[0] + nx * deep * mine, t.at[1] + ny * deep * mine];
    if (deep * (1 - mine) > 0.002) {
      o.at = [o.at[0] - nx * deep * (1 - mine), o.at[1] - ny * deep * (1 - mine)];
      [o.awake, o.moved] = [true, true];
    }
    if (into >= 0) { return; }
    const back = -into * (1 + ArenaLoose.springs);
    for (const [one, by, [ax, ay]] of [[t, back * mine, arms[0]], [o, -back * (1 - mine), arms[1]]] as const) {
      this.sent(one, [nx * by, ny * by], (ax * ny - ay * nx) * by * 0.5);
    }
    this.crashed(t, -into);
    this.crashed(o, -into);
  }
}
