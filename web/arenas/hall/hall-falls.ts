import type { Point } from 'kyr-cartographer';
import { HallFlown } from '../../../src/survival/hall-flown';
import { Force } from '../../effects/spells/force';
import type { Body } from '../arena-painter';
import { HallCaptain } from './hall-captain';
import { HallRats, type Flies, type Rat } from './hall-rats';
import { HallTaken } from './hall-taken';

// How a blow is seen to land, and how a foe falls (OR-14296): it is thrown back a little and is pale for a moment; who
// falls by it is thrown further, turns to ash as they lie, and crumbles away, and leaves no blood (DR-589). Each is
// a function of how long since alone, and the rules know of none of it.
export class HallFalls {
  // How far each kind is thrown, in squares: struck, and killed.
  private static readonly back = { rat: [0.32, 0.6], slinger: [0.24, 0.5], trapper: [0.24, 0.5], archer: [0.26, 0.5],
    ogre: [0.06, 0.2], goblin: [0.26, 0.5], wolf: [0.24, 0.5], zombie: [0.2, 0.4], gnoll: [0.14, 0.35],
    adept: [0.26, 0.5], captain: [0.12, 0.45], boar: [0.06, 0.25] } as const;
  // How long it takes to turn about as it dies, for how long it is pale, and how long a club shakes the floor; all in
  // milliseconds.
  private static readonly lasts = { dies: 300, pale: 170, shake: 380 } as const;
  // When one that lies begins to turn to ash, and when nothing of it is left, in milliseconds.
  private static readonly burns = { from: 420, to: 3000 } as const;
  // Whoever a great fire kills burns longer before it is gone; and nobody does before they have lain a while.
  private static readonly blast = { from: 1700, to: 3300 } as const;
  private static readonly lain = 300;
  private static blasted(this: void, { struck, dead }: Rat): boolean {
    return dead !== undefined && struck?.with === 'fireball';
  }
  // How high the gallery is that some come down from (HallLeaps), in squares.
  private static readonly gallery = 2.6;
  // How high off the floor one is that was thrown so, or that comes down from there.
  static up(rat: Rat, still: boolean): number { return HallFalls.off(rat, still) + (rat.over ?? 0); }
  private static off(rat: Rat, still: boolean): number {
    if (rat.sinks) { return -HallFalls.down(rat.sinks.since); }
    const { flies } = rat, s = flies ? Math.min(1, flies.since / flies.lasts) : 1;
    if (rat.lifted) { return HallFalls.lifted(rat.lifted); }
    if (rat.leapt) { return still ? 0 : HallFalls.gallery * (1 - Math.min(1, rat.leapt.since / rat.leapt.lasts) ** 2); }
    if (!flies && rat.dead === undefined) {
      if (rat.captain?.leaps) { return still ? 0 : HallCaptain.up(rat); }
      return still ? 0 : (rat.hung ?? 0) ** 2 * (rat.kind === 'ogre' ? 0.05 : 0.24);
    }
    return still || !flies ? 0 : HallFalls.arc(flies) * 4 * s * (1 - s) + (flies.high ?? 0) * (1 - s);
  }
  // How fast one falls that has gone over an edge, in squares to a second and a second; how far down it is by then; and
  // after how many milliseconds it has come so far down, where the water closes over it.
  private static readonly heavy = 17;
  private static down(ms: number): number { return HallFalls.heavy / 2 * (ms / 1000) ** 2; }
  static sinks(deep: number): number { return Math.sqrt(2 * deep / HallFalls.heavy) * 1000; }
  // How high its way rises; whoever is hurled from over somebody's head goes flat, and into the rest.
  private static arc({ far, high, low }: Flies): number {
    return low ? 0.03 : HallFlown.high(far) * (high ? 0.3 : 1);
  }
  // The same of one in somebody's hands: dragged, and then swung up over their head.
  private static lifted({ since, lasts }: NonNullable<Rat['lifted']>): number {
    const s = Math.min(1, since / lasts), u = Math.max(0, Math.min(1, (s - 0.2) / 0.55));
    return 0.25 * Math.min(1, s / 0.2) + (HallRats.held - 0.25) * u * u * (3 - 2 * u);
  }
  // How much of it has: 0 while it is whole, and 1 once it is gone.
  static burnt(rat: Rat): number {
    if (rat.sinks) { return rat.sinks.since < HallFalls.sinks(rat.sinks.deep) ? 0 : 1; }
    const { flies } = rat, dead = (rat.dead ?? 0) - (flies ? flies.lasts + HallFalls.lain : 0);
    const { from, to } = HallFalls.blasted(rat) ? HallFalls.blast : HallFalls.burns;
    return Math.max(0, Math.min(1, (dead - from) / (to - from)));
  }
  // The same for the card, to which more than 1 is a fire's (Stood.burnt).
  static ash({ struck, alight }: Rat, burnt: number): number {
    return burnt && (alight !== undefined || Force.tint(struck?.with ?? '').light === 'light of fire') ? 1 + burnt : burnt;
  }
  // How far one is through being thrown, for a painter that has bodies that fall by themselves.
  static thrown(n: number, rat: Rat, still: boolean): Pick<Body, 'thrown'> {
    const { flies, lifted } = rat;
    if (lifted && !still) {
      const [x, y] = HallRats.seen(rat), { from: [a, b], since } = lifted;
      return { thrown: { id: n, since, way: [1, 0], far: 0, lasts: 1000, on: [x - a, y - b],
        up: HallFalls.up(rat, still),
        high: 0, held: true } };
    }
    if (!flies || still) { return {}; }
    const { since, way, far, lasts, from, rises, high } = flies, [x, y] = HallRats.seen(rat);
    return { thrown: { id: n, since, way, far, lasts, on: [x - from[0], y - from[1]], up: HallFalls.up(rat, still),
      high: HallFalls.arc(flies), ...high && { from: high }, ...rises !== undefined && { rises } } };
  }
  // Which way it faces: whoever falls is turned about by the blow.
  static facing(rat: Rat, still: boolean): number {
    const { facing, dead, struck, flies } = rat;
    if (flies || rat.lifted || dead === undefined || !struck || still) { return facing; }
    const { way: [x, y] } = struck, side = Math.sin(facing - Math.atan2(y, x));
    const s = Math.min(1, dead / HallFalls.lasts.dies);
    return facing + (side < 0 ? -2.1 : 2.1) * (1 - (1 - s) ** 2);
  }
  // Where one is seen, thrown as it is.
  static at(rat: Rat, still: boolean): Point {
    const at = HallRats.seen(rat), { struck, dead, kind } = rat;
    // Whoever is thrown is where the rules have them.
    if (!struck || still || rat.flies || rat.lifted) { return at; }
    // And whoever has lain for so long goes no further.
    const lain = dead !== undefined && struck.since > HallFalls.comes;
    if (lain && rat.rests?.from === at) { return rat.rests.at; }
    const { way, since } = struck, [far, further] = HallFalls.back[kind];
    const strong = HallTaken.strong(rat), lives = dead === undefined;
    const [dx, dy] = HallTaken.thrown(since, strong, way, { far: (lives ? far : further) * (0.5 + 1.5 * strong),
      lives });
    const to: Point = [at[0] + dx, at[1] + dy];
    if (lain) { rat.rests = { from: at, at: to }; }
    return to;
  }
  // After how many milliseconds whoever was killed by a blow has come as far as they ever will.
  private static readonly comes = 2000;
  // How pale it is for the blow, from 0 to 1: up over three frames, and then away.
  static pale(rat: Rat, still: boolean): number {
    const { struck } = rat, s = struck ? struck.since / HallFalls.lasts.pale : 1;
    return still || s >= 1 ? 0 : (0.45 + 0.5 * HallTaken.strong(rat)) * Math.min(1, 0.4 + s * 4) * (1 - s);
  }
  // How far the whole view shakes as a club comes down near whoever plays, in points of the page: none for whoever asks
  // for less motion.
  static shakes(rats: ReadonlyMap<number, Rat>, [x, y]: Point, still: boolean): Point {
    const { shake } = HallFalls.lasts, out: [number, number] = [0, 0];
    for (const { smote: club, boar } of still ? [] : rats.values()) {
      const smote = club ?? boar?.met;
      if (!smote || smote.since >= shake) { continue; }
      const near = Math.max(0, 1 - Math.hypot(smote.at[0] - x, smote.at[1] - y) / 15), s = smote.since / shake;
      const far = 7 * near * (1 - s) ** 2;
      out[0] += far * 0.5 * Math.sin(smote.since / 17); out[1] += far * Math.sin(smote.since / 13 + 1);
    }
    return out;
  }
}
