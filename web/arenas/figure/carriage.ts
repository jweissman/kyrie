import { Pace } from '../../../src/rules/pace';
import type { Point } from 'kyr-cartographer';
import { ArenaGait } from '../arena-gait';
import type { Body } from '../arena-painter';
import { Halts } from './halts';
import type { V } from './space';

type Way = [number, number];

// How the body of whoever is played comes after them: where they are answers the hand at once, and here their weight is
// brought to it (DR-720). They lean into a start and a turn, and back from a stop; go off from a foot that is under
// them; come to a stand over their feet; and are brought about quickly, by the side that is toward whoever looks on.
// Told by where they are in each picture, and by nothing else.
export class Carriage {
  facing = 0;
  // How far they are bent from upright along the floor: so much to each of their height, east and south.
  readonly leans: Way = [0, 0];
  // How many double steps they have taken, as their feet are drawn; and how much of their full pace they are at.
  gone = 0;
  pace = 0;
  // How far through a stop they are, and the moment of a step that it began at; how far they are turned about by a
  // foot,
  // from 0 to 1; and how far they have come from what they were at before into what they are at now.
  stops?: { from: number; part: number } | undefined;
  turns = 0;
  mixes = 1;
  // What they were drawn at last, which whoever draws them leaves here: a row of the poses; and the one they come from.
  row?: number;
  from?: number | undefined;
  // Where the hand with a light in it was when they were last asked after, and as they went from one thing to the next
  // (LightHeld).
  hand?: V;
  lent?: V | undefined;
  // How many pictures ago they were last drawn by this: nobody is where it says who is drawn by another painter.
  private since = 9;
  private at?: Point;
  private going: Way = [0, 0];
  private readonly bends: Way = [0, 0];
  private time = 0;
  private isGoing = false;
  // Which way they last ran, how fast, and how long ago; and how long ago they turned about, and by which side.
  private ran = { to: 0, pace: 0, ago: 9 };
  private turned = { ago: 9, side: 0 };
  // In squares to a second: from how fast they go, and run. How soon the body is over its feet again, and how far it is
  // bent by a change of its way; how long a turn is, and until one movement has become another, in seconds.
  private static readonly least = 0.4;
  private static readonly runs = 3;
  private static readonly soon = 16;
  private static readonly bent = 1;
  private static readonly about = 0.17;
  private static readonly mixed = 0.09;
  // A change of way past this is a turn about, by an angle; and as fast as they may be brought round, to a second.
  private static readonly sharp = 1.9;
  private static readonly quick = 34;
  on(body: Body, at: Point, seconds: number): void {
    const was = this.at, past = seconds - this.time, far = was ? Math.hypot(at[0] - was[0], at[1] - was[1]) : 9;
    [this.at, this.time, this.since] = [at, seconds, 0];
    if (past <= 0 && far < 1e-6) { return; }
    // Whoever is set down elsewhere, or was not seen for a while, is simply there.
    if (!was || past <= 0 || past > 0.3 || far > 1.5) { this.set(body); return; }
    const to: Way = [(at[0] - was[0]) / past, (at[1] - was[1]) / past], fast = Math.hypot(...to);
    this.leaning(to, past);
    this.steps(body, [to, fast], past);
    this.faces(body, past);
  }
  next(): void { this.since++; }
  get isDrawn(): boolean { return this.since < 3; }
  private set({ facing, gone, pace }: Body): void {
    [this.facing, this.gone, this.pace, this.isGoing] = [facing, gone, pace, pace > 0];
    [this.stops, this.turns, this.mixes, this.from] = [undefined, 0, 1, undefined];
    for (const way of [this.leans, this.bends, this.going]) { way.fill(0); }
    this.turned = { ago: 9, side: 0 };
  }
  // A change of their way bends them toward it, and a moment after they are upright again: a weight on a spring that
  // comes to rest and does not swing.
  private leaning(to: Way, past: number): void {
    const { soon, bent } = Carriage, many = Math.ceil(past / 0.004), by = past / many;
    for (const k of [0, 1] as const) {
      this.bends[k] += (to[k] - this.going[k]) * bent;
      for (let i = 0; i < many; i++) {
        this.bends[k] -= (2 * soon * this.bends[k] + soon * soon * this.leans[k]) * by;
        this.leans[k] += this.bends[k] * by;
      }
    }
    this.going = to;
  }
  private steps({ pace }: Body, [[x, y], fast]: readonly [Way, number], past: number): void {
    const { least, runs, sharp, about, mixed } = Carriage, { ran, turned } = this;
    ran.ago += past;
    turned.ago += past;
    this.mixes = Math.min(1, this.mixes + past / mixed);
    if (fast < least) { this.rests(past); return; }
    if (!this.isGoing) { this.sets(0.04); }
    this.isGoing = true;
    this.stops = undefined;
    if (fast > runs) {
      const to = Math.atan2(y, x), off = Math.abs(Math.atan2(Math.sin(to - ran.to), Math.cos(to - ran.to)));
      if (off > sharp && ran.ago < 0.2 && turned.ago > about) {
        // By the south, which is toward whoever looks on.
        this.turned = { ago: 0, side: Math.cos(this.facing) > 0 ? 1 : -1 };
        this.sets(0);
      }
      this.ran = { to, pace: fast, ago: 0 };
    }
    this.pace = fast > 4.5 ? 1 : Math.max(pace, Math.min(1, fast / Pace.foot));
    this.gone += fast * past / ArenaGait.of(this.pace).whole;
    this.turns = Math.sin(Math.PI * Math.min(1, this.turned.ago / about) ** 0.6) * 0.85;
  }
  // Goes on from a moment of a step, or the same of the other foot, whichever is nearer.
  private sets(step: number): void {
    this.gone = Math.round((this.gone - step) * 2) / 2 + step;
    this.goesOver();
  }
  private goesOver(): void { [this.from, this.lent, this.mixes] = [this.row, this.hand, 0]; }
  private rests(past: number): void {
    const { ran, stops } = this;
    if (this.isGoing) {
      const steps = Halts.steps, from = Math.round(((this.gone % 1) + 1) % 1 * steps) % steps;
      this.stops = ran.ago < 0.12 ? { from, part: 0 } : undefined;
      if (!this.stops) { this.goesOver(); }
    }
    [this.isGoing, this.pace, this.turns] = [false, 0, 0];
    if (!stops) { return; }
    stops.part += past / Halts.lasts;
    if (stops.part >= 1) { this.stops = undefined; }
  }
  // As their place faces, and no later than they can be brought round to it; a blow is where it is, at
  // once, and so is a casting, which has its fire in the hand (HallBalls).
  private faces({ facing, swing, cast, lies, wields }: Body, past: number): void {
    const { turned } = this, whole = 2 * Math.PI, off = Math.atan2(Math.sin(facing - this.facing), Math.cos(facing
      - this.facing));
    const far = turned.side && Math.abs(off) > 0.5 ? ((off * turned.side) % whole + whole) % whole * turned.side : off;
    if (Math.abs(off) <= 0.5) { turned.side = 0; }
    const least = swing || cast || lies || wields ? 60 : 9;
    const by = Math.min(Carriage.quick, Math.max(least, Math.abs(far) * 20)) * past;
    this.facing = Math.abs(far) <= by ? facing : this.facing + Math.sign(far) * by;
  }
}
