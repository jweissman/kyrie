import type { Point } from 'kyr-cartographer';
import { Force } from '../../effects/spells/force';
import { HallRats, type Rat } from './hall-rats';
import { HallTaken } from './hall-taken';

// How a blow is seen to land, and how a foe falls (OR-14296): it is thrown back a little and is pale for a moment; who
// falls by it is thrown further, turns to ash as they lie, and crumbles away, and leaves no blood (DR-589). Each is
// a function of how long since alone, and the rules know of none of it.
export class HallFalls {
  // How far each kind is thrown, in squares: struck, and killed.
  private static readonly thrown = { rat: [0.32, 0.6], slinger: [0.24, 0.5], trapper: [0.24, 0.5], archer: [0.26, 0.5],
    ogre: [0.06, 0.2], goblin: [0.26, 0.5], wolf: [0.24, 0.5], zombie: [0.2, 0.4], gnoll: [0.14, 0.35],
    adept: [0.26, 0.5] } as const;
  // How long it takes to come to rest as it dies, for how long it is pale, and how long a club shakes the floor; all in
  // milliseconds.
  private static readonly lasts = { dies: 300, pale: 170, shake: 380 } as const;
  // When one that lies begins to turn to ash, and when nothing of it is left, in milliseconds.
  private static readonly burns = { from: 420, to: 3000 } as const;
  // How high the strongest blow throws whoever falls by it, in squares, and for how long.
  private static readonly hop = { up: 0.5, lasts: 300 } as const;
  // Whoever a great fire kills is thrown so many times as far, and up, so many squares; it is longer on its way, and
  // burns longer before it is gone.
  private static readonly blast = { far: 3.4, up: 1.1, dies: 460, from: 1700, to: 3300 } as const;
  private static blasted(this: void, { struck, dead }: Rat): boolean { return dead !== undefined && struck?.with === 'fireball'; }
  // How high off the floor one is that was thrown so.
  static up(rat: Rat, still: boolean): number {
    const { blast, hop, blasted } = HallFalls, by = blasted(rat), heavy = rat.kind === 'ogre' ? 0.15 : 1;
    const strong = HallTaken.strong(rat), since = (rat.dead ?? 0) - (by ? 0 : Force.holds(strong) * 1000);
    const s = Math.max(0, Math.min(1, since / (by ? blast.dies : hop.lasts)));
    if (rat.dead === undefined) { return still ? 0 : (rat.hung ?? 0) ** 2 * (rat.kind === 'ogre' ? 0.05 : 0.24); }
    return still ? 0 : (by ? blast.up : hop.up * strong) * heavy * 4 * s * (1 - s);
  }
  // How much of it has: 0 while it is whole, and 1 once it is gone.
  static burnt(rat: Rat): number {
    const { dead = 0 } = rat, { from, to } = HallFalls.blasted(rat) ? HallFalls.blast : HallFalls.burns;
    return Math.max(0, Math.min(1, (dead - from) / (to - from)));
  }
  // The same for the card, to which more than 1 is a fire's (Stood.burnt).
  static ash({ struck, alight }: Rat, burnt: number): number {
    return burnt && (alight !== undefined || Force.tint(struck?.with ?? '').light === 'light of fire') ? 1 + burnt : burnt;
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
    const { way, way: [x, y], since } = struck, [far, further] = HallFalls.thrown[kind], { blast } = HallFalls;
    if (HallFalls.blasted(rat)) {
      const on = further * blast.far * (1 - (1 - Math.min(1, since / blast.dies)) ** 3);
      return [at[0] + x * on, at[1] + y * on];
    }
    const strong = HallTaken.strong(rat), lives = dead === undefined;
    const [dx, dy] = HallTaken.thrown(since, strong, way, { far: (lives ? far : further) * (0.5 + 1.5 * strong),
      lives });
    return [at[0] + dx, at[1] + dy];
  }
  // How pale it is for the blow, from 0 to 1: up over three frames, and then away.
  static pale(rat: Rat, still: boolean): number {
    const { struck } = rat, s = struck ? struck.since / HallFalls.lasts.pale : 1;
    return still || s >= 1 ? 0 : (0.45 + 0.5 * HallTaken.strong(rat)) * Math.min(1, 0.4 + s * 4) * (1 - s);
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
