import type { Point } from 'kyr-cartographer';
import type { Happening } from '../../../src/survival/hall-types';
import type { Effect } from '../../effects/effect-types';
import { FireParts as F } from '../../effects/spells/fire-parts';
import { MagicMissile } from '../../effects/spells/missile';
import type { Piece } from '../../effects/spells/piece';
import type { Aloft } from './hall-arc';
import type { End, Meets } from './hall-bolts';

type Told<K extends Happening['kind']> = Extract<Happening, { kind: K }>;
// One part of a missile's way: up to where it hangs, or down on somebody (on); from when on, and for how long, in
// seconds.
interface Leg { from: Aloft; to: Aloft; begins: number; lasts: number; on?: string }
// on: whom it is for, until it turns down; late: how long after the first it leaves the hand; since: how long ago they
// were let go, in seconds.
interface Soaring { id: number; on: string; late: number; since: number; legs: Leg[]; ends?: End }
type Came = { ends: End; way: Point; met: Aloft };

// The missiles of the signature (OR-14388): they leave the hand together, spread as they go up, hang there and turn
// their heads down, and fall, faster and faster, each on somebody. Where one is at any time is read from its legs.
export class HallVolley {
  private all: Soaring[] = [];
  // How high they hang, and how far out toward whom they are for, the more of them the further; and how much later the
  // last leaves than the first.
  private static readonly hangs = { up: 3.1, more: 0.7, least: 0.9, part: 0.3, most: 3.2 } as const;
  private static readonly late = 0.1;
  // How much later than the rules have it one is seen to strike, in seconds, so that none waits there.
  private static readonly told = 0.04;
  constructor(private readonly where: (id: string) => Point | undefined,
    private readonly meets: (id: string) => Meets) {}
  clear(): void { this.all = []; }
  soars({ bolts, lasts }: Told<'soars'>, from: Aloft): void {
    const { hangs, late } = HallVolley, wide = 1 + bolts.length / 50;
    for (const [i, { bolt: id, on }] of bolts.entries()) {
      const [a, b] = F.own(`soars/${id}`), [x, y] = from.at, [tx, ty] = this.where(on) ?? from.at;
      const far = Math.hypot(tx - x, ty - y) || 1, out = Math.min(hangs.most, (hangs.least + far * hangs.part) * wide);
      const turn = Math.atan2(ty - y, tx - x) + (a / 32 - 1) * 0.35, wait = late * i / bolts.length;
      const to = { at: [x + Math.cos(turn) * out, y + Math.sin(turn) * out * 0.7] as Point,
        up: hangs.up + hangs.more * (b / 32 - 1) };
      this.all.push({ id, on, late: wait, since: 0, legs: [{ from, to, begins: wait, lasts: lasts - wait * 0.5 }] });
    }
  }
  dives({ bolt, on, lasts }: Told<'dives'>): void {
    const one = this.all.find(s => s.id === bolt), at = this.where(on);
    if (!one || !at) { return; }
    one.legs.push({ from: HallVolley.at(one, one.since), to: { at, up: this.meets(on).up }, begins: one.since,
      lasts: lasts + HallVolley.told, on });
  }
  // What the rules say came of one.
  ends(id: number, ends: End): void {
    const one = this.all.find(s => s.id === id);
    if (one) { one.ends = ends; }
  }
  on(ms: number): Came[] {
    const over: Came[] = [];
    for (const one of this.all) {
      const leg = one.legs.at(-1)!, at = leg.on && this.where(leg.on);
      one.since += ms / 1000;
      if (at) { leg.to = { at, up: leg.to.up }; }
      if (one.ends && one.since >= leg.begins + leg.lasts) {
        const { from: { at: [x, y] }, to: { at: [a, b] } } = leg, off = Math.hypot(a - x, b - y) || 1;
        over.push({ ends: one.ends, way: [(a - x) / off, (b - y) / off], met: leg.to });
      }
    }
    this.all = this.all.filter(s => !s.ends || s.since < s.legs.at(-1)!.begins + s.legs.at(-1)!.lasts);
    for (const [i, { ends }] of over.entries()) { ends.last = !this.all.length && i === over.length - 1; }
    return over;
  }
  // Where one is at a time: up soon and then slower; still; and down, over the top of its way and then steeply.
  private static at({ legs }: Soaring, now: number): Aloft {
    const leg = legs.findLast(l => now >= l.begins) ?? legs[0]!, { from, to, begins, lasts, on } = leg;
    const u = Math.max(0, Math.min(1, (now - begins) / lasts));
    const [along, high] = on === undefined ? [1 - (1 - u) ** 2, 1 - (1 - u) ** 3] : [u ** 1.5, u ** 2.4];
    return { at: [from.at[0] + (to.at[0] - from.at[0]) * along, from.at[1] + (to.at[1] - from.at[1]) * along],
      up: from.up + (to.up - from.up) * high };
  }
  // Which way it points: the way it goes, and as it hangs from there round to whom it is for.
  private way({ legs, ...one }: Soaring, now: number): Point {
    const { at, up } = HallVolley.at({ legs, ...one }, now), leg = legs.at(-1)!;
    const was = HallVolley.at({ legs, ...one }, now - 0.02);
    const [dx, dy] = [at[0] - was.at[0], at[1] - up - was.at[1] + was.up];
    const off = Math.hypot(dx, dy), hung = leg.on === undefined ? now - leg.begins - leg.lasts * 0.8 : 0;
    if (hung <= 0 && off) { return [dx / off, dy / off]; }
    const from = Math.atan2(at[1] - up - leg.from.at[1] + leg.from.up, at[0] - leg.from.at[0]);
    const [a, b] = this.where(one.on) ?? at, by = Math.atan2(b - at[1] + up, a - at[0]) - from;
    const turn = from + Math.atan2(Math.sin(by), Math.cos(by)) * F.soft(hung / 0.16);
    return [Math.cos(turn), Math.sin(turn)];
  }
  pieces(still: boolean): Piece[] {
    return this.all.filter(s => s.since > s.late).flatMap(one => {
      const { id, since, late } = one, trails = still ? 0 : MagicMissile.times.trails;
      const through = Array.from({ length: 9 }, (_, i) =>
        HallVolley.at(one, Math.max(late, since - trails * (1 - i / 8))));
      return MagicMissile.flies({ key: `soars/${id}`, through, way: this.way(one, since), flown: (since - late) * 9 });
    });
  }
  // The light of them all: on the floor under each, and the less the higher it is.
  get lights(): Effect[] {
    return this.all.filter(s => s.since > s.late).map(one => {
      const { at, up } = HallVolley.at(one, one.since), light = MagicMissile.light(`soars/${one.id}`, at, 2);
      return { ...light, bright: light.bright! * Math.max(0.25, 1 - up / 4) };
    });
  }
}
