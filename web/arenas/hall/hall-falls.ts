import type { Point } from 'kyr-cartographer';
import type { Effect } from '../../effects/effect-types';
import { HallRats, type Rat } from './hall-rats';

// What is left on the floor where one fell: where, and how far through its going it is, from 0 to 1. bits: what flies
// up out of it, each over the floor and so high, and how large.
export interface Left { at: Point; part: number; bits: readonly { at: Point; up: number; wide: number }[] }

// How a blow is seen to land, and how a foe falls (OR-14296): it is thrown back a little and is pale for a moment; who
// falls by it is thrown further, and leaves light, sparks and a scorch on the floor, and never blood (DR-589). Each is
// a function of how long since alone, and the rules know of none of it.
export class HallFalls {
  // How far each kind is thrown, in squares: struck, and killed.
  private static readonly thrown = { rat: [0.32, 0.6], slinger: [0.24, 0.5], trapper: [0.24, 0.5], archer: [0.26, 0.5],
    ogre: [0.06, 0.2], goblin: [0.26, 0.5], wolf: [0.24, 0.5], zombie: [0.2, 0.4], gnoll: [0.14, 0.35] } as const;
  // How long it is on its way back and forth, how long it takes to come to rest as it dies, for how long it is pale,
  // what is left of it seen, its light, and its sparks; all in milliseconds.
  private static readonly lasts = { back: 260, dies: 300, pale: 190, left: 1900, light: 620, bits: 560,
    shake: 380 } as const;
  // When one that lies begins to burn away, and when nothing of it is left, in milliseconds.
  private static readonly burns = { from: 380, to: 1150 } as const;
  // Whoever a great fire kills is thrown so many times as far, and up, so many squares; it is longer on its way, and
  // burns longer before it is gone.
  private static readonly blast = { far: 3.4, up: 1.1, dies: 460, from: 1700, to: 3300 } as const;
  private static blasted({ struck, dead }: Rat): boolean { return dead !== undefined && struck?.with === 'fireball'; }
  // How high off the floor one is that was thrown so.
  static up(rat: Rat, still: boolean): number {
    const { blast: { up, dies } } = HallFalls, s = Math.min(1, (rat.dead ?? 0) / dies);
    return still || !HallFalls.blasted(rat) ? 0 : up * (rat.kind === 'ogre' ? 0.15 : 1) * 4 * s * (1 - s);
  }
  // How much of it has: 0 while it is whole, and 1 once it is gone.
  static burnt(rat: Rat): number {
    const { dead = 0 } = rat, { from, to } = HallFalls.blasted(rat) ? HallFalls.blast : HallFalls.burns;
    return Math.max(0, Math.min(1, (dead - from) / (to - from)));
  }
  // Which way it faces: whoever falls is turned about by the blow.
  static facing({ facing, dead, struck }: Rat, still: boolean): number {
    if (dead === undefined || !struck || still) { return facing; }
    const { way: [x, y] } = struck, side = Math.sin(facing - Math.atan2(y, x));
    const s = Math.min(1, dead / HallFalls.lasts.dies);
    return facing + (side < 0 ? -2.1 : 2.1) * (1 - (1 - s) ** 2);
  }
  // Where one is seen, thrown as it is.
  static at(rat: Rat, still: boolean): Point {
    const at = HallRats.seen(rat), { struck, dead, kind } = rat;
    if (!struck || still) { return at; }
    const { way: [x, y], since } = struck, [far, further] = HallFalls.thrown[kind], { back, dies } = HallFalls.lasts;
    const blasted = HallFalls.blasted(rat), { blast } = HallFalls;
    const s = Math.min(1, since / (dead === undefined ? back : blasted ? blast.dies : dies));
    const on = dead === undefined ? far * 6.75 * s * (1 - s) ** 2
      : further * (blasted ? blast.far : 1) * (1 - (1 - s) ** 3);
    return [at[0] + x * on, at[1] + y * on];
  }
  // How pale it is for the blow, from 0 to 1: up over three frames, and then away.
  static pale({ struck }: Rat, still: boolean): number {
    const s = struck ? struck.since / HallFalls.lasts.pale : 1;
    return still || s >= 1 ? 0 : 0.72 * Math.min(1, 0.3 + s * 3) * (1 - s);
  }
  static left(rats: ReadonlyMap<number, Rat>, still: boolean): Left[] {
    const { left, bits } = HallFalls.lasts, out: Left[] = [];
    for (const [n, rat] of rats) {
      const { dead } = rat;
      if (dead === undefined || dead >= left) { continue; }
      const at = HallFalls.at(rat, still), part = still ? 0.3 : dead / left;
      out.push({ at, part, bits: still || dead >= bits ? [] : HallFalls.bits(at, dead / bits, n) });
    }
    return out;
  }
  private static bits([x, y]: Point, s: number, n: number): Left['bits'] {
    return Array.from({ length: 5 }, (_, i) => {
      const turn = i * 2.39996 + n, out = (0.25 + 0.16 * (i % 3)) * (1 - (1 - s) ** 2);
      return { at: [x + Math.cos(turn) * out, y + Math.sin(turn) * out * 0.7 + 0.04], wide: 0.17 * (1 - s),
        up: 0.14 + (0.5 + 0.13 * (i % 4)) * 4 * s * (1 - s) };
    });
  }
  // The light that goes out of whoever falls. It comes up as they do, and is on the floor alone.
  static lights(rats: ReadonlyMap<number, Rat>, still: boolean): Effect[] {
    const { light } = HallFalls.lasts, out: Effect[] = [];
    for (const [n, rat] of rats) {
      const { dead } = rat;
      if (dead === undefined || dead >= light) { continue; }
      const s = still ? 0.5 : dead / light;
      out.push({ key: `fall/${n}`, at: HallFalls.at(rat, still), substance: 'arcane', shape: 'none', size: 1,
        reach: rat.kind === 'ogre' ? 4.5 : 2.4, strong: Math.min(1, s * 4) * (1 - s), floor: true });
    }
    return out;
  }
  // How far the whole view shakes as a club comes down near whoever plays, in points of the page: none for whoever asks
  // for less motion.
  static shakes(rats: ReadonlyMap<number, Rat>, [x, y]: Point, still: boolean): Point {
    const { shake } = HallFalls.lasts, out: [number, number] = [0, 0];
    for (const { smote } of still ? [] : rats.values()) {
      if (!smote || smote.since >= shake) { continue; }
      const near = Math.max(0, 1 - Math.hypot(smote.at[0] - x, smote.at[1] - y) / 15), s = smote.since / shake;
      const far = 7 * near * (1 - s) ** 2;
      out[0] += far * 0.5 * Math.sin(smote.since / 17); out[1] += far * Math.sin(smote.since / 13 + 1);
    }
    return out;
  }
}
