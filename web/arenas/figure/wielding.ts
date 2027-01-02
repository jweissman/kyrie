import { ArtsHeld, type Held, type Track } from './arts-held';
import { Joints, type ArmPose, type Pose } from './joints';
import type { V } from './space';
import { SpearHeld, type Speared } from './spear-held';

// What somebody does with the weapon in their right hand, or with one whom they have hold of (HallWields), since so
// many seconds: a stroke, from their right or their left, the third of a row (beat 2) the greatest, which lands so many
// seconds after it was begun, out of a full run (charges), or after the blade has turned a blow (turned); once round,
// or twice, each so long after the last (again); a leap, which comes down after so many seconds; somebody taken hold of
// and lifted, in so many seconds; and thrown; something done with a spear
// (SpearHeld); or nothing but how they stand, or run. was: how they held themselves as
// it began, where they were at something like it still; rests: what they go back to after it.
export type Wielding = ({ does: 'strokes'; side: 1 | -1; beat: number; up: number; charges?: boolean; turned?: boolean }
  | { does: 'circles'; up: number; rounds: number; again: number } | { does: 'leaps'; lasts: number }
  | { does: 'holds'; how: 'planted' | 'charges' }
  | { does: 'spears' } & Omit<Speared, 'since'>
  | { does: 'seizes'; lasts: number } | { does: 'heaves' }) & { since: number; was?: Held | undefined;
    rests?: Held | undefined };

