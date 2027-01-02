import type { Point } from 'kyr-cartographer';
import { HallBeasts } from './hall-beasts';
import { HallRats, type Rat } from './hall-rats';

// The few ways that a foe on two legs is drawn in (OR-14296): what it does now, to the nearest of so many ways to face,
// parts of a step and parts of whatever else it does. Two that do alike are the same drawing, which a painter may keep.
export class HallPoses {
  // How many squares a step of each kind goes, to that of a man.
  static readonly strides = { rat: 1, slinger: 1, trapper: 1, archer: 1, ogre: 2.6, goblin: 1, wolf: 1, zombie: 1,
    gnoll: 1.2, adept: 1, captain: 1, boar: 1 } as const;
  // ways: how many ways one faces, and few, a slinger as it whirls; steps, falls and lifts: in how many parts it steps,
  // falls, and lifts its club; whirl and lift: how long one part of a sling's way round is, and the whole lift, in
  // milliseconds.
  private static readonly is = { ways: 16, few: 8, steps: 8, falls: 5, lifts: 5, draws: 4, whirl: 48,
    lift: 320 } as const;
  // How many of the sparks that one has gathered are drawn.
  private static readonly few = [0, 2, 5, 9, 14] as const;
  static nearest(rat: Rat): { key: string; rat: Rat } {
    const { is } = HallPoses, { kind, whirls, raised, smote, has: full = 0 } = rat, here = HallRats.seen(rat);
    const has = HallPoses.few.findLast(n => n <= full)!;
    const ways = whirls === undefined && rat.draws === undefined && !raised && !smote ? is.ways : is.few;
    const way = HallPoses.way(rat.facing, ways), lies = HallRats.down(rat);
    // With its club up, or down, it stays where it is.
    const runs = HallRats.runs(rat) && !lies && !raised && !smote, stride = HallPoses.strides[kind];
    const step = runs ? HallPoses.part(rat.gone / stride, kind === 'ogre' ? 6 : is.steps) : 0, fell = Math.ceil(lies * is.falls) / is.falls;
    const whirl = whirls === undefined ? undefined : Math.floor(whirls / is.whirl) * is.whirl;
    const lift = raised && Math.min(is.lifts, Math.round(raised.since / is.lift * is.lifts)) * is.lift / is.lifts;
    const blow = raised ?? smote, at = blow && HallPoses.toward(here, blow.at);
    const drawn = HallBeasts.draws(rat), draws = drawn === undefined ? undefined
      : drawn < 1 ? Math.ceil(drawn * is.draws) / is.draws : 2;
    const key = [kind, way, step, runs ? 1 : 0, fell, whirl, draws, lift, at?.join(','), smote ? 1 : 0, has];
    return { key: key.join('/'),
      rat: { kind, was: [0, 0], at: [0, 0], since: 0, facing: way, gone: step * stride, stood: runs ? 0 : Infinity, has,
        ...whirl !== undefined && { whirls: whirl }, ...draws !== undefined && HallBeasts.drawing(kind, draws),
        ...lies && { dead: HallRats.falling(fell) },
        ...raised && { raised: { ...raised, at: at!, since: lift! } }, ...smote && { smote: { ...smote, at: at! } } } };
  }
  private static way(way: number, ways: number): number {
    return HallPoses.part(way / 2 / Math.PI, ways) * 2 * Math.PI;
  }
  // The nearest of so many parts of one round, however many rounds have been gone.
  private static part(round: number, parts: number): number {
    return (Math.round(round * parts) % parts + parts) % parts / parts;
  }
  // A square off, whichever way a place is.
  private static toward([x, y]: Point, [tx, ty]: Point): Point {
    const way = HallPoses.way(Math.atan2(ty - y, tx - x), HallPoses.is.ways);
    return [Math.cos(way), Math.sin(way)];
  }
}
