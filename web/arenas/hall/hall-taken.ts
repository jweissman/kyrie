import type { Point } from 'kyr-cartographer';
import type { FoeKind } from '../../../src/survival/hall-types';
import type { Effect } from '../../effects/effect-types';
import { FireParts, type Held, type Shown } from '../../effects/spells/fire-parts';
import { Force, type Struck } from '../../effects/spells/force';
import { MagicMissile, type Flying } from '../../effects/spells/missile';
import type { Piece } from '../../effects/spells/piece';
import { HallArc } from './hall-arc';
import type { Dealt } from './hall-blows-seen';
import type { Broken, HallBolts, Shown as Bolt } from './hall-bolts';
import type { HallPlay } from './hall-play';
import type { Rat } from './hall-rats';

// What is seen of the missiles of whoever plays, and of every blow that lands (DR-717): as they are drawn in, fly and
// break, and what is thrown off whoever they met; told to a painter of effects by plain values.
export class HallTaken {
  // How large each kind is, a man being one; how high a missile meets it; and how far it is to its side, in squares.
  static readonly of: Readonly<Record<FoeKind, { large: number; up: number; round: number }>> = {
    rat: { large: 0.45, up: 0.16, round: 0.25 }, slinger: { large: 0.74, up: 0.62, round: 0.24 },
    trapper: { large: 0.74, up: 0.62, round: 0.24 }, archer: { large: 0.72, up: 0.62, round: 0.24 },
    goblin: { large: 0.72, up: 0.62, round: 0.24 }, wolf: { large: 0.8, up: 0.46, round: 0.36 },
    adept: { large: 0.76, up: 0.64, round: 0.24 },
    zombie: { large: 1, up: 0.86, round: 0.3 }, gnoll: { large: 1.15, up: 0.98, round: 0.34 },
    ogre: { large: 1.95, up: 1.5, round: 0.62 } };
  static kind(who: string): FoeKind { return who.slice(0, who.lastIndexOf('-')) as FoeKind; }
  static meets(this: void, who: string): { large: number; up: number; round: number } {
    return HallTaken.of[HallTaken.kind(who)] ?? HallTaken.of.goblin;
  }
  // How large what somebody of a level does is seen to be, one being the least: half as large again at the twelfth.
  static grown(level: number): number { return Math.min(1.8, 1 + Math.max(0, level - 1) * 0.045); }
  // How strong the last blow was that somebody took, from 0.15 to 1.
  static strong({ kind, struck }: Rat): number {
    return struck ? Force.strong({ ...struck, large: HallTaken.of[kind].large }) : 0;
  }
  // How long since, in seconds, all of a blow is seen for whoever asks for less motion.
  private static readonly rests = 0.08;
  private static struck({ id, who, at, met, since, ...how }: Dealt, still: boolean): Struck {
    const { up, large } = HallTaken.meets(who);
    return { ...how, key: `blow/${id}`, at: met?.at ?? at, up: met?.up ?? up, large, since: still ? this.rests
      : since / 1000 };
  }
  // The places that one has lately come through, the last of them where it is.
  private static through({ arc, flown }: Pick<Bolt, 'arc' | 'flown'>, was: number): Held[] {
    const long = HallArc.long(arc) || 1;
    return Array.from({ length: 9 }, (_, i) => HallArc.place(arc, (was + (flown - was) * i / 8) / long));
  }
  private static flying({ id, arc, flown, way, since, law }: Bolt, still: boolean): Flying {
    const was = Math.max(0, MagicMissile.flown(since / 1000 - MagicMissile.times.trails, law));
    return { key: `bolt/${id}`, through: this.through({ arc, flown }, still ? flown : Math.min(flown, was)), way, flown };
  }
  private static pieces(bolts: HallBolts, still: boolean): Piece[] {
    const out: Piece[] = [];
    for (const bolt of bolts.all) {
      const { law, volley, since, at, up, id } = bolt, { times: { gathers } } = MagicMissile;
      const waits = volley === undefined ? 0 : MagicMissile.leaves(law.lands, law.after), now = since / 1000;
      for (const p of now < waits
        ? MagicMissile.gathers(`bolt/${id}`, { at, up }, 1 - Math.min(1, (waits - now) / Math.min(waits, gathers)))
        : MagicMissile.flies(this.flying(bolt, still))) { out.push(p); }
    }
    for (const one of still ? [] : bolts.broken) { for (const p of this.follows(one)) { out.push(p); } }
    return out;
  }
  // The end of one's ribbon, which comes after it to where it broke.
  private static follows({ id, arc, flown = 0, law, way, since, came = 0 }: Broken): Piece[] {
    const { trails } = MagicMissile.times, left = 1 - since / 1000 / trails;
    if (!arc || !law || left <= 0) { return []; }
    const was = Math.max(0, Math.min(flown, MagicMissile.flown((came + since) / 1000 - trails, law)));
    return MagicMissile.trails({ key: `bolt/${id}`, through: this.through({ arc, flown }, was), way, flown }, left);
  }
  static shown({ bolts, blows, volley }: Pick<HallPlay, 'bolts' | 'blows' | 'volley'>, still: boolean): Shown {
    const over = [...this.pieces(bolts, still), ...volley.pieces(still)], lights: Effect[] = [...volley.lights,
      ...bolts.all.map(({ id, at, flown }) => MagicMissile.light(`bolt/${id}`, at, flown))];
    for (const dealt of blows.all) {
      if (dealt.who === 'you') { continue; }
      const one = this.struck(dealt, still), light = Force.light(one);
      if (light) { lights.push(light); }
      if (dealt.met) { for (const p of MagicMissile.breaks(one)) { over.push(p); } }
      for (const p of Force.bits(one)) { over.push(p); }
    }
    return { ...FireParts.nothing, over, lights: Force.shared(lights) };
  }
  // Where somebody is thrown to by a blow, from where they stand. far: how far that is at the most, in squares.
  static thrown(since: number, strong: number, [x, y]: Point, { far, lives }: { far: number; lives: boolean }): Point {
    const on = far * Force.push(since / 1000, strong, lives);
    return [x * on, y * on];
  }
}