// The strokes of a weapon (DR-737, OR-14369), each in four parts: a wind-up, in which the weight goes back and the
// chest turns away; the cut, led by the hips, with the blade after the hand, so that it is quickest as it lands; what
// is left of its weight, which carries the arm and the chest past it; and the way back, or on into the next. The
// forward foot comes up as it is drawn back, and is down as it lands.
export class Wields {
  // Drawn back, as it lands, and gone through: from their right, from their left, and from over their head.
  private static readonly fore: readonly [Held, Held, Held] = [
    [1.95, 97, 23, 3, 0.75, 0.8, -0.1, 4, 2.6, 0.5, 5, 1, 0],
      [0.2, 79, 37, 0.55, 0.05, -0.15, 0.17, 7, 0, 0.9, 0, 1, 0],
    [-1.3, 60, 29, -2, -0.25, -0.9, 0.26, 8, -2.6, 0.7, 0, 1, 0]];
  private static readonly back: readonly [Held, Held, Held] = [
    [-1.55, 82, 19, -2.9, 0.4, -0.95, 0.02, 5, -2.4, 0.2, 5, 1, 0],
      [0.25, 80, 37, -0.15, 0, 0, 0.15, 7, 0, 0.8, 0, 1, 0],
    [1.8, 90, 31, 2.5, 0.35, 0.8, 0.04, 5, 2.4, 1, 0, 1, 0]];
  private static readonly over: readonly [Held, Held, Held] = [
    [1.1, 114, 12, 3.1, 0.9, 0.7, -0.2, 2, 1.5, 0.6, 9, 1, 0.5],
      [0.1, 72, 38, 0.3, -0.1, -0.2, 0.36, 12, 0, 0.8, 0, 1, 0.4],
    [-1.1, 40, 31, -1.7, -0.45, -0.95, 0.46, 15, -2.4, 0.9, 0, 1, 0]];
  // One who is taken hold of: reached for, heaved up, held overhead, drawn back; and thrown, and after it.
  private static readonly grips: Track = [
    [0.25, [0.1, 46, 30, 0.6, 0.5, 0.1, 0.5, 13, 0, 0, 0, 1, 1]],
      [0.62, [0.1, 92, 20, 0.9, 0.9, 0, 0.02, 9, 0, 0, 0, 1, 1]],
    [1, [0.1, 117, 4, 2.4, 0.9, 0.15, -0.2, 3, 0, 0, 5, 1, 1]]];
  private static readonly throws: Track = [
    [0.07, [0, 103, 33, 0.5, 0.6, -0.15, 0.28, 7, 0, 0, 0, 1, 1]],
      [0.16, [-0.2, 66, 37, -0.3, 0, -0.35, 0.5, 12, 0, 0.3, 0, 1, 0.9]],
    [0.3, [-0.1, 58, 32, -0.2, -0.1, -0.25, 0.34, 9, 0, 0.3, 0, 1, 0.5]]];
  private static readonly rest: Held = [0.9, 60, 24, 0.3, -0.5, 0, 0, 2, 0, 0, 0, 0, 0];
  // In seconds: how long the cut is, before it lands and after; for how long the blade goes on, more and more slowly;
  // how long it takes to come back from there; and how soon they are out of what they were at before.
  private static readonly takes = { cuts: 0.075, through: 0.085, hangs: 0.14, back: 0.26, mixes: 0.07,
    settles: 0.2 } as const;
  // How long before the blade would land they begin to go round, and how long after it they have, in seconds.
  private static readonly rounds = { from: 0.14, to: 0.14 } as const;
  // How long they are at it, in seconds, if nothing comes after.
  static lasts(what: Wielding): number {
    const { through, hangs, back } = this.takes, after = through + hangs + back;
    switch (what.does) {
      case 'strokes': return what.up + after;
      case 'circles': return what.up + (what.rounds - 1) * what.again + this.rounds.to + after;
      case 'leaps': return what.lasts + after;
      case 'seizes': return what.lasts + 0.3;
      case 'holds': return Infinity;
      case 'spears': return SpearHeld.lasts(what);
      default: return 0.3 + back;
    }
  }
  // How far round all of them has gone, as an angle by the compass: from their right to their left, and so to where
  // they began.
  static spun(what: Wielding | undefined): number {
    if (what?.does !== 'circles') { return 0; }
    const { from, to } = this.rounds, { up, rounds, again, since } = what, long = from + to + (rounds - 1) * again;
    const part = Math.max(0, Math.min(1, (since - up + from) / long));
    return part === 1 ? 0 : -2 * Math.PI * rounds * (0.7 * part + 0.3 * this.soft(part));
  }
  private static between(a: Held, b: Held, t: number): Held {
    return a.map((n, i) => n + (b[i]! - n) * t) as unknown as Held;
  }
  private static soft(u: number): number { const v = Math.max(0, Math.min(1, u)); return v * v * (3 - 2 * v); }
  // How they hold themselves at a moment of it.
  static held(what: Wielding): Held {
    const now = this.now(what), { was, since } = what;
    const mixes = what.does === 'holds' ? this.takes.settles : this.takes.mixes;
    return was && since < mixes ? this.between(was, now, this.soft(since / mixes)) : now;
  }
  private static now(what: Wielding): Held {
    if (what.does === 'strokes') { return this.stroke(what, this.moments(what)); }
    if (what.does === 'circles') {
      const { up, rounds, again, since } = what, last = (rounds - 1) * again;
      // Held out for as long as they go round.
      return this.stroke({ up, rests: what.rests, since: since < up ? since : Math.max(up, since - last) },
        ArtsHeld.round);
    }
    if (what.does === 'holds') { return ArtsHeld[what.how]; }
    if (what.does === 'leaps') { return this.leap(what, what.lasts); }
    if (what.does === 'spears') { return SpearHeld.held(what, what.rests ?? this.rest); }
    const all = what.does === 'seizes' ? this.grips : this.throws,
      at = what.since / (what.does === 'seizes' ? what.lasts : 1);
    const [when, last] = all.at(-1)!, rest = what.rests ?? this.rest;
    if (at > when) {
      return what.does === 'seizes' ? last : this.between(last, rest, this.soft((at - when) / this.takes.back));
    }
    return this.along(all, at, what.does === 'heaves' ? this.grips.at(-1)![1] : this.rest);
  }
  // At a moment of such a track, from how they were before the first of them.
  private static along(all: Track, at: number, from: Held): Held {
    const n = all.findIndex(([when]) => when >= at), [before, a] = all[n - 1] ?? [0, from], [when, b] = all[n]!;
    return this.between(a, b, this.soft((at - before) / (when - before)));
  }
  private static moments({ side, beat, charges, turned }: Extract<Wielding, { does: 'strokes' }>):
  readonly [Held, Held, Held] {
    if (turned) { return [ArtsHeld.turned, this.back[1], this.back[2]]; }
    return charges ? [ArtsHeld.charges, this.fore[1], this.fore[2]] : beat > 1 ? this.over
      : side > 0 ? this.fore : this.back;
  }
  private static leap({ since, rests = this.rest }: Wielding, lasts: number): Held {
    const { through, hangs, back } = this.takes, t = since - lasts, { leap, landed } = ArtsHeld;
    if (t < 0) { return this.along(leap, since / lasts, this.rest); }
    if (t < through) { return this.between(leap.at(-1)![1], landed, 1 - (1 - t / through) ** 2); }
    return this.between(landed, rests, this.soft((t - through - hangs) / back));
  }
  private static stroke({ up, since, rests = this.rest }: Pick<Wielding, 'since' | 'rests'> & { up: number },
    [drawn, lands, gone]: readonly [Held, Held, Held]): Held {
    const { cuts, through, hangs, back } = this.takes;
    const begins = Math.max(0.03, up - cuts), t = since - up;
    // Drawn back at once, and then a little further and slower, as a spring is.
    if (since < begins) { return this.between(rests, drawn, 1 - (1 - since / begins) ** 2.4); }
    if (t < 0) { return this.between(drawn, lands, ((since - begins) / (up - begins)) ** 1.7); }
    if (t < through) { return this.between(lands, gone, t / through); }
    // Carried on by its own weight.
    const past = gone.map((n, i) => n + (i < 7 ? (n - lands[i]!) * 0.16 : 0)) as unknown as Held;
    if (t < through + hangs) { return this.between(gone, past, 1 - (1 - (t - through) / hangs) ** 2); }
    return this.between(past, rests, this.soft((t - through - hangs) / back));
  }
  // All of that upon whatever their legs are at. still: where they stand, and their feet are its own too.
  static pose(pose: Pose, what: Wielding, still: boolean): Pose {
    const [round, high, out, to, rise, twist, lean, down, sway, left, step, given, both] = this.held(what);
    const [one, other] = pose.arms, was: V = pose.right ?? [0.2, 0.7, -0.5], less = 1 - given, flat = Math.cos(rise);
    const hand: V = [7 + Math.sin(round) * out, Math.cos(round) * out, high - down * 0.6];
    const blade: V = [Math.sin(to) * flat, Math.cos(to) * flat, Math.sin(rise)];
    // The other hand is flung back against the blow, or has hold with this one.
    const free: V = [-22 - 6 * left, 12 - 26 * left, 74 - 8 * left], has: V = [hand[0] - 15, hand[1] + 2, hand[2]];
    const across = what.does === 'spears' ? SpearHeld.shields(what) : 0;
    const held = free.map((n, i) => n + (has[i]! - n) * both + (this.across[i]! - n) * across) as unknown as V;
    return { ...pose, down: (pose.down ?? 0) + down * given * (still ? 1 : 0.5), lean: (pose.lean ?? 0) + lean * given,
      twist: (pose.twist ?? 0) * less + twist * given, sway: (pose.sway ?? 0) + sway * given * (still ? 1 : 0.4),
      nod: (pose.nod ?? 0) - lean * 0.5 * given, look: -twist * 0.25 * given,
      ...what.does === 'spears' && { left: this.before.map((n, i) => n * (0.3 + 0.7 * across) + (i === 2 ? 1 : 0)) as unknown as V },
      arms: [Wields.arm(one, held, given), Wields.arm(other, hand, given)],
      right: was.map((n, k) => n * less + blade[k]! * given) as unknown as V,
      feet: this.aloft(what) ? ArtsHeld.tucked(pose.feet, this.aloft(what))
        : still ? this.feet(pose.feet, { step, given, twist }) : pose.feet };
  }
  // How far their legs are drawn up, who are off the floor.
  private static aloft(what: Wielding): number {
    return what.does === 'spears' ? SpearHeld.tucked(what)
      : what.does === 'leaps' && what.since < what.lasts ? Math.sin(Math.PI * what.since / what.lasts) ** 0.6 : 0;
  }
  // Where the left hand is that has a shield before the whole of the breast.
  private static readonly across: V = [-2, 31, 57];
  // And how far its top is to them, for it to be seen from above.
  private static readonly before: V = [0, -0.8, 0];
  private static arm(own: ArmPose, to: V, given: number): ArmPose {
    const { to: had, by = had ? 1 : 0 } = own;
    return had ? { ...own, to: had.map((n, i) => n + (to[i]! - n) * given) as unknown as V, by: by + (1 - by) * given }
      : { ...own, to, by: given };
  }
  // The left foot before them, which comes up and is set down further on; and the right behind, whose heel comes off
  // the floor as the hips go round.
  private static feet([one, other]: Pose['feet'], { step, given, twist }: Record<'step' | 'given' | 'twist',
    number>): Pose['feet'] {
    const less = 1 - given, heel = Math.max(0, -twist);
    return [{ ahead: one.ahead * less + (16 - step * 1.4) * given, up: step * given, wide: 3,
      toe: step * 0.05 * given },
      { ahead: other.ahead * less - 15 * given, up: 2.4 * heel * given, wide: 4, toe: -0.5 * heel * given,
        turn: 0.35 * given }];
  }
  // Where the blade is from, in its hilt, and to, at its point: to the right of them, before them and up, in hundredths
  // of a square, for somebody who stands. long: how far that is.
  static blade(pose: Pose, what: Wielding, long = 45): readonly [V, V] {
    const { arms: [, { hand }], pose: { right = [0, 1, 0] } } = new Joints(0, this.pose(pose, what, true));
    const [x, y, z] = right, by = long / Math.hypot(x, y, z);
    return [[hand[1], hand[0], hand[2]], [hand[1] + x * by, hand[0] + y * by, hand[2] + z * by]];
  }
}
