import type { Point } from 'kyr-cartographer';
import type { Effect } from '../../effects/effect-types';
import { Force } from '../../effects/spells/force';
import type { Rat } from './hall-rats';
import { HallSparks } from './hall-sparks';
import { HallTaken } from './hall-taken';

// The small lights of a run that a painter of effects is told of besides who is there, and how a blow is taken, made of
// the plain values that the play keeps, and nothing of the play's own.
export class HallMarks {
  // What their staff throws about them, so that they are found at once.
  static staff(at: Point): Effect {
    return { key: 'staff', at, substance: 'radiance', shape: 'none', size: 1, reach: 7, bright: 0.42 };
  }
  // The light about their feet for as long as the signature is held, to be seen from the corner of an eye.
  static held(at: Point): Effect {
    return { key: 'held', at, substance: 'arcane', shape: 'none', size: 1, reach: 4.5, bright: 1.1 };
  }
  // What gold throws on the floor about it, and on nobody: with a hundred foes about, to ask it of each of them took
  // longer than all the rest. Where frames fall behind, only the nearest few do.
  static golds({ all }: HallSparks, [x, y]: Point, spared = 0): Effect[] {
    const out = Array.from(all, ([id, lit]): Effect => ({ key: `gold/${id}`, at: lit.at, substance: 'gold', shape: 'none',
      size: 0.105 * Math.max(0.05, HallSparks.size(lit)), floor: true }));
    if (!spared || out.length <= HallMarks.few) { return out; }
    return out.sort(({ at: a }, { at: b }) => Math.hypot(a[0] - x, a[1] - y) - Math.hypot(b[0] - x, b[1] - y))
      .slice(0, HallMarks.few);
  }
  private static readonly few = 12;
  // How far through being hurt a rat is, from 0 to 1.
  static hurt(rat: Rat): number {
    const { struck, dead } = rat;
    return struck && dead === undefined ? Force.bends(struck.since / 1000, HallTaken.strong(rat), HallMarks.bent) : 0;
  }
  // At what part of being hurt somebody is the most bent by it (Poses.hurt).
  private static readonly bent = 0.22;
}
