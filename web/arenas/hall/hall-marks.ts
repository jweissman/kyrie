import type { Point } from 'kyr-cartographer';
import type { Effect } from '../../effects/effect-types';
import { Force } from '../../effects/spells/force';
import type { VirtueName } from '../../../src/rules/virtues';
import type { Leant } from '../../../src/survival/hall-types';
import type { Ring } from '../arena-painter';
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
  // twice: it is held twice over, which is further and brighter.
  static held(at: Point, twice = false, great = false): Effect {
    return { key: 'held', at, substance: great ? 'fire' : 'arcane', shape: 'none', size: 1, reach: twice ? 6.5 : 4.5,
      bright: twice ? 1.5 : 1.1 };
  }
  // What their virtues have gathered (OR-14370), each a light of its own about their feet, which is the further and the
  // brighter the more there is of it; and for every painter a second ring, within the signature's.
  static leant(at: Point, all: readonly Leant[]): Effect[] {
    return all.filter(l => l.part > 0).map(({ virtue, part }) => ({ key: `leant-${virtue}`, at,
      substance: HallMarks.lights[virtue], shape: 'none', size: 1, reach: 1.5 + 2.5 * part, bright: 0.9 * part }));
  }
  static readonly lights: Readonly<Record<VirtueName, string>> = { tree: 'poison', moon: 'frost', sword: 'fire', eye: 'radiance' };
  static rings(at: Point, all: readonly Leant[]): Ring[] {
    return all.map(({ part }, n) => ({ at, wide: 0.5 - 0.12 * n, through: 0.4, part, thick: 1.5 }));
  }
  // How far through being hurt a rat is, from 0 to 1.
  static hurt(rat: Rat): number {
    const { struck, dead } = rat;
    return struck && dead === undefined ? Force.bends(struck.since / 1000, HallTaken.strong(rat), HallMarks.bent) : 0;
  }
  // At what part of being hurt somebody is the most bent by it (Poses.hurt).
  private static readonly bent = 0.22;
}
