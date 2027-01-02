import type { Point } from 'kyr-cartographer';
import type { FoeKind } from '../../../src/survival/hall-types';
import type { Effect } from '../../effects/effect-types';
import { Bolts, type Flying } from '../../effects/spells/bolt';
import { FireParts, type Held, type Shown } from '../../effects/spells/fire-parts';
import { Force, type Struck } from '../../effects/spells/force';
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
    captain: { large: 1.16, up: 0.98, round: 0.3 },
    boar: { large: 1.6, up: 0.72, round: 0.6 },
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
  private static struck(dealt: Dealt, still: boolean): Struck {
    const known = this.blows.get(dealt) ?? this.dealt(dealt);
    known.since = still ? this.rests : dealt.since / 1000;
    return known;
  }
  // Nothing of a blow but its age is another from frame to frame: so each is told once.
  private static readonly blows = new WeakMap<Dealt, Struck>();
  private static dealt(dealt: Dealt): Struck {
    const { id, who, at, met, ...how } = dealt, { up, large } = HallTaken.meets(who);
    const told = { ...how, key: `blow/${id}`, at: met?.at ?? at, up: met?.up ?? up, large };
    this.blows.set(dealt, told);
    return told;
  }
  // The places that one has lately come through, the last of them where it is.
  private static through({ arc, flown }: Pick<Bolt, 'arc' | 'flown'>, was: number): Held[] {
    const long = HallArc.long(arc) || 1;
    return Array.from({ length: 9 }, (_, i) => HallArc.place(arc, (was + (flown - was) * i / 8) / long));
  }
  private static flying({ arc, flown, way, since, law, with: by, parts }: Bolt, still: boolean): Flying {
    const was = Math.max(0, Bolts.flown(since / 1000 - Bolts.trails(parts), law));
    return { with: by, parts, through: this.through({ arc, flown }, still ? flown : Math.min(flown, was)), way, flown,
      part: flown / (HallArc.long(arc) || 1) };
  }
  private static pieces(bolts: HallBolts, still: boolean, under: Piece[]): Piece[] {
    const out: Piece[] = [];
    for (const bolt of bolts.all) {
      const { law, volley, since, at, up } = bolt, { times: { gathers } } = Bolts, now = since / 1000;
      const waits = volley === undefined ? 0 : Bolts.leaves(law.lands, law.after);
      if (now < waits) {
        out.push(Bolts.gathers(bolt.with, { at, up }, bolt.round === undefined
          ? 1 - Math.min(1, (waits - now) / Math.min(waits, gathers)) : Math.min(1, now / gathers)));
      } else { for (const p of Bolts.flies(this.flying(bolt, still))) { out.push(p); } }
    }
    for (const one of bolts.broken) { this.ended(one, still, [out, under]); }
    return out;
  }
  // Where one has burst; and the end of its ribbon, which comes after it to there.
  private static ended(one: Broken, still: boolean, [out, under]: readonly [Piece[], Piece[]]): void {
    const { id, at, up, way, arc, flown = 0, law, since, came = 0, with: by, parts } = one, now = since / 1000;
    const trails = Bolts.trails(parts), left = trails ? 1 - now / trails : 0;
    if (!one.one) {
      const ends = { key: `bolt/${id}`, at, up, way, with: by, parts, since: still ? this.rests : now };
      const [burst, drives] = [Bolts.bursts(ends), Bolts.drives(ends)];
      if (burst) { out.push(burst); }
      if (drives) { under.push(drives); }
    }
    if (still || !arc || !law || left <= 0) { return; }
    const was = Math.max(0, Math.min(flown, Bolts.flown(came / 1000 + now - trails, law)));
    const tail = Bolts.tail({ with: by, parts, through: this.through({ arc, flown }, was) }, left);
    if (tail) { out.push(tail); }
  }
  // Those that circle whoever plays, each a bolt as it flies.
  private static orbiting({ orbits, walk }: Pick<HallPlay, 'orbits' | 'walk'>, still: boolean): Piece[] {
    // Larger than one that flies, as they are to be seen beside all else that goes off.
    const { parts } = orbits, large = { ...parts, weight: parts.weight + 1.6 };
    return orbits.seen(walk.at, still).flatMap(through => {
      const [{ at: [a, b] }, { at: [x, y] }] = [through.at(-2)!, through.at(-1)!], far = Math.hypot(x - a, y - b) || 1;
      return Bolts.flies({ with: 'magic_missile', parts: large, through, way: [(x - a) / far, (y - b) / far],
        flown: 0, part: 0 });
    });
  }
  static shown({ bolts, blows, orbits, walk }: Pick<HallPlay, 'bolts' | 'blows' | 'orbits' | 'walk'>,
    still: boolean): Shown {
    const under = bolts.left.flatMap(l => Bolts.left(l) ?? []), over = this.pieces(bolts, still, under);
    for (const p of this.orbiting({ orbits, walk }, still)) { over.push(p); }
    const lights: Effect[] = bolts.all.map(({ id, at, flown }) =>
      Bolts.light(`bolt/${id}`, at, flown));
    for (const dealt of blows.all) {
      if (dealt.who === 'you') { continue; }
      const one = this.struck(dealt, still), light = Force.light(one);
      if (light) { lights.push(light); }
      for (const p of Force.bits(one)) { over.push(p); }
    }
    return { ...FireParts.nothing, under, over, lights: Force.shared(lights) };
  }
  // Where somebody is thrown to by a blow, from where they stand. far: how far that is at the most, in squares.
  static thrown(since: number, strong: number, [x, y]: Point, { far, lives }: { far: number; lives: boolean }): Point {
    const on = far * Force.push(since / 1000, strong, lives);
    return [x * on, y * on];
  }
}
