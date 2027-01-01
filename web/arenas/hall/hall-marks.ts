import type { Point } from 'kyr-cartographer';
import type { Effect } from '../../effects/effect-types';
import { Force } from '../../effects/spells/force';
import type { Rat } from './hall-rats';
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
  // How far through being hurt a rat is, from 0 to 1.
  static hurt(rat: Rat): number {
    const { struck, dead } = rat;
    return struck && dead === undefined ? Force.bends(struck.since / 1000, HallTaken.strong(rat), HallMarks.bent) : 0;
  }
  // At what part of being hurt somebody is the most bent by it (Poses.hurt).
  private static readonly bent = 0.22;
}
